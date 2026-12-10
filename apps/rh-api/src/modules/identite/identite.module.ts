import { Module } from '@nestjs/common';
import { APP_CONFIG, AppConfig } from '@investally/noyau';
import { AuditModule } from '../audit/audit.module';
import { AuthentifierRequeteUseCase } from './application/authentifier-requete.use-case';
import { EtatDesSessionsService } from './application/etat-des-sessions.service';
import { SOURCE_ETAT_DE_SESSION, VERIFICATEUR_DE_JETON } from './application/ports';
import { Es256Verificateur } from './infrastructure/es256-verificateur';
import { HttpEtatDeSession } from './infrastructure/http-etat-de-session';
import { AccessTokenGuard, RequireMfaGuard } from './presentation/protected.decorator';

/**
 * Identité dans l'API RH : vérifie les jetons émis par le service des comptes et l'état de leurs sessions. Ne connaît ni
 * mot de passe, ni second facteur, ni clé privée. Les modules métier fournissent l'équipe (`EQUIPE_DE_L_ORGANIGRAMME`) et
 * déclarent `AutorisationService` et `PermissionGuard` dans leur propre contexte.
 */
@Module({
  imports: [AuditModule],
  providers: [
    { provide: VERIFICATEUR_DE_JETON, inject: [APP_CONFIG], useFactory: (config: AppConfig) => Es256Verificateur.create(config) },
    { provide: SOURCE_ETAT_DE_SESSION, useClass: HttpEtatDeSession },
    EtatDesSessionsService,
    AuthentifierRequeteUseCase,
    AccessTokenGuard,
    RequireMfaGuard,
  ],
  exports: [AuthentifierRequeteUseCase, AccessTokenGuard, RequireMfaGuard],
})
export class IdentiteModule {}
