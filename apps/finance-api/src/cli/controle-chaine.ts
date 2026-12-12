import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { ControleIntegriteService } from '../modules/integrite';
import { codeDeSortie, lignesDuBilan } from './controle-chaine.logic';

/**
 * Tâche de nuit (D221, D103) : contrôle l'intégrité de la chaîne de chaque dossier et en laisse la trace. Lancée par le serveur
 * (service `finance-controle` de la composition), avec le rôle d'exécution de l'API. Code de sortie non nul en cas de défaut.
 *   node dist/src/cli/controle-chaine.js
 */
async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const bilan = await app.get(ControleIntegriteService).lancerPlanifie();
    for (const ligne of lignesDuBilan(bilan)) console.log(ligne);
    process.exitCode = codeDeSortie(bilan);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
