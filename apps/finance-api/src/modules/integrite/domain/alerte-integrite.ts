import type { ControleChaine } from './controle-chaine';

/** Délai au-delà duquel l'absence de contrôle est une alerte : la tâche de nuit ne tourne plus (D104). */
export const DELAI_SANS_CONTROLE_H = 48;

/** État d'un dossier pour l'alerte : sa date de création et son dernier contrôle (s'il en a un). */
export interface EtatDossier {
  dossierId: string;
  raisonSociale: string;
  creeLe: Date;
  dernier: ControleChaine | null;
}

/** Une alerte d'intégrité : le dernier contrôle est en défaut, ou aucun contrôle récent. */
export interface AlerteIntegrite {
  dossierId: string;
  raisonSociale: string;
  raison: 'DEFAUT' | 'SANS_CONTROLE';
  /** Dernier contrôle connu (null si le dossier n'a jamais été contrôlé). */
  controleId: string | null;
  lanceLe: Date | null;
  anomalie: string | null;
  rangEnDefaut: number | null;
}

/**
 * Alertes d'intégrité (D223, D104), sans acquittement : un dossier reste en alerte tant que son DERNIER contrôle est en défaut, ou tant
 * qu'il n'a pas été contrôlé depuis `DELAI_SANS_CONTROLE_H` heures (un dossier plus récent que ce délai attend sa première nuit).
 */
export function alertesIntegrite(etats: readonly EtatDossier[], maintenant: Date): AlerteIntegrite[] {
  const limite = maintenant.getTime() - DELAI_SANS_CONTROLE_H * 3_600_000;
  const alertes: AlerteIntegrite[] = [];
  for (const etat of etats) {
    const d = etat.dernier;
    const base = { dossierId: etat.dossierId, raisonSociale: etat.raisonSociale, controleId: d?.id ?? null, lanceLe: d?.lanceLe ?? null };
    if (d?.resultat === 'DEFAUT') {
      alertes.push({ ...base, raison: 'DEFAUT', anomalie: d.anomalie, rangEnDefaut: d.rangEnDefaut });
    } else if ((d ? d.lanceLe.getTime() : etat.creeLe.getTime()) < limite) {
      alertes.push({ ...base, raison: 'SANS_CONTROLE', anomalie: null, rangEnDefaut: null });
    }
  }
  return alertes;
}

/**
 * État d'intégrité d'une société, pour l'accueil (G-c, D125) : CONFORME (dernier contrôle sans défaut, récent), DEFAUT, SANS_CONTROLE
 * (pas de contrôle depuis `DELAI_SANS_CONTROLE_H` heures) ou EN_ATTENTE (société plus récente que ce délai, jamais contrôlée). Mêmes
 * règles que l'alerte : DEFAUT et SANS_CONTROLE sont exactement les alertes en cours.
 */
export type EtatIntegrite = 'CONFORME' | 'DEFAUT' | 'SANS_CONTROLE' | 'EN_ATTENTE';

export interface EtatIntegriteSociete {
  dossierId: string;
  etat: EtatIntegrite;
  /** Date du dernier contrôle (null si jamais contrôlée). */
  lanceLe: Date | null;
}

export function etatsIntegrite(etats: readonly EtatDossier[], maintenant: Date): EtatIntegriteSociete[] {
  const enAlerte = new Map(alertesIntegrite(etats, maintenant).map((a) => [a.dossierId, a.raison]));
  return etats.map((e) => ({
    dossierId: e.dossierId,
    etat: enAlerte.get(e.dossierId) ?? (e.dernier ? 'CONFORME' : 'EN_ATTENTE'),
    lanceLe: e.dernier?.lanceLe ?? null,
  }));
}
