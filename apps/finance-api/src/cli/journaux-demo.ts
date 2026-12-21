import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../platform/prisma.service';
import { installerJournaux } from './journaux.installation';
import { lignesDuBilanJournaux } from './journaux.logic';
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
    for (const ligne of lignesDuBilanJournaux(await installerJournaux(prisma, dossier.id))) console.log(ligne);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
