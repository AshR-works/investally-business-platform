/**
 * Inactivité (IW-3, D86) : logique pure, sans navigateur, partagée par toutes les plateformes.
 *
 * - L'inactivité se mesure aux **gestes** de l'utilisateur (clavier, souris, toucher), pas aux appels à l'API, et elle est **partagée entre
 *   les onglets** de la même plateforme (le dernier geste est écrit dans le stockage local, sous une clé propre à la plateforme).
 * - Un **avertissement** s'affiche deux minutes avant l'échéance (WCAG 2.2.1 : au moins 20 secondes pour prolonger d'un geste simple).
 * - Tant que l'utilisateur agit, la session est **entretenue** auprès du service des comptes (rafraîchissement au plus toutes les 10 minutes,
 *   un seul onglet à la fois) : l'échéance du serveur reste toujours postérieure à celle affichée ici.
 */

/** Délai entre l'avertissement et la déconnexion. */
export const WARNING_MS = 2 * 60_000;
/** Intervalle minimal entre deux rafraîchissements d'entretien. */
export const KEEPALIVE_MS = 10 * 60_000;
/** Un geste n'est écrit dans le stockage partagé qu'au plus toutes les 15 secondes (pas d'écriture à chaque mouvement de souris). */
export const ACTIVITY_WRITE_MS = 15_000;

export type IdleState = { kind: 'active' } | { kind: 'warning'; remainingMs: number } | { kind: 'expired' };

/** État de la session d'après le dernier geste connu (tous onglets confondus). */
export function idleState(now: number, lastActivity: number, limitMs: number, warningMs = WARNING_MS): IdleState {
  const idle = Math.max(0, now - lastActivity);
  if (idle >= limitMs) return { kind: 'expired' };
  if (idle >= limitMs - warningMs) return { kind: 'warning', remainingMs: limitMs - idle };
  return { kind: 'active' };
}

/** Faut-il rafraîchir la session côté serveur ? Oui si l'utilisateur a agi depuis le dernier rafraîchissement et que celui-ci date de 10 minutes. */
export function needsKeepAlive(now: number, lastActivity: number, lastRefresh: number, intervalMs = KEEPALIVE_MS): boolean {
  return lastActivity > lastRefresh && now - lastRefresh >= intervalMs;
}

/**
 * Un événement est-il un vrai geste ? Le navigateur émet des `mousemove` artificiels quand le contenu bouge sous un curseur immobile
 * (ouverture ou fermeture d'une fenêtre, rendu d'une liste) : sans ce filtre, une souris posée sur la page prolongerait la session
 * indéfiniment. Seul un déplacement réel (`movementX` ou `movementY` non nul) compte ; les autres gestes comptent toujours.
 */
export function isRealGesture(event: { type: string; movementX?: number; movementY?: number }): boolean {
  if (event.type !== 'mousemove') return true;
  return (event.movementX ?? 0) !== 0 || (event.movementY ?? 0) !== 0;
}

/** Secondes restantes affichées (arrondies au-dessus : jamais « 0 s » avant l'échéance). */
export const remainingSeconds = (ms: number): number => Math.max(0, Math.ceil(ms / 1000));

/** Texte du compte à rebours : « 1 min 05 s », « 42 s ». */
export function formatRemaining(ms: number): string {
  const total = remainingSeconds(ms);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes > 0 ? `${minutes} min ${String(seconds).padStart(2, '0')} s` : `${seconds} s`;
}

/** Annonces vocales : à l'ouverture, puis à 60, 30 et 10 secondes seulement (une annonce par seconde rendrait la page inutilisable). */
export function shouldAnnounce(previousSeconds: number | null, seconds: number): boolean {
  if (previousSeconds === null) return true;
  return [60, 30, 10].some((mark) => previousSeconds > mark && seconds <= mark);
}

/** Clés du stockage partagé, propres à chaque plateforme (deux plateformes ouvertes ne se prolongent pas l'une l'autre). */
export const activityKey = (platform: string): string => `investally:activite:${platform}`;
export const refreshKey = (platform: string): string => `investally:rafraichi:${platform}`;
/** Motif de la dernière déconnexion, lu par l'écran de connexion (stockage de l'onglet, effacé à la lecture). */
export const LOGOUT_REASON_KEY = 'investally:deconnexion';

/**
 * Essai local seulement : `localStorage['investally:inactivite:essai-minutes']` raccourcit la durée (3 à 180 minutes) pour jouer
 * l'avertissement sans attendre trois heures. Ignoré hors de `127.0.0.1` et `localhost` : sur un vrai domaine, la durée est toujours celle de la plateforme.
 * Minimum 3 minutes : en dessous de la fenêtre d'avertissement (2 min) plus une minute, l'avertissement se rouvrirait aussitôt après « Rester connecté ».
 */
export const TRIAL_MINUTES_KEY = 'investally:inactivite:essai-minutes';
export function effectiveLimitMs(limitMs: number, hostname: string, trialRaw: string | null): number {
  if (hostname !== '127.0.0.1' && hostname !== 'localhost') return limitMs;
  const minutes = trialRaw === null ? Number.NaN : Number(trialRaw);
  return Number.isInteger(minutes) && minutes >= 3 && minutes <= 180 ? minutes * 60_000 : limitMs;
}

/** Lit un horodatage du stockage ; valeur absente ou illisible : `fallback`. */
export function readStamp(raw: string | null, fallback: number): number {
  const value = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}
