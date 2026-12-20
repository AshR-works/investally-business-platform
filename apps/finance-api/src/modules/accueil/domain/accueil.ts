/**
 * Accueil de la plateforme Finance (G-c, D125, D124) : une carte par société du périmètre, avec des chiffres réels, chacun montré
 * seulement à qui a le droit correspondant. Règle pure, sans base ni framework.
 */
export type EtatIntegrite = 'CONFORME' | 'DEFAUT' | 'SANS_CONTROLE' | 'EN_ATTENTE';

/** Société telle que lue en base. `societeMereId` nul : tête de groupe (Investally). */
export interface SocieteLue {
  id: string;
  raisonSociale: string;
  societeMereId: string | null;
}

/** Exercice ouvert d'une société, dates au format AAAA-MM-JJ. */
export interface ExerciceOuvert {
  dossierId: string;
  id: string;
  debut: string;
  fin: string;
}

/** Brouillons d'une société : ceux que la personne a créés ou modifiés, et ceux des autres (qu'elle peut valider). */
export interface CompteursBrouillons {
  dossierId: string;
  mesBrouillons: number;
  brouillonsDesAutres: number;
}

export interface IntegriteSociete {
  dossierId: string;
  etat: EtatIntegrite;
  lanceLe: Date | null;
}

export interface SocieteAccueil {
  id: string;
  raisonSociale: string;
  teteDeGroupe: boolean;
  exercice: { id: string; debut: string; fin: string } | null;
  /** Brouillons créés ou modifiés par la personne ; null sans le droit de saisir. */
  mesBrouillons: number | null;
  /** Brouillons des autres, à valider ; null sans le droit de valider. */
  aValider: number | null;
  /** Dernier contrôle d'intégrité ; null sans le droit de le lire. */
  integrite: { etat: EtatIntegrite; lanceLe: Date | null } | null;
}

export interface Accueil {
  /** Portée groupe (D124, G-3) : la personne voit toutes les sociétés et l'entrée « Groupe Investally ». */
  groupe: boolean;
  societes: SocieteAccueil[];
}

export const DROIT_SAISIR = 'finance.entry.create';
export const DROIT_VALIDER = 'finance.entry.validate';
export const DROIT_INTEGRITE = 'finance.integrity.read';

/**
 * Exercice en cours d'une société : l'exercice ouvert qui contient la date du jour, sinon le plus récent des exercices ouverts.
 * `aujourdhui` au format AAAA-MM-JJ.
 */
export function exerciceEnCours(exercices: readonly ExerciceOuvert[], aujourdhui: string): ExerciceOuvert | null {
  const contient = exercices.find((e) => e.debut <= aujourdhui && aujourdhui <= e.fin);
  if (contient) return contient;
  return [...exercices].sort((a, b) => b.debut.localeCompare(a.debut))[0] ?? null;
}

/**
 * Compose l'accueil. `societes` : déjà limitées au périmètre de la personne. La tête de groupe vient en premier, puis les sociétés
 * rattachées par raison sociale.
 */
export function composerAccueil(entree: {
  groupe: boolean;
  societes: readonly SocieteLue[];
  exercices: readonly ExerciceOuvert[];
  compteurs: readonly CompteursBrouillons[];
  integrite: readonly IntegriteSociete[];
  droits: ReadonlySet<string>;
  aujourdhui: string;
}): Accueil {
  const { droits } = entree;
  const compteurs = new Map(entree.compteurs.map((c) => [c.dossierId, c]));
  const integrite = new Map(entree.integrite.map((i) => [i.dossierId, i]));
  const societes = [...entree.societes]
    .sort((a, b) => Number(a.societeMereId !== null) - Number(b.societeMereId !== null) || a.raisonSociale.localeCompare(b.raisonSociale, 'fr'))
    .map((s): SocieteAccueil => {
      const c = compteurs.get(s.id);
      const i = integrite.get(s.id);
      const exercice = exerciceEnCours(
        entree.exercices.filter((e) => e.dossierId === s.id),
        entree.aujourdhui,
      );
      return {
        id: s.id,
        raisonSociale: s.raisonSociale,
        teteDeGroupe: s.societeMereId === null,
        exercice: exercice ? { id: exercice.id, debut: exercice.debut, fin: exercice.fin } : null,
        mesBrouillons: droits.has(DROIT_SAISIR) ? (c?.mesBrouillons ?? 0) : null,
        aValider: droits.has(DROIT_VALIDER) ? (c?.brouillonsDesAutres ?? 0) : null,
        integrite: droits.has(DROIT_INTEGRITE) ? { etat: i?.etat ?? 'EN_ATTENTE', lanceLe: i?.lanceLe ?? null } : null,
      };
    });
  return { groupe: entree.groupe, societes };
}
