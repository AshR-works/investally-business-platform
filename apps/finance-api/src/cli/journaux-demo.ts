import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../platform/prisma.service';
import { lignesDuBilanJournaux, planifierJournaux } from './journaux.logic';
import { DOSSIER_DEMO, refuserBaseDistante, refuserProduction } from './plan-comptable.logic';

/**
 * Crée dans le dossier de démonstration les comptes ajoutés par D111 et les journaux AC, VE, BQ1, CA et OD (R1c-1). Idempotent : ne
 * modifie jamais un compte ni un journal existant. À lancer après l'import du plan. Interdit en production et sur une base distante.
 *   node dist/src/cli/journaux-demo.js
 */
async function main() {
  refuserProduction('Journaux de démonstration');
  refuserBaseDistante();
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const prisma = app.get(PrismaService);
    const dossier = await prisma.db.dossier.findFirst({ where: { raisonSociale: DOSSIER_DEMO.raisonSociale }, select: { id: true } });
    if (!dossier) throw new Error('dossier de démonstration absent : lancez d’abord dossier-demo');
    const bilan = await prisma.run(async () => {
      const comptes = await prisma.db.compte.findMany({ where: { dossierId: dossier.id }, select: { id: true, numero: true } });
      const journaux = await prisma.db.journal.findMany({ where: { dossierId: dossier.id }, select: { code: true } });
      const plan = planifierJournaux(new Set(comptes.map((c) => c.numero)), new Set(journaux.map((j) => j.code)));
      const ids = new Map(comptes.map((c) => [c.numero, c.id]));
      for (const c of plan.comptes) {
        const cree = await prisma.db.compte.create({ data: { dossierId: dossier.id, numero: c.numero, libelle: c.libelle }, select: { id: true } });
        ids.set(c.numero, cree.id);
      }
      for (const j of plan.journaux) {
        await prisma.db.journal.create({
          data: {
            dossierId: dossier.id,
            code: j.code,
            libelle: j.libelle,
            type: j.type,
            compteContrepartieId: j.contrepartie ? ids.get(j.contrepartie) : null,
          },
        });
      }
      return {
        comptesCrees: plan.comptes.map((c) => c.numero),
        journauxCrees: plan.journaux.map((j) => j.code),
        journauxPresents: journaux.map((j) => j.code).sort(),
        journauxSansContrepartie: plan.sansContrepartie,
      };
    });
    for (const ligne of lignesDuBilanJournaux(bilan)) console.log(ligne);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
