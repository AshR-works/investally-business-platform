import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import type { ActorContext } from '@investally/noyau';
import { AppModule } from '../app.module';
import { EcrituresService } from '../modules/ecritures';
import { PrismaService } from '../platform/prisma.service';
import { BilanPiecesDemo, lignesDuBilanPieces, planifierPiecesDemo } from './pieces-demo.logic';
import { BilanJeuEssai, lignesDuBilanJeuEssai, lireJeuEssai, manquesDuDossier, totalDebit } from './jeu-essai.logic';
import { DOSSIER_DEMO, refuserBaseDistante, refuserProduction } from './plan-comptable.logic';

/**
 * Écritures de démonstration du dossier fictif (piles locales). Les pièces passent par le service des écritures, comme à l'écran :
 * saisies par l'agent de saisie, validées par le comptable (jamais par leur auteur), contrepassation validée par le responsable
 * financier ; chaque geste est audité. Ne fait rien si le dossier a déjà une pièce. Interdit en production et sur une base distante.
 *   node dist/src/cli/pieces-demo.js --saisie=<id> --comptable=<id> --responsable=<id> [--fichier=<jeu d'essai CSV>]
 * Avec --fichier, le jeu d'essai du RAF (hors du dépôt, D117) remplace les écritures de démonstration : toutes ses pièces sont saisies
 * puis validées, dans l'ordre du fichier, et la numérotation obtenue est comparée à la sienne.
 * Les identifiants sont ceux des comptes de démonstration du service des comptes (la pile les lit après les avoir créés).
 */
function lireIdentifiants(args: readonly string[]): { saisie: string; comptable: string; responsable: string } {
  const valeur = (nom: string): string => {
    const v = args.find((a) => a.startsWith(`--${nom}=`))?.slice(nom.length + 3);
    if (!v || !/^[0-9a-f-]{36}$/i.test(v)) throw new Error(`--${nom}=<identifiant du compte de démonstration> est obligatoire`);
    return v;
  };
  return { saisie: valeur('saisie'), comptable: valeur('comptable'), responsable: valeur('responsable') };
}

const acteur = (userId: string): ActorContext => ({ userId, sessionId: null, ipAddress: '127.0.0.1', device: 'cli:pieces-demo' });

async function main() {
  refuserProduction('Écritures de démonstration');
  refuserBaseDistante();
  const ids = lireIdentifiants(process.argv.slice(2));
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const prisma = app.get(PrismaService);
    const ecritures = app.get(EcrituresService);
    const dossier = await prisma.db.dossier.findFirst({ where: { raisonSociale: DOSSIER_DEMO.raisonSociale }, select: { id: true } });
    if (!dossier) throw new Error('dossier de démonstration absent : lancez d’abord dossier-demo');
    const bilan: BilanPiecesDemo = { dejaPresentes: 0, validees: 0, brouillons: 0, contrepassees: 0, comptesManquants: [], societeDeBourseEcartee: false };
    bilan.dejaPresentes = await prisma.db.piece.count({ where: { dossierId: dossier.id } });
    const fichier = process.argv.find((a) => a.startsWith('--fichier='))?.slice('--fichier='.length);
    if (fichier) {
      const jeu = lireJeuEssai(readFileSync(fichier, 'utf8'));
      if (jeu.erreurs.length) throw new Error(`jeu d'essai refusé :\n  ${jeu.erreurs.join('\n  ')}`);
      const essai: BilanJeuEssai = { dejaPresentes: bilan.dejaPresentes, validees: 0, total: totalDebit(jeu.pieces), ecartsDeNumero: [] };
      if (!essai.dejaPresentes) {
        const comptes = new Map(
          (await prisma.db.compte.findMany({ where: { dossierId: dossier.id }, select: { id: true, numero: true } })).map((c) => [c.numero, c.id]),
        );
        const journaux = new Map(
          (await prisma.db.journal.findMany({ where: { dossierId: dossier.id }, select: { id: true, code: true } })).map((j) => [j.code, j.id]),
        );
        const manques = manquesDuDossier(jeu.pieces, new Set(comptes.keys()), new Set(journaux.keys()));
        if (manques.length) throw new Error(`jeu d'essai non rejoué : ${manques.join(', ')}`);
        for (const p of jeu.pieces) {
          const saisie = {
            journalId: journaux.get(p.journal)!,
            datePiece: p.date,
            libelle: p.libelle,
            referenceJustificatif: null,
            dateJustificatif: null,
            lignes: p.lignes.map((l) => ({ compteId: comptes.get(l.compte)!, debit: l.debit, credit: l.credit })),
          };
          const piece = await ecritures.creer(dossier.id, saisie, acteur(ids.saisie));
          const validee = await ecritures.valider(dossier.id, piece.id, piece.version, acteur(ids.comptable));
          essai.validees++;
          if (validee.numero !== p.numero) essai.ecartsDeNumero.push(`${p.numero} → ${validee.numero ?? '(aucun)'}`);
        }
      }
      for (const ligne of lignesDuBilanJeuEssai(essai)) console.log(ligne);
      return;
    }
    if (!bilan.dejaPresentes) {
      const comptes = new Map(
        (await prisma.db.compte.findMany({ where: { dossierId: dossier.id }, select: { id: true, numero: true } })).map((c) => [c.numero, c.id]),
      );
      const journaux = new Map(
        (await prisma.db.journal.findMany({ where: { dossierId: dossier.id }, select: { id: true, code: true } })).map((j) => [j.code, j.id]),
      );
      const plan = planifierPiecesDemo(new Set(comptes.keys()), new Date().toISOString().slice(0, 10));
      bilan.comptesManquants = plan.comptesManquants;
      bilan.societeDeBourseEcartee = plan.societeDeBourseEcartee;
      for (const { operation: op, datePiece } of plan.pieces) {
        const journalId = journaux.get(op.journal);
        if (!journalId) throw new Error(`journal ${op.journal} absent : lancez d’abord journaux-demo`);
        const saisie = {
          journalId,
          datePiece,
          libelle: op.libelle,
          referenceJustificatif: op.reference ?? null,
          dateJustificatif: op.reference ? datePiece : null,
          lignes: op.lignes.map(([compte, debit, credit]) => ({ compteId: comptes.get(compte)!, debit, credit })),
        };
        const piece = await ecritures.creer(dossier.id, saisie, acteur(ids.saisie));
        if (op.brouillon) {
          bilan.brouillons++;
          continue;
        }
        await ecritures.valider(dossier.id, piece.id, piece.version, acteur(ids.comptable));
        bilan.validees++;
        if (op.contrepasser) {
          const inverse = await ecritures.contrepasser(dossier.id, piece.id, datePiece, undefined, acteur(ids.comptable));
          await ecritures.valider(dossier.id, inverse.id, inverse.version, acteur(ids.responsable));
          bilan.contrepassees++;
          bilan.validees++;
        }
      }
    }
    for (const ligne of lignesDuBilanPieces(bilan)) console.log(ligne);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
