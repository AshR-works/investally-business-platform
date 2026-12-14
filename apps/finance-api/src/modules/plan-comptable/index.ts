// API publique du module Plan de comptes de l'API Finance.
export { PlanComptableModule } from './plan-comptable.module';
export { PlanComptableService } from './application/plan-comptable.service';
export type { BilanImport, ImportPlan } from './application/plan-comptable.service';
export type { CompteVue, DossierResume } from './application/ports';
