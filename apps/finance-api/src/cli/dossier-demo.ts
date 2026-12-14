import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../platform/prisma.service';
import { DOSSIER_DEMO, exerciceCivil, refuserBaseDistante, refuserProduction } from './plan-comptable.logic';

/**
 * Crée, s'il n'existe pas, le dossier fictif des piles locales (R1b-1, D109) avec l'exercice civil en cours (ses douze périodes sont
 * créées par la base). Idempotent. Interdit en production et sur une base distante.
 *   node dist/src/cli/dossier-demo.js
 */
async function main() {
  refuserProduction('Dossier de démonstration');
  refuserBaseDistante();
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const db = app.get(PrismaService).db;
    const existant = await db.dossier.findFirst({ where: { raisonSociale: DOSSIER_DEMO.raisonSociale }, select: { id: true } });
    const dossier = existant ?? (await db.dossier.create({ data: { ...DOSSIER_DEMO }, select: { id: true } }));
    const annee = new Date().getUTCFullYear();
    const { debut, fin } = exerciceCivil(annee);
    const exercice = await db.exercice.findFirst({ where: { dossierId: dossier.id, debut }, select: { id: true } });
    if (!exercice) await db.exercice.create({ data: { dossierId: dossier.id, debut, fin } });
    console.log(`Dossier de démonstration ${existant ? 'déjà présent' : 'créé'} (${dossier.id}) ; exercice ${annee} ${exercice ? 'déjà ouvert' : 'ouvert'}.`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
