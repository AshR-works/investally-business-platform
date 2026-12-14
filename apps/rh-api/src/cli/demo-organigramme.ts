import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Scope } from '@investally/acces';
import type { AccessContext } from '@investally/acces';
import { AppModule } from '../app.module';
import { RegisterEmployeeUseCase } from '../modules/hr/application/employee-use-cases';
import { ComptesInternesClient } from '../platform/comptes-internes.client';
import { PrismaService } from '../platform/prisma.service';
import { assertDemoAllowed, DEMO_ORGANIGRAMME, workEmailOf } from './demo-organigramme.logic';

/** Acteur technique de l'outil : seul le droit de créer une fiche, aucune session. */
const ACCESS: AccessContext = { actorId: 'demo-organigramme', grants: [{ permission: 'hr.employee.create', scope: Scope.All }], teamMemberIds: [] };
const ACTOR = { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'demo-organigramme' };

/**
 * Charge l'organigramme de démonstration dans la base de l'API RH (développement et recette SEULEMENT).
 *   node dist/src/cli/demo-organigramme.js   (DATABASE_URL, COMPTES_INTERNE_URL, COMPTES_SERVICE_TOKEN)
 * Les comptes sont retrouvés par l'interface interne du service des comptes (LC-4), comme en fonctionnement normal ; les fiches passent par le
 * vrai cas d'usage (contrôles et audit). Idempotent : une fiche déjà présente (même adresse professionnelle) est laissée telle quelle.
 */
async function main() {
  assertDemoAllowed();
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const prisma = app.get(PrismaService);
    const comptes = app.get(ComptesInternesClient);
    const register = app.get(RegisterEmployeeUseCase);
    const ids = new Map<string, string>();
    let created = 0;
    for (const e of DEMO_ORGANIGRAMME) {
      const workEmail = workEmailOf(e);
      const existing = await prisma.db.employee.findFirst({ where: { workEmail }, select: { id: true } });
      if (existing) {
        ids.set(e.key, existing.id);
        continue;
      }
      let userId: string | null = null;
      if (e.account) {
        const found = await comptes.lire(`/interne/v1/comptes?recherche=${encodeURIComponent(e.account)}&limite=5`);
        if (found === 'indisponible' || found.statut !== 200) throw new Error('Service des comptes injoignable : démarrez-le avant de charger l’organigramme');
        userId = (found.corps as { id: string; email: string }[]).find((c) => c.email.toLowerCase() === e.account)?.id ?? null;
        if (!userId) console.warn(`Compte de démonstration absent : ${e.account} (fiche créée sans compte)`);
      }
      const view = await register.execute({
        lastName: e.lastName,
        firstName: e.firstName,
        jobTitle: e.jobTitle,
        department: e.department,
        hiredOn: e.hiredOn,
        workEmail,
        managerEmployeeId: e.manager ? (ids.get(e.manager) ?? null) : null,
        userId,
        access: ACCESS,
        actor: ACTOR,
      });
      ids.set(e.key, view.id);
      created += 1;
    }
    console.log(`✔ Organigramme de démonstration : ${created} fiche(s) créée(s), ${DEMO_ORGANIGRAMME.length - created} déjà présente(s).`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
