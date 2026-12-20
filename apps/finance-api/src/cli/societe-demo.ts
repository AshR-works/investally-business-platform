import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DomainError } from '@investally/noyau';
import { AppModule } from '../app.module';
import { HabilitationsService, SocietesService } from '../modules/societes';
import { PrismaService } from '../platform/prisma.service';
import { DOSSIER_DEMO, refuserBaseDistante, refuserProduction } from './plan-comptable.logic';

/** Société rattachée des piles locales (G-c, D124) : fictive, créée par le service comme à l'écran (copie du paramétrage). */
export const SOCIETE_DEMO = { raisonSociale: 'Investudy (démonstration)', sigle: 'INVESTUDY', activite: 'Centre de formation (fictif)' };

const arg = (nom: string): string | undefined => process.argv.find((a) => a.startsWith(`--${nom}=`))?.slice(nom.length + 3);

/**
 * Crée, si elle n'existe pas, la société rattachée de démonstration, avec copie du plan, des journaux et des codes de taxe du dossier
 * de démonstration et son premier exercice ; puis donne la portée groupe à `--groupe` (le RAF de démonstration), accordée par `--par`
 * (l'administrateur local). Idempotent. Interdit en production et sur une base distante.
 *   node dist/src/cli/societe-demo.js --groupe=<identifiant> --par=<identifiant>
 */
async function main() {
  refuserProduction('Société de démonstration');
  refuserBaseDistante();
  const groupe = arg('groupe');
  const par = arg('par');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const db = app.get(PrismaService).db;
    const mere = await db.dossier.findFirst({ where: { raisonSociale: DOSSIER_DEMO.raisonSociale }, select: { id: true } });
    if (!mere) throw new Error('dossier de démonstration absent : lancez dossier-demo avant');
    const acteur = { userId: par ?? null, sessionId: null, ipAddress: '127.0.0.1', device: 'pile-locale' };
    const existante = await db.dossier.findFirst({ where: { raisonSociale: SOCIETE_DEMO.raisonSociale }, select: { id: true } });
    if (existante) console.log(`Société rattachée de démonstration déjà présente (${existante.id}).`);
    else {
      const creee = await app.get(SocietesService).creer(
        {
          ...SOCIETE_DEMO,
          formeJuridique: null,
          identifiantFiscal: null,
          rccm: null,
          regimeFiscal: null,
          societeMereId: mere.id,
        },
        acteur,
      );
      console.log(`Société rattachée de démonstration créée (${creee.id}) : ${JSON.stringify(creee.copie)}.`);
    }
    if (groupe && par) {
      try {
        await app.get(HabilitationsService).accorder({ personneId: groupe, portee: 'GROUPE' }, acteur);
        console.log('Portée groupe accordée au RAF de démonstration.');
      } catch (error) {
        if (!(error instanceof DomainError && error.code === 'CONFLICT')) throw error;
        console.log('Portée groupe déjà accordée au RAF de démonstration.');
      }
    }
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
