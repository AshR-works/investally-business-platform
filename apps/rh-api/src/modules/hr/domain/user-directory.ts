/** Ce que le module RH a le droit de savoir d'un compte : son existence, son nom et son statut (jamais d'e-mail ni de secret). */
export interface UserRef {
  id: string;
  displayName: string;
  /** Statut du compte (`ACTIVE`, `PENDING`, `LOCKED`, `DISABLED`). */
  status: string;
}

/**
 * Port de lecture des comptes d'accès (LC-4) : le module RH ne dépend pas du modèle des utilisateurs. Les comptes vivent
 * dans le service des comptes ; s'il ne répond pas, les méthodes lèvent `UNAVAILABLE` (503) plutôt que de répondre
 * « introuvable » : le reste de la RH continue de fonctionner.
 */
export interface UserDirectory {
  find(id: string): Promise<UserRef | null>;
  findMany(ids: readonly string[]): Promise<UserRef[]>;
  /** Les comptes auxquels une fiche d'employé peut encore être liée (ni désactivés ni verrouillés), triés par nom. */
  assignable(): Promise<UserRef[]>;
}

export const USER_DIRECTORY = Symbol('UserDirectory');
