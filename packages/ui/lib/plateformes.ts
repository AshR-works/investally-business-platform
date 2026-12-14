/**
 * Plateformes de l'entreprise (D82) : un même compte, une session par plateforme. Les codes sont ceux du service des comptes
 * (`Plateforme` de `packages/acces`) ; un test de l'application Administration vérifie qu'ils restent identiques.
 */
export const PLATEFORMES = [
  { code: 'RH', label: 'Ressources humaines' },
  { code: 'FINANCE', label: 'Finance' },
  { code: 'CRM', label: 'CRM et Investudy' },
  { code: 'ASSETS', label: 'Assets' },
  { code: 'ADMINISTRATION', label: 'Administration' },
] as const;

/** Libellé d'une plateforme (le code brut si elle est inconnue). */
export const plateformeLabel = (code: string): string => PLATEFORMES.find((p) => p.code === code)?.label ?? code;
