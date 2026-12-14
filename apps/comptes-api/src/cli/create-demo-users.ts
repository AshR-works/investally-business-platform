import 'reflect-metadata';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { UNIT_OF_WORK, type UnitOfWork } from '@investally/noyau';
import { AppModule } from '../app.module';
import { AUDIT_RECORDER, AuditAction, type AuditRecorder } from '../modules/audit';
import { CreateUserUseCase } from '../modules/iam/application/create-user.use-case';
import { USER_REPOSITORY, type UserRepository } from '../modules/iam/domain/auth-repositories';
import { seedCore } from '../modules/iam/infrastructure/seed-core';
import { PrismaService } from '../platform/prisma.service';
import { UuidV7Generator } from '../platform/uuid-v7-generator';
import {
  assertNotProduction,
  DEMO_USERS,
  type DemoAccountEntry,
  generateDemoPassword,
  parseApplicationUrls,
  rolesManquants,
  withDemoInfo,
} from './demo-users.logic';

/**
 * Crée un compte de démonstration par rôle (développement et recette SEULEMENT).
 *   DEMO_ACCOUNTS_FILE=<fichier.json> node dist/src/cli/create-demo-users.js
 *   DEMO_APPLICATION_URLS=RH=http://127.0.0.1:3002,ADMINISTRATION=http://127.0.0.1:3003   (facultatif)
 * Chaque ligne du fichier porte un champ « info », recalculé à chaque lancement depuis le catalogue des droits : les
 * applications où le compte entre, leur adresse (si la pile la lance) et ce qu'il peut y faire.
 * Idempotent : un compte déjà présent garde son mot de passe ; il reçoit seulement les rôles attendus qui lui manquent (compte créé
 * par une version plus ancienne de la pile), jamais de retrait, chaque ajout étant tracé dans l'audit. Chaque mot de passe est aléatoire et n'est écrit que dans le
 * fichier indiqué (droits restreints), jamais dans le dépôt ni dans l'audit. Le MFA reste obligatoire à la première connexion.
 */
async function main() {
  assertNotProduction();
  const file = process.env.DEMO_ACCOUNTS_FILE;
  if (!file) throw new Error('DEMO_ACCOUNTS_FILE est obligatoire (fichier de sortie des mots de passe)');
  const urls = parseApplicationUrls(process.env.DEMO_APPLICATION_URLS);
  const entries: DemoAccountEntry[] = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as DemoAccountEntry[]) : [];

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const prisma = app.get(PrismaService);
    await seedCore(prisma, new UuidV7Generator());
    const create = app.get(CreateUserUseCase);
    const users = app.get<UserRepository>(USER_REPOSITORY);
    const audit = app.get<AuditRecorder>(AUDIT_RECORDER);
    const unitOfWork = app.get<UnitOfWork>(UNIT_OF_WORK);
    const ids = new Map<string, string>();
    let created = 0;
    let completed = 0;
    for (const demo of DEMO_USERS) {
      const existing = await prisma.db.user.findFirst({ where: { emailKey: demo.email.toLowerCase(), deletedAt: null }, select: { id: true } });
      if (existing) {
        ids.set(demo.email, existing.id);
        const added = await unitOfWork.run(async () => {
          const before = await users.roleCodesOf(existing.id);
          const missing = rolesManquants(demo, before);
          if (missing.length === 0) return missing;
          await users.assignRoles(existing.id, missing, null);
          await audit.record({
            actor: { userId: null, sessionId: null, ipAddress: 'cli', device: 'cli:demo:users' },
            module: 'iam',
            entityType: 'User',
            entityId: existing.id,
            action: AuditAction.RoleChange,
            oldValue: { roles: [...before].sort() },
            newValue: { roles: [...before, ...missing].sort(), added: [...missing].sort(), removed: [] },
          });
          return missing;
        });
        if (added.length > 0) {
          completed++;
          console.log(`Rôles ajoutés à ${demo.email} : ${added.join(', ')}.`);
        }
        continue;
      }
      const password = generateDemoPassword();
      const user = await create.execute({
        email: demo.email,
        displayName: demo.name,
        password,
        roles: [demo.role, ...(demo.extraRoles ?? [])],
        managerId: demo.managerEmail ? (ids.get(demo.managerEmail) ?? null) : null,
        actor: { userId: null, sessionId: null, ipAddress: 'cli', device: 'cli:demo:users' },
      });
      ids.set(demo.email, user.id);
      entries.push({ email: demo.email, role: demo.role, password });
      created++;
    }
    writeFileSync(file, JSON.stringify(withDemoInfo(entries, urls), null, 2), { mode: 0o600 });
    try {
      chmodSync(file, 0o600);
    } catch {
      /* droits POSIX sans effet sous Windows */
    }
    console.log(
      `Comptes de démonstration : ${created} créé(s), ${DEMO_USERS.length - created} déjà présent(s), dont ${completed} complété(s) par des rôles manquants.`,
    );
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
