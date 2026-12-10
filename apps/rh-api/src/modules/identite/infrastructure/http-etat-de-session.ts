import { Injectable } from '@nestjs/common';
import { ComptesInternesClient } from '../../../platform/comptes-internes.client';
import type { EtatDeSession, SourceEtatDeSession } from '../application/ports';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** État d'une session lu par l'interface interne du service des comptes (`GET /interne/v1/sessions/:id`). */
@Injectable()
export class HttpEtatDeSession implements SourceEtatDeSession {
  constructor(private readonly comptes: ComptesInternesClient) {}

  async lire(sessionId: string): Promise<EtatDeSession> {
    if (!UUID.test(sessionId)) return { active: false };
    const reponse = await this.comptes.lire(`/interne/v1/sessions/${sessionId}`);
    if (reponse === 'indisponible' || reponse.statut !== 200) return 'indisponible';
    const corps = reponse.corps as { active?: unknown; utilisateur?: unknown; plateforme?: unknown } | null;
    if (corps?.active === true && typeof corps.utilisateur === 'string' && typeof corps.plateforme === 'string') {
      return { active: true, utilisateur: corps.utilisateur, plateforme: corps.plateforme };
    }
    if (corps?.active === false) return { active: false };
    return 'indisponible';
  }
}
