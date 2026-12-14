import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import { COMPTES_CONFIG, ComptesConfig } from '../application/comptes-config';
import { ServiceProbe, ServiceStatus } from '../application/admin/supervision.queries';

/** Une sonde qui ne répond pas en 2 secondes est réputée en panne : l'écran ne reste jamais suspendu. */
const PROBE_TIMEOUT_MS = 2000;

/**
 * Sonde des services (D93, CPT4-4) : la base du service des comptes, puis chaque service déclaré dans
 * `SERVICE_HEALTH_URLS` (sa route `health/ready`). Seul le code HTTP compte : le corps n'est ni lu ni renvoyé.
 */
@Injectable()
export class HttpServiceProbe implements ServiceProbe {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(COMPTES_CONFIG) private readonly config: ComptesConfig,
  ) {}

  async check(): Promise<ServiceStatus[]> {
    const comptes = await this.timed('COMPTES', () => this.prisma.ping());
    const autres = await Promise.all(
      [...this.config.sondesDeService].map(([service, url]) =>
        this.timed(service, async () => {
          const response = await fetch(url, { signal: AbortSignal.timeout(PROBE_TIMEOUT_MS), redirect: 'error' });
          await response.body?.cancel();
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
        }),
      ),
    );
    return [comptes, ...autres];
  }

  private async timed(service: string, probe: () => Promise<unknown>): Promise<ServiceStatus> {
    const start = Date.now();
    try {
      await probe();
      return { service, status: 'UP', latencyMs: Date.now() - start };
    } catch {
      return { service, status: 'DOWN', latencyMs: null };
    }
  }
}
