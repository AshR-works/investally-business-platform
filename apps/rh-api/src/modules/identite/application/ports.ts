import type { DroitsDePlateforme } from '@investally/acces';

/** Ce qu'un jeton d'accès RH valide affirme (signature, émetteur, audience RH et échéance déjà vérifiés). */
export interface JetonRh {
  sub: string;
  sid: string;
  amr: readonly string[];
  droits: DroitsDePlateforme;
}

/** Vérifie un jeton d'accès avec la clé PUBLIQUE du service des comptes ; `null` pour tout jeton refusé. */
export interface VerificateurDeJeton {
  verifier(jeton: string, now: Date): Promise<JetonRh | null>;
}
export const VERIFICATEUR_DE_JETON = Symbol('VerificateurDeJeton');

/** État d'une session selon le service des comptes, ou `indisponible` s'il ne répond pas. */
export type EtatDeSession = { active: false } | { active: true; utilisateur: string; plateforme: string } | 'indisponible';

/** Interroge le service des comptes sur l'état d'une session (interface interne, LC-1). */
export interface SourceEtatDeSession {
  lire(sessionId: string): Promise<EtatDeSession>;
}
export const SOURCE_ETAT_DE_SESSION = Symbol('SourceEtatDeSession');

/** Collaborateurs directs d'un compte dans l'organigramme RH (portée « Équipe », LC-3) : comptes liés à leurs fiches. */
export interface EquipeDeLOrganigramme {
  membresDe(userId: string): Promise<string[]>;
}
export const EQUIPE_DE_L_ORGANIGRAMME = Symbol('EquipeDeLOrganigramme');
