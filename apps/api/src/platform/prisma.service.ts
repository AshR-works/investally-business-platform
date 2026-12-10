import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../../generated/prisma/client';
import { UnitOfWork } from '@investally/noyau';

/**
 * Accès unique à Prisma. Les repositories lisent `db` : c'est le client transactionnel
 * si une unité de travail est en cours, le client normal sinon.
 */
@Injectable()
export class PrismaService implements OnModuleDestroy, UnitOfWork {
  private readonly client: PrismaClient;
  private readonly transaction = new AsyncLocalStorage<Prisma.TransactionClient>();

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL est obligatoire');
    }
    // Session forcée en UTC : sans cela, un fuseau serveur != UTC décale les timestamptz écrits par Prisma.
    this.client = new PrismaClient({
      adapter: new PrismaPg({ connectionString, options: '-c timezone=UTC' }),
    });
  }

  get db(): Prisma.TransactionClient {
    return this.transaction.getStore() ?? this.client;
  }

  /** UnitOfWork : agrégat et audit sont écrits atomiquement. */
  run<T>(work: () => Promise<T>): Promise<T> {
    if (this.transaction.getStore()) {
      return work();
    }
    return this.client.$transaction((tx) => this.transaction.run(tx, work), { timeout: 10_000 });
  }

  /** Requête minimale pour vérifier que la base répond. */
  async ping(): Promise<void> {
    await this.client.$queryRaw`SELECT 1`;
  }

  /** Ferme proprement la connexion à l'arrêt de l'application. */
  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
