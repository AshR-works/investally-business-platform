import { Global, Module } from '@nestjs/common';
import { APP_CONFIG, CLOCK, ID_GENERATOR, UNIT_OF_WORK } from '@investally/noyau';
import { RH_CONFIG, loadAppConfig, loadRhConfig } from './app-config.loader';
import { ComptesInternesClient } from './comptes-internes.client';
import { HealthController } from './health.controller';
import { PrismaService } from './prisma.service';
import { SystemClock } from './system-clock';
import { UuidV7Generator } from './uuid-v7-generator';

/** Services techniques transverses (horloge, identifiants, base, unité de travail, configuration, client du service des comptes). */
@Global()
@Module({
  controllers: [HealthController],
  providers: [
    PrismaService,
    ComptesInternesClient,
    { provide: APP_CONFIG, useFactory: () => loadAppConfig() },
    { provide: RH_CONFIG, useFactory: () => loadRhConfig() },
    { provide: UNIT_OF_WORK, useExisting: PrismaService },
    { provide: CLOCK, useClass: SystemClock },
    { provide: ID_GENERATOR, useClass: UuidV7Generator },
  ],
  exports: [PrismaService, ComptesInternesClient, APP_CONFIG, RH_CONFIG, UNIT_OF_WORK, CLOCK, ID_GENERATOR],
})
/** Module technique commun de l'API RH. */
export class PlatformModule {}
