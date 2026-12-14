import { loadAppConfig, loadFinanceConfig } from './app-config.loader';

const PROD = { NODE_ENV: 'production', JWT_PUBLIC_KEY_PEM: 'PEM', ALLOWED_ORIGINS: 'https://finance.example.test' };

describe('Configuration de l’API Finance (comme la RH : aucune clé privée)', () => {
  it('refuse de démarrer si on lui donne la clé privée des jetons, quel que soit l’environnement', () => {
    expect(() => loadAppConfig({ JWT_PRIVATE_KEY_PEM: 'secret' })).toThrow(/JWT_PRIVATE_KEY_PEM est interdite/);
    expect(() => loadAppConfig({ ...PROD, JWT_PRIVATE_KEY_PEM: 'secret' })).toThrow(/interdite/);
  });

  it('production : clé publique et origine https obligatoires ; ni clé du second facteur ni e-mail exigés', () => {
    expect(() => loadAppConfig({ ...PROD, JWT_PUBLIC_KEY_PEM: '' })).toThrow(/JWT_PUBLIC_KEY_PEM/);
    expect(() => loadAppConfig({ ...PROD, ALLOWED_ORIGINS: '' })).toThrow(/ALLOWED_ORIGINS/);
    expect(() => loadAppConfig({ ...PROD, ALLOWED_ORIGINS: 'http://finance.example.test' })).toThrow(/https/);
    expect(() => loadAppConfig({ ...PROD, ALLOWED_ORIGINS: 'https://finance.example.test/chemin' })).toThrow(/invalide/);
    const config = loadAppConfig(PROD);
    expect(config.jwt).toEqual({ privateKeyPem: null, publicKeyPem: 'PEM', issuer: 'investally-comptes', audience: 'investally:finance' });
    expect(config.allowedOrigins).toEqual(['https://finance.example.test']);
    expect(config.mfa.encryptionKeyBase64).toBeNull();
  });

  it('développement : origines de l’application Finance par défaut, retours à la ligne des PEM rétablis', () => {
    const config = loadAppConfig({ JWT_PUBLIC_KEY_PEM: 'a\\nb' });
    expect(config.allowedOrigins).toEqual(['http://127.0.0.1:3004', 'http://localhost:3004']);
    expect(config.jwt.publicKeyPem).toBe('a\nb');
    expect(config.cookieSecure).toBe(false);
  });

  it('accès au service des comptes : adresse et jeton de service obligatoires en production, cache de 60 s', () => {
    const jeton = 'x'.repeat(64);
    expect(() => loadFinanceConfig({ NODE_ENV: 'production', COMPTES_SERVICE_TOKEN: jeton })).toThrow(/COMPTES_INTERNE_URL/);
    expect(() => loadFinanceConfig({ NODE_ENV: 'production', COMPTES_INTERNE_URL: 'http://comptes:3001' })).toThrow(/COMPTES_SERVICE_TOKEN/);
    expect(() => loadFinanceConfig({ COMPTES_INTERNE_URL: 'http://comptes:3001/interne' })).toThrow(/invalide/);
    expect(() => loadFinanceConfig({ COMPTES_SERVICE_TOKEN: 'court' })).toThrow(/32 à 512/);
    expect(loadFinanceConfig({ NODE_ENV: 'production', COMPTES_INTERNE_URL: 'http://comptes:3001/', COMPTES_SERVICE_TOKEN: jeton })).toEqual({
      comptesUrl: 'http://comptes:3001',
      jetonDeService: jeton,
      cacheSessionMs: 60_000,
      delaiComptesMs: 2_000,
    });
    expect(loadFinanceConfig({})).toMatchObject({ comptesUrl: 'http://127.0.0.1:3001', jetonDeService: null });
  });
});
