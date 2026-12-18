import type { BilanImportTaxes } from '../modules/taxes';

/** Lignes du bilan d'import des codes de taxe (R1e-1), sans libellé, taux ni contenu du fichier. */
export function lignesDuBilanTaxes(bilan: BilanImportTaxes): string[] {
  if (bilan.erreurs.length)
    return [
      'Import refusé, rien n’a changé :',
      ...bilan.erreurs.slice(0, 50).map((e) => `  ${e}`),
      ...(bilan.erreurs.length > 50 ? [`  … et ${bilan.erreurs.length - 50} autres`] : []),
    ];
  const absents = bilan.absents.length ? `, ${bilan.absents.length} absent(s) du fichier laissé(s) tel(s) quel(s)` : '';
  return [
    `Codes de taxe importés : ${bilan.codesCrees} créé(s), ${bilan.codesModifies} modifié(s), ${bilan.inchanges} inchangé(s)${absents} ; ` +
      `versions datées : ${bilan.versionsCreees} ajoutée(s), ${bilan.versionsModifiees} corrigée(s).`,
  ];
}
