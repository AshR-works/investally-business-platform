import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import type { ActorContext } from '@investally/noyau';
import { AppModule } from '../app.module';
import { EcrituresService } from '../modules/ecritures';
import { PrismaService } from '../platform/prisma.service';
import { lireJeuEssai, manquesDuDossier, totalDebit } from './jeu-essai.logic';
import { refuserBaseDistante } from './plan-comptable.logic';
import { lireArgumentsChargement } from './recette.logic';

/**
 * Pile de recette (D132) : charge les écritures du RAF (fichier hors du dépôt, format du jeu d'essai D117) en **brouillons** d'un
 * compte nominatif, par le service des écritures, comme une saisie à l'écran : chaque pièce est contrôlée et auditée. Rien n'est
 * validé : une autre personne valide à l'écran (G9), ou la balance provisoire les compte (RAF-2). Tout ou rien sur le contrôle du
 * fichier ; refusé si la société a déjà des pièces de ce fichier (même libellé et même date), pour ne pas charger deux fois.
 * Réservé aux bases locales.
 *   node dist/src/cli/charger-ecritures.js --fichier=<écritures CSV> --dossier=<id> --auteur=<identifiant du compte>
 */
async function main() {
  refuserBaseDistante();
  const args = lireArgumentsChargement(process.argv.slice(2));
  const jeu = lireJeuEssai(readFileSync(args.fichier, 'utf8'));
  if (jeu.erreurs.length) throw new Error(`fichier refusé, rien n'est chargé :\n  ${jeu.erreurs.slice(0, 50).join('\n  ')}`);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const prisma = app.get(PrismaService);
    const ecritures = app.get(EcrituresService);
    const dossierId = args.dossier;
    const comptes = new Map((await prisma.db.compte.findMany({ where: { dossierId }, select: { id: true, numero: true } })).map((c) => [c.numero, c.id]));
    const journaux = new Map((await prisma.db.journal.findMany({ where: { dossierId }, select: { id: true, code: true } })).map((j) => [j.code, j.id]));
    if (!comptes.size) throw new Error('société introuvable ou sans plan de comptes');
    const manques = manquesDuDossier(jeu.pieces, new Set(comptes.keys()), new Set(journaux.keys()));
    if (manques.length) throw new Error(`rien n'est chargé, il manque : ${manques.join(', ')}`);
    const deja = await prisma.db.piece.count({
      where: { dossierId, OR: jeu.pieces.map((p) => ({ libelle: p.libelle, datePiece: new Date(`${p.date}T00:00:00Z`) })) },
    });
    if (deja) throw new Error(`${deja} pièce(s) de ce fichier déjà présente(s) : rien n'est chargé`);
    const acteur: ActorContext = { userId: args.auteur, sessionId: null, ipAddress: '127.0.0.1', device: 'cli:charger-ecritures' };
    let chargees = 0;
    for (const p of jeu.pieces) {
      await ecritures.creer(
        dossierId,
        {
          journalId: journaux.get(p.journal)!,
          datePiece: p.date,
          libelle: p.libelle,
          referenceJustificatif: null,
          dateJustificatif: null,
          lignes: p.lignes.map((l) => ({ compteId: comptes.get(l.compte)!, debit: l.debit, credit: l.credit })),
        },
        acteur,
      );
      chargees++;
    }
    console.log(`${chargees} pièce(s) chargée(s) en brouillons, total des débits ${totalDebit(jeu.pieces).toLocaleString('fr-FR')} F.`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
