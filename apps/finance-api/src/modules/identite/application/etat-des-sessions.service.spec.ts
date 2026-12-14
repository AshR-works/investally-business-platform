import { EtatDesSessionsService } from './etat-des-sessions.service';
import type { EtatDeSession, SourceEtatDeSession } from './ports';

class SourceFactice implements SourceEtatDeSession {
  reponse: EtatDeSession = { active: true, utilisateur: 'u1', plateforme: 'FINANCE' };
  appels = 0;
  async lire(): Promise<EtatDeSession> {
    this.appels += 1;
    return this.reponse;
  }
}

const build = () => {
  const source = new SourceFactice();
  const clock = {
    t: 1_000_000,
    now() {
      return new Date(this.t);
    },
  };
  const service = new EtatDesSessionsService(source, { comptesUrl: 'http://x', jetonDeService: 'j', cacheSessionMs: 60_000, delaiComptesMs: 1000 }, clock);
  return { source, clock, service };
};

describe('État des sessions (LC-1 = C)', () => {
  it('session active, du bon compte, sur la Finance : acceptée ; réponse mémorisée 60 s (un seul appel)', async () => {
    const { source, clock, service } = build();
    expect(await service.accepte('s1', 'u1')).toBe(true);
    clock.t += 59_000;
    expect(await service.accepte('s1', 'u1')).toBe(true);
    expect(source.appels).toBe(1);
    clock.t += 2_000;
    await service.accepte('s1', 'u1');
    expect(source.appels).toBe(2);
  });

  it('révocation : vue au plus 60 s après, sans attendre l’échéance du jeton', async () => {
    const { source, clock, service } = build();
    expect(await service.accepte('s1', 'u1')).toBe(true);
    source.reponse = { active: false };
    clock.t += 30_000;
    expect(await service.accepte('s1', 'u1')).toBe(true);
    clock.t += 31_000;
    expect(await service.accepte('s1', 'u1')).toBe(false);
  });

  it('session d’un autre compte, ou d’une autre plateforme : refusée', async () => {
    const { source, service } = build();
    expect(await service.accepte('s1', 'u2')).toBe(false);
    source.reponse = { active: true, utilisateur: 'u1', plateforme: 'CRM' };
    expect(await service.accepte('s2', 'u1')).toBe(false);
    // Une session RH ne sert pas dans la Finance, même pour le même compte (une session par plateforme, D82).
    source.reponse = { active: true, utilisateur: 'u1', plateforme: 'RH' };
    expect(await service.accepte('s3', 'u1')).toBe(false);
  });

  it('service des comptes indisponible : session jamais vue acceptée (le jeton fait foi) ; dernier état connu conservé, même périmé', async () => {
    const { source, clock, service } = build();
    source.reponse = { active: false };
    expect(await service.accepte('revoquee', 'u1')).toBe(false);
    source.reponse = { active: true, utilisateur: 'u1', plateforme: 'FINANCE' };
    expect(await service.accepte('vue', 'u1')).toBe(true);
    source.reponse = 'indisponible';
    clock.t += 10 * 60_000;
    expect(await service.accepte('jamais-vue', 'u1')).toBe(true);
    expect(await service.accepte('revoquee', 'u1')).toBe(false);
    expect(await service.accepte('vue', 'u1')).toBe(true);
    expect(await service.accepte('vue', 'u2')).toBe(false);
  });
});
