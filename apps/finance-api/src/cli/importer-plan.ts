import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PlanComptableService } from '../modules/plan-comptable';
import { lignesDuBilan, lireArguments, refuserProduction } from './plan-comptable.logic';

/**
 * Importe un plan de comptes au format CSV dans un dossier (R1b-1, D109). Tout ou rien ; crée et met à jour, ne supprime rien.
 *   node dist/src/cli/importer-plan.js --fichier=<plan.csv> [--dossier=<id>] --provisoire
 * Sans --dossier, le dossier doit être unique. Le fichier reste hors du dépôt ; l'audit garde son nom et son empreinte, pas son contenu.
 */
async function main() {
  const args = lireArguments(process.argv.slice(2));
  refuserProduction('Import d’un plan de comptes provisoire');
  const contenu = readFileSync(args.fichier);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const service = app.get(PlanComptableService);
    let dossierId = args.dossier;
    if (!dossierId) {
      const dossiers = await service.dossiers();
      if (dossiers.length !== 1) throw new Error(`${dossiers.length} dossier(s) : précisez --dossier=<id>`);
      dossierId = dossiers[0].id;
    }
    const bilan = await service.importer(
      {
        dossierId,
        texte: contenu.toString('utf8'),
        source: { nom: basename(args.fichier), empreinte: createHash('sha256').update(contenu).digest('hex') },
        provisoire: true,
      },
      { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'cli:importer-plan' },
    );
    for (const ligne of lignesDuBilan(bilan)) console.log(ligne);
    process.exitCode = bilan.erreurs.length ? 2 : 0;
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
