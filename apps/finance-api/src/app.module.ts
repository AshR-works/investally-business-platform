import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './modules/audit/audit.module';
import { AccueilModule } from './modules/accueil';
import { EspaceModule } from './modules/espace';
import { IdentiteModule } from './modules/identite';
import { IntegriteModule } from './modules/integrite';
import { PlanComptableModule } from './modules/plan-comptable';
import { TaxesModule } from './modules/taxes';
import { ModelesModule } from './modules/modeles';
import { EcrituresModule } from './modules/ecritures';
import { EditionsModule } from './modules/editions';
import { ExercicesModule } from './modules/exercices';
import { SocietesModule } from './modules/societes';
import { AppThrottlerGuard } from './platform/app-throttler.guard';
import { OriginGuard } from './platform/origin.guard';
import { PlatformModule } from './platform/platform.module';

@Module({
  imports: [
    // 100 requêtes par minute et par IP.
    ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60_000, limit: 100 }] }),
    PlatformModule,
    AuditModule,
    IdentiteModule,
    EspaceModule,
    AccueilModule,
    IntegriteModule,
    PlanComptableModule,
    TaxesModule,
    ModelesModule,
    ExercicesModule,
    EcrituresModule,
    EditionsModule,
    SocietesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
  ],
})
/**
 * Module racine de l'API Finance (ADR-0024, D100) : plateforme technique, journal d'audit, vérification des jetons et entrée
 * de la plateforme. Les modules comptables (paramétrage, comptabilité, tiers…) arrivent à partir de R1a-2.
 */
export class AppModule {}
