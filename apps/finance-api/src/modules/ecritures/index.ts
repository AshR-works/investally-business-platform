// API publique du module Journaux et écritures de l'API Finance.
export { EcrituresModule } from './ecritures.module';
export { EcrituresService } from './application/ecritures.service';
export type { JournalVue, LigneVue, PieceDetail, PieceResume } from './application/ports';
export { numeroAffiche } from './domain/piece';
