// API publique du module Contrôle d'intégrité de l'API Finance.
export { IntegriteModule } from './integrite.module';
export { ControleIntegriteService, ACTEUR_PLANIFIE } from './application/controle-integrite.service';
export type { ControleChaine, OrigineControle, ResultatControle } from './domain/controle-chaine';
export type { AlerteIntegrite, EtatIntegrite, EtatIntegriteSociete } from './domain/alerte-integrite';
