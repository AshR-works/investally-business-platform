/**
 * Périmètre d'une personne dans le groupe Investally (D124, ADR-0025) : les sociétés sur lesquelles ses rôles Finance s'exercent.
 * Le rôle dit ce que la personne peut faire ; l'habilitation dit sur quelle société. Règle pure, sans base ni framework.
 */
export type Portee = 'GROUPE' | 'SOCIETE';

/** Habilitation active (non retirée) d'une personne. `dossierId` est nul pour la portée GROUPE. */
export interface HabilitationActive {
  portee: Portee;
  dossierId: string | null;
}

/** Tout le groupe, ou une liste fermée de sociétés (éventuellement vide). */
export type Perimetre = { readonly groupe: true } | { readonly groupe: false; readonly societes: ReadonlySet<string> };

/**
 * - une habilitation GROUPE ouvre toutes les sociétés, y compris les futures ;
 * - sinon, les habilitations SOCIETE ouvrent exactement leurs sociétés ;
 * - sans aucune habilitation, la personne garde les têtes de groupe (Investally) : c'est la mise en place de G-10 (« chaque
 *   détenteur d'un rôle Finance est habilité sur Investally »), et une société rattachée reste fermée par défaut ;
 * - qui gère les sociétés du groupe (`finance.companies.manage` : administrateur des comptes, compte de secours) les voit toutes,
 *   pour créer une société, tenir sa fiche et y créer un compte à la demande du RAF (G-b, D127).
 */
export function perimetreDe(habilitations: readonly HabilitationActive[], tetesDeGroupe: readonly string[], gereLeGroupe = false): Perimetre {
  if (gereLeGroupe || habilitations.some((h) => h.portee === 'GROUPE')) return { groupe: true };
  const societes = habilitations.filter((h) => h.portee === 'SOCIETE' && h.dossierId !== null).map((h) => h.dossierId as string);
  return { groupe: false, societes: new Set(societes.length > 0 ? societes : tetesDeGroupe) };
}

/** Vrai si la société est dans le périmètre. */
export const couvre = (perimetre: Perimetre, dossierId: string): boolean => perimetre.groupe || perimetre.societes.has(dossierId);

/** Garde les éléments rattachés à une société du périmètre. */
export const dansLePerimetre = <T>(perimetre: Perimetre, elements: readonly T[], societe: (element: T) => string): T[] =>
  elements.filter((element) => couvre(perimetre, societe(element)));
