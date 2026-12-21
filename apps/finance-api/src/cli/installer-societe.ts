import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { ActorContext } from '@investally/noyau';
import { AppModule } from '../app.module';
import { AUDIT_RECORDER, AuditAction, type AuditRecorder } from '../modules/audit';
import { PrismaService } from '../platform/prisma.service';
import { exerciceCivil } from './plan-comptable.logic';
import { lireArgumentsInstallation } from './recette.logic';

/**
 * Installe la société de tête du groupe (Investally) et son premier exercice civil : premier geste d'une mise en production de la
 * Finance (D132), avant l'import du plan, des journaux et des codes de taxe. Autorisée en production. Idempotent : une société de tête
 * de même raison sociale est reprise telle quelle, un exercice déjà ouvert n'est pas recréé ; la base crée ses douze périodes. Refusée
 * s'il existe déjà une autre société de tête : les sociétés rattachées se créent ensuite à l'écran (« Sociétés du groupe », G-b).
 * Chaque création est auditée, sans auteur nominatif (commande du serveur).
 *   node dist/src/cli/installer-societe.js --raison-sociale="Investally" --exercice=2026
 * Affiche l'identifiant de la société sur la dernière ligne (« dossier=<id> »), pour les commandes suivantes.
 */
const acteur: ActorContext = { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'cli:installer-societe' };

async function main() {
  const args = lireArgumentsInstallation(process.argv.slice(2));
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const prisma = app.get(PrismaService);
    const audit = app.get<AuditRecorder>(AUDIT_RECORDER);
    const { debut, fin } = exerciceCivil(args.exercice);
    const bilan = await prisma.run(async () => {
      const tetes = await prisma.db.dossier.findMany({ where: { societeMereId: null }, select: { id: true, raisonSociale: true } });
      const existante = tetes.find((d) => d.raisonSociale === args.raisonSociale);
      if (!existante && tetes.length) throw new Error(`une autre société de tête existe déjà (${tetes.length}) : installation refusée`);
      const dossier =
        existante ??
        (await prisma.db.dossier.create({
          data: { raisonSociale: args.raisonSociale, pays: 'CM', zone: 'CEMAC', devise: 'XAF', longueurComptes: 6 },
          select: { id: true },
        }));
      if (!existante)
        await audit.record({
          actor: acteur,
          module: 'finance',
          entityType: 'Dossier',
          entityId: dossier.id,
          action: AuditAction.Create,
          newValue: { raisonSociale: args.raisonSociale, pays: 'CM', zone: 'CEMAC', devise: 'XAF', longueurComptes: 6 },
        });
      const exercice = await prisma.db.exercice.findFirst({ where: { dossierId: dossier.id, debut }, select: { id: true } });
      if (!exercice) {
        const cree = await prisma.db.exercice.create({ data: { dossierId: dossier.id, debut, fin }, select: { id: true } });
        await audit.record({
          actor: acteur,
          module: 'finance',
          entityType: 'Exercice',
          entityId: cree.id,
          action: AuditAction.Create,
          newValue: { dossierId: dossier.id, debut: debut.toISOString().slice(0, 10), fin: fin.toISOString().slice(0, 10) },
        });
      }
      return { id: dossier.id, societeCreee: !existante, exerciceCree: !exercice };
    });
    console.log(
      `Société de tête ${bilan.societeCreee ? 'créée' : 'déjà installée'} ; exercice ${args.exercice} ${bilan.exerciceCree ? 'ouvert' : 'déjà ouvert'}.`,
    );
    console.log(`dossier=${bilan.id}`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
