import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './modules/audit/audit.module';
import { IamModule } from './modules/iam/iam.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AppThrottlerGuard } from './platform/app-throttler.guard';
import { OriginGuard } from './platform/origin.guard';
import { PlatformModule } from './platform/platform.module';

@Module({
  imports: [
    // 100 requêtes par minute et par IP ; la connexion a sa propre limite plus stricte (voir AuthController).
    ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60_000, limit: 100 }] }),
    PlatformModule,
    AuditModule,
    IamModule,
    NotificationsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
  ],
})
/**
 * Module racine du service des comptes (ADR-0022) : plateforme technique, journal d'audit, identité et accès, e-mails.
 */
export class AppModule {}
