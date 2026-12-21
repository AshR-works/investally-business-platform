import 'reflect-metadata';
import { readFileSync, writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { EditionsService } from '../modules/editions';
import { PrismaService } from '../platform/prisma.service';
import { comparerBalance, LigneObtenue, lignesDuBilanComparaison, lireArgumentsComparaison, lireBalanceAttendue, rapportCsv } from './recette.logic';

/**
 * Pile de recette (D132) : compare la balance de l'application à la balance attendue du RAF, compte par compte, au franc près (annexe B
 * de la séance). La balance obtenue vient du service des éditions, celui de l'écran : du début de l'exercice qui contient la date à cette
 * date ; avec --brouillons, l'édition provisoire (RAF-2). Lecture seule. Code de sortie 0 si identique, 2 s'il y a un écart.
 *   node dist/src/cli/comparer-balance.js --dossier=<id> --attendu=<balance CSV> --au=<AAAA-MM-JJ> [--brouillons] [--mode=soldes]
 *     [--sortie=<rapport CSV>]
 */
async function main() {
  const args = lireArgumentsComparaison(process.argv.slice(2));
  const attendue = lireBalanceAttendue(readFileSync(args.attendu, 'utf8'), args.mode);
  if (attendue.erreurs.length) throw new Error(`balance attendue refusée :\n  ${attendue.erreurs.slice(0, 50).join('\n  ')}`);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const prisma = app.get(PrismaService);
    const au = new Date(`${args.au}T00:00:00Z`);
    const exercice = await prisma.db.exercice.findFirst({
      where: { dossierId: args.dossier, debut: { lte: au }, fin: { gte: au } },
      select: { id: true, debut: true },
    });
    if (!exercice) throw new Error(`aucun exercice de cette société ne contient le ${args.au}`);
    const balance = await app.get(EditionsService).balance(args.dossier, {
      exerciceId: exercice.id,
      du: exercice.debut.toISOString().slice(0, 10),
      au: args.au,
      provisoire: args.brouillons,
    });
    const obtenue: LigneObtenue[] = balance.lignes.map((l) =>
      args.mode === 'soldes'
        ? { compte: l.numero, libelle: l.libelle, debit: l.soldeDebiteur, credit: l.soldeCrediteur }
        : { compte: l.numero, libelle: l.libelle, debit: l.anterieur.debit + l.periode.debit, credit: l.anterieur.credit + l.periode.credit },
    );
    const comparaison = comparerBalance(attendue.lignes, obtenue);
    for (const ligne of lignesDuBilanComparaison(comparaison, args.mode, args.brouillons ? balance.brouillons : null)) console.log(ligne);
    if (args.sortie) {
      writeFileSync(args.sortie, rapportCsv(comparaison), { encoding: 'utf8', mode: 0o600 });
      console.log(`Rapport écrit : ${args.sortie}`);
    }
    process.exitCode = comparaison.ecarts.length ? 2 : 0;
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
