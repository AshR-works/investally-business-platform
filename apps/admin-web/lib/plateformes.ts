/**
 * Plateformes de l'entreprise, vues par l'application Administration (D82) : un même compte, une session par plateforme. Les codes sont
 * ceux du service des comptes (`Plateforme` de `packages/acces`) ; un test vérifie qu'ils restent identiques.
 */
export const PLATEFORMES = [
  { code: 'RH', label: 'Ressources humaines' },
  { code: 'FINANCE', label: 'Finance' },
  { code: 'CRM', label: 'CRM et Investudy' },
  { code: 'ASSETS', label: 'Assets' },
  { code: 'ADMINISTRATION', label: 'Administration' },
] as const;

/** Choix proposés à la coupure des sessions d'un compte (IW-4) : toutes les plateformes d'un coup (valeur vide), ou une seule. */
export const REVOCATION_CHOICES: readonly { value: string; label: string }[] = [
  { value: '', label: 'Toutes les plateformes' },
  ...PLATEFORMES.map((p) => ({ value: p.code, label: p.label })),
];

/** Corps de `POST /admin/users/:id/sessions/revoke` : vide pour toutes les plateformes, sinon `{ plateforme }`. Un code inconnu est refusé ici. */
export function revocationBody(scope: string): { plateforme?: string } {
  if (scope === '') return {};
  if (!PLATEFORMES.some((p) => p.code === scope)) throw new Error(`Plateforme inconnue : ${scope}`);
  return { plateforme: scope };
}

/** Message affiché après la coupure. */
export function revocationDone(scope: string): string {
  const plateforme = PLATEFORMES.find((p) => p.code === scope);
  return plateforme ? `Sessions coupées sur la plateforme ${plateforme.label}` : 'Sessions coupées sur toutes les plateformes';
}
