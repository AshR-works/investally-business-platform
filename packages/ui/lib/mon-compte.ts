import type { SessionView } from './types';

/**
 * « Mon compte » des plateformes séparées (D107, MC-1 à MC-3) : un seul écran (`screens/account-screen.tsx`), monté à la même
 * adresse dans la RH, l'Administration et la Finance. Il parle au service des comptes par le relais `/api/v1/auth/*` de chaque
 * application ; il n'y a donc rien à ajouter côté serveur.
 */
export const ACCOUNT_PATH = '/compte';

/** Une de mes sessions, telle que la renvoie le service des comptes : chaque session appartient à UNE plateforme (D82). */
export interface MaSession extends SessionView {
  plateforme: string;
}

/** Ordre d'affichage : la session courante d'abord, puis la plus récemment active (MC-3 : toutes les plateformes, rien n'est filtré). */
export function ordonnerSessions(sessions: readonly MaSession[]): MaSession[] {
  return [...sessions].sort((a, b) => Number(b.current) - Number(a.current) || b.lastSeenAt.localeCompare(a.lastSeenAt));
}

/** Avertissement affiché avant de changer de mot de passe : le service des comptes ferme alors toutes les autres sessions. */
export const AVERTISSEMENT_MOT_DE_PASSE =
  'Changer de mot de passe ferme toutes vos autres sessions, sur toutes les plateformes (Ressources humaines, Finance, Administration) : il faudra vous y reconnecter. Cette session-ci reste ouverte.';

/** Message après « Déconnecter tous mes autres appareils ». */
export function messageRevocation(revoked: number): string {
  if (revoked === 0) return 'Aucune autre session n’était ouverte.';
  return revoked === 1 ? '1 autre session révoquée.' : `${revoked} autres sessions révoquées.`;
}

/** Texte de confirmation de « Déconnecter tous mes autres appareils ». */
export function confirmationAutres(count: number): string {
  const sujet = count === 1 ? 'Votre autre session sera fermée' : `Vos ${count} autres sessions seront fermées`;
  return `${sujet} immédiatement, sur toutes les plateformes. Cette session-ci reste ouverte. Un code de votre application d’authentification peut vous être demandé.`;
}
