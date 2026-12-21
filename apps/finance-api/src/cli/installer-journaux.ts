import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../platform/prisma.service';
import { installerJournaux } from './journaux.installation';
import { lignesDuBilanJournaux } from './journaux.logic';
import { lireDossier } from './recette.logic';

/**
 * Crée dans une société les comptes ajoutés par D111 et les journaux AC, VE, BQ1, CA et OD (R1c-1) : geste d'installation de la Finance
 * (D132), après l'import du plan. Autorisée en production. Idempotent : ne modifie jamais un compte ni un journal existant.
 *   node dist/src/cli/installer-journaux.js --dossier=<id>
 */
async function main() {
  const dossierId = lireDossier(process.argv.slice(2));
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const prisma = app.get(PrismaService);
    if (!(await prisma.db.dossier.findUnique({ where: { id: dossierId }, select: { id: true } }))) throw new Error('société introuvable');
    const bilan = await installerJournaux(prisma, dossierId);
    for (const ligne of lignesDuBilanJournaux(bilan)) console.log(ligne);
    if (bilan.journauxSansContrepartie.length) process.exitCode = 2;
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
