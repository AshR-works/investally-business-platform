// API publique du module Sociétés du groupe de l'API Finance (D124, ADR-0025).
export { SocietesModule } from './societes.module';
export { HabilitationsService } from './application/habilitations.service';
export type { HabilitationVue } from './application/ports';
export { erreursDemande } from './domain/habilitation';
export type { DemandeHabilitation } from './domain/habilitation';
