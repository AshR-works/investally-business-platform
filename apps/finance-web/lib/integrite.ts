/** Alerte d'intégrité renvoyée par l'API Finance (`GET /controles-chaine/alertes`, D223, D104). */
export interface AlerteIntegrite {
  dossierId: string;
  raisonSociale: string;
  raison: 'DEFAUT' | 'SANS_CONTROLE';
  controleId: string | null;
  lanceLe: string | null;
  anomalie: string | null;
  rangEnDefaut: number | null;
}

/** Droit qui fait voir le bandeau : celui de consulter les contrôles d'intégrité (comptable, responsable comptable, contrôleur). */
export const DROIT_ALERTES = 'finance.integrity.read';

const quand = (iso: string | null): string => (iso ? new Date(iso).toLocaleString('fr-FR') : '');

/** Titre du bandeau : défauts d'abord, car ils disent que des écritures ont pu être altérées. */
export function titreAlertes(alertes: readonly AlerteIntegrite[]): string {
  const defauts = alertes.filter((a) => a.raison === 'DEFAUT').length;
  if (defauts > 0) return defauts === 1 ? 'Défaut d’intégrité des écritures' : `Défauts d’intégrité des écritures (${defauts} dossiers)`;
  return 'Contrôle d’intégrité des écritures en retard';
}

/** Une ligne par dossier, sans montant ni libellé de pièce. */
export function ligneAlerte(a: AlerteIntegrite): string {
  if (a.raison === 'DEFAUT') {
    const rang = a.rangEnDefaut === null ? '' : `, rang ${a.rangEnDefaut}`;
    return `${a.raisonSociale} : ${a.anomalie ?? 'anomalie'}${rang} (contrôle du ${quand(a.lanceLe)})`;
  }
  return a.lanceLe
    ? `${a.raisonSociale} : aucun contrôle depuis le ${quand(a.lanceLe)}`
    : `${a.raisonSociale} : jamais contrôlé`;
}

/** Conduite à tenir, selon la nature des alertes. */
export function conduiteATenir(alertes: readonly AlerteIntegrite[]): string {
  return alertes.some((a) => a.raison === 'DEFAUT')
    ? 'Des écritures validées ont peut-être été modifiées hors de l’application. Ne validez plus de pièce dans ce dossier et prévenez le responsable comptable et le contrôleur. Le bandeau disparaîtra après un contrôle conforme.'
    : 'Le contrôle de nuit ne tourne plus. Prévenez l’équipe technique. Le bandeau disparaîtra après le prochain contrôle.';
}
