// API publique du module Codes de taxe de l'API Finance.
export { TaxesModule } from './taxes.module';
export { TaxesService } from './application/taxes.service';
export type { BilanImportTaxes, ImportTaxes, ToleranceTaxe } from './application/taxes.service';
export type { CodeTaxeVue, CompteResume, VersionVue } from './application/ports';
// Écriture d'un taux et montant d'une taxe au franc, pour les lignes d'écriture (R1e-2a).
export { ecrireTaux, montantTaxe } from './domain/taux';
