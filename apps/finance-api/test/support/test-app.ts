import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { exportSPKI, generateKeyPair, KeyLike, SignJWT } from 'jose';
import { randomBytes } from 'node:crypto';
import { CLOCK, Clock, ActorContext } from '@investally/noyau';
import { EMETTEUR_DES_JETONS, Plateforme, audienceDe, droitsPourPlateforme, resolveGrants } from '@investally/acces';
import type { DroitsDePlateforme, RoleCode } from '@investally/acces';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { loadAppConfig } from '../../src/platform/app-config.loader';
import { PrismaService } from '../../src/platform/prisma.service';
import { ComptesStub } from './comptes-stub';

export const SYSTEM_ACTOR: ActorContext = { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'integration-test' };

/** Horloge de l'application de test : le temps réel, plus une avance réglable (cache des sessions de 60 s). */
export class HorlogeReglable implements Clock {
  avance = 0;
  now(): Date {
    return new Date(Date.now() + this.avance);
  }
}

export interface JetonDeTest {
  sub: string;
  sid: string;
  amr?: string[];
  droits?: DroitsDePlateforme;
  audience?: string;
  expireDansS?: number;
  cle?: KeyLike;
}

export interface TestApp {
  app: INestApplication;
  baseUrl: string;
  prisma: PrismaService;
  comptes: ComptesStub;
  horloge: HorlogeReglable;
  /** Signe un jeton comme le ferait le service des comptes (clé de test), ou avec une autre clé. */
  signer(jeton: JetonDeTest): Promise<string>;
  /** Droits Finance d'un ensemble de rôles, comme le service des comptes les met dans le jeton. */
  droitsFinance(roles: readonly RoleCode[]): DroitsDePlateforme;
  get<T>(token: new (...args: never[]) => T | symbol): T;
  close(): Promise<void>;
}

/**
 * Démarre l'API Finance COMPLÈTE (mêmes réglages qu'en production) sur une base de test migrée, face à un faux service des
 * comptes. Seule la clé PUBLIQUE est donnée à l'API ; la clé privée reste dans le test, comme dans le service des comptes.
 */
export async function startTestApp(): Promise<TestApp> {
  process.env.NODE_ENV = 'test';
  const { privateKey, publicKey } = await generateKeyPair('ES256');
  const comptes = new ComptesStub(randomBytes(32).toString('hex'));
  await comptes.demarrer();
  process.env.JWT_PUBLIC_KEY_PEM = await exportSPKI(publicKey);
  process.env.COMPTES_INTERNE_URL = comptes.url;
  process.env.COMPTES_SERVICE_TOKEN = comptes.jetonDeService;
  delete process.env.JWT_PRIVATE_KEY_PEM;
  // Comme derrière l'aiguilleur : l'IP du client vient de X-Forwarded-For (limite de débit par IP et par scénario).
  process.env.TRUST_PROXY = 'loopback';

  const horloge = new HorlogeReglable();
  const app = await NestFactory.create(AppModule, { logger: false });
  // Une seule horloge partagée par toute l'application : on la fait avancer à la demande.
  const clock = app.get<Clock>(CLOCK);
  clock.now = () => horloge.now();
  configureApp(app, loadAppConfig());
  await app.listen(0, '127.0.0.1');

  const signer = async (j: JetonDeTest) => {
    const maintenant = Math.floor(horloge.now().getTime() / 1000);
    return new SignJWT({ sid: j.sid, amr: j.amr ?? ['pwd', 'otp'], droits: j.droits ?? {} })
      .setProtectedHeader({ alg: 'ES256' })
      .setIssuer(EMETTEUR_DES_JETONS)
      .setAudience(j.audience ?? audienceDe(Plateforme.Finance))
      .setSubject(j.sub)
      .setIssuedAt(maintenant)
      .setExpirationTime(maintenant + (j.expireDansS ?? 15 * 60))
      .sign(j.cle ?? privateKey);
  };

  return {
    app,
    baseUrl: await app.getUrl(),
    prisma: app.get(PrismaService),
    comptes,
    horloge,
    signer,
    droitsFinance: (roles) =>
      droitsPourPlateforme(
        roles.flatMap((role) => resolveGrants(role)),
        Plateforme.Finance,
      ),
    get: (token) => app.get(token as never, { strict: false }),
    close: async () => {
      await app.close();
      await comptes.arreter();
    },
  };
}
