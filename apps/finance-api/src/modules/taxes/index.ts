// API publique du module Codes de taxe de l'API Finance.
export { TaxesModule } from './taxes.module';
export { TaxesService } from './application/taxes.service';
export type { BilanImportTaxes, ImportTaxes } from './application/taxes.service';
export type { CodeTaxeVue, CompteResume, VersionVue } from './application/ports';
