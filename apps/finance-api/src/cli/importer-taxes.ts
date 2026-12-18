import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { TaxesService } from '../modules/taxes';
import { lireArguments } from './plan-comptable.logic';
import { lignesDuBilanTaxes } from './taxes.logic';

/**
 * Importe le classeur des codes de taxe au format CSV dans un dossier (R1e-1, D118 option B) : une ligne par version datée. Tout ou
 * rien ; crée et met à jour, ne supprime rien. Le classeur est validé par le RAF ; les 25 codes de départ restent provisoires (D111).
 *   node dist/src/cli/importer-taxes.js --fichier=<codes-de-taxe.csv> [--dossier=<id>]
 * Sans --dossier, le dossier doit être unique. Le fichier reste hors du dépôt ; l'audit garde son nom et son empreinte, pas son contenu.
 * Sortie 1 si les arguments manquent ou en cas d'échec, 2 si l'import est refusé.
 */
async function main() {
  const args = lireArguments(process.argv.slice(2));
  const contenu = readFileSync(args.fichier);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const service = app.get(TaxesService);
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
      },
      { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'cli:importer-taxes' },
    );
    for (const ligne of lignesDuBilanTaxes(bilan)) console.log(ligne);
    process.exitCode = bilan.erreurs.length ? 2 : 0;
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
