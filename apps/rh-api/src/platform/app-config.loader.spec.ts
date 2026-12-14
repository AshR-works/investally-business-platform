import { loadAppConfig, loadRhConfig } from './app-config.loader';

const PROD = { NODE_ENV: 'production', JWT_PUBLIC_KEY_PEM: 'PEM', ALLOWED_ORIGINS: 'https://rh.example.test' };

describe('Configuration de l’API RH (plan du lot §5.3 : aucune clé privée)', () => {
  it('refuse de démarrer si on lui donne la clé privée des jetons, quel que soit l’environnement', () => {
    expect(() => loadAppConfig({ JWT_PRIVATE_KEY_PEM: 'secret' })).toThrow(/JWT_PRIVATE_KEY_PEM est interdite/);
    expect(() => loadAppConfig({ ...PROD, JWT_PRIVATE_KEY_PEM: 'secret' })).toThrow(/interdite/);
  });

  it('production : clé publique et origine https obligatoires ; ni clé du second facteur ni e-mail exigés', () => {
    expect(() => loadAppConfig({ ...PROD, JWT_PUBLIC_KEY_PEM: '' })).toThrow(/JWT_PUBLIC_KEY_PEM/);
    expect(() => loadAppConfig({ ...PROD, ALLOWED_ORIGINS: '' })).toThrow(/ALLOWED_ORIGINS/);
    expect(() => loadAppConfig({ ...PROD, ALLOWED_ORIGINS: 'http://rh.example.test' })).toThrow(/https/);
    expect(() => loadAppConfig({ ...PROD, ALLOWED_ORIGINS: 'https://rh.example.test/chemin' })).toThrow(/invalide/);
    const config = loadAppConfig(PROD);
    expect(config.jwt).toEqual({ privateKeyPem: null, publicKeyPem: 'PEM', issuer: 'investally-comptes', audience: 'investally:rh' });
    expect(config.allowedOrigins).toEqual(['https://rh.example.test']);
    expect(config.mfa.encryptionKeyBase64).toBeNull();
  });

  it('développement : origines de l’application RH par défaut, retours à la ligne des PEM rétablis', () => {
    const config = loadAppConfig({ JWT_PUBLIC_KEY_PEM: 'a\\nb' });
    expect(config.allowedOrigins).toEqual(['http://127.0.0.1:3002', 'http://localhost:3002']);
    expect(config.jwt.publicKeyPem).toBe('a\nb');
    expect(config.cookieSecure).toBe(false);
  });

  it('accès au service des comptes : adresse et jeton de service obligatoires en production, cache de 60 s', () => {
    const jeton = 'x'.repeat(64);
    expect(() => loadRhConfig({ NODE_ENV: 'production', COMPTES_SERVICE_TOKEN: jeton })).toThrow(/COMPTES_INTERNE_URL/);
    expect(() => loadRhConfig({ NODE_ENV: 'production', COMPTES_INTERNE_URL: 'http://comptes:3001' })).toThrow(/COMPTES_SERVICE_TOKEN/);
    expect(() => loadRhConfig({ COMPTES_INTERNE_URL: 'http://comptes:3001/interne' })).toThrow(/invalide/);
    expect(() => loadRhConfig({ COMPTES_SERVICE_TOKEN: 'court' })).toThrow(/32 à 512/);
    expect(loadRhConfig({ NODE_ENV: 'production', COMPTES_INTERNE_URL: 'http://comptes:3001/', COMPTES_SERVICE_TOKEN: jeton })).toEqual({
      comptesUrl: 'http://comptes:3001',
      jetonDeService: jeton,
      cacheSessionMs: 60_000,
      delaiComptesMs: 2_000,
    });
    expect(loadRhConfig({})).toMatchObject({ comptesUrl: 'http://127.0.0.1:3001', jetonDeService: null });
  });
});
