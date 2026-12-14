import { createHash } from 'node:crypto';
import { Plateforme } from '@investally/acces';
import { loadComptesConfig, parseJetonsDeService, parsePlateformesParOrigine, parseSondesDeService } from './plateformes-config';

const empreinte = (jeton: string) => createHash('sha256').update(jeton).digest('hex');

describe('PLATFORM_ORIGINS (D82)', () => {
  it('lit plusieurs origines par plateforme, en majuscules ou non', () => {
    const map = parsePlateformesParOrigine('rh=https://rh.test, https://rh2.test ; ADMINISTRATION=https://admin.test', true);
    expect([...map]).toEqual([
      ['https://rh.test', Plateforme.Rh],
      ['https://rh2.test', Plateforme.Rh],
      ['https://admin.test', Plateforme.Administration],
    ]);
  });

  it('a des origines de développement par défaut, mais aucune en production', () => {
    expect(parsePlateformesParOrigine(undefined, false).get('http://127.0.0.1:3002')).toBe(Plateforme.Rh);
    expect(() => parsePlateformesParOrigine(undefined, true)).toThrow(/obligatoire en production/);
    expect(() => parsePlateformesParOrigine('  ', true)).toThrow(/obligatoire/);
  });

  it('refuse une plateforme inconnue, une origine avec chemin, du http en production, une origine qui désigne deux plateformes, une liste vide', () => {
    expect(() => parsePlateformesParOrigine('COMPTA=https://c.test', false)).toThrow(/plateforme inconnue/);
    expect(() => parsePlateformesParOrigine('RH=https://rh.test/app', false)).toThrow(/origine invalide/);
    expect(() => parsePlateformesParOrigine('RH=http://rh.test', true)).toThrow(/non https/);
    expect(parsePlateformesParOrigine('RH=http://rh.test', false).get('http://rh.test')).toBe(Plateforme.Rh);
    expect(() => parsePlateformesParOrigine('RH=https://x.test;CRM=https://x.test', false)).toThrow(/deux plateformes/);
    expect(() => parsePlateformesParOrigine('RH=', false)).toThrow(/aucune origine/);
  });
});

describe('SERVICE_TOKENS (jetons de service)', () => {
  it("associe l'empreinte SHA-256 de chaque jeton à son appelant ; vide = interface interne fermée", () => {
    const map = parseJetonsDeService(`RH=${empreinte('a'.repeat(40))}; FINANCE=${empreinte('b'.repeat(40))}`);
    expect(map.get(empreinte('a'.repeat(40)))).toBe('RH');
    expect(map.get(empreinte('b'.repeat(40)))).toBe('FINANCE');
    expect(parseJetonsDeService(undefined).size).toBe(0);
    expect(parseJetonsDeService('').size).toBe(0);
  });

  it("refuse un jeton en clair, une empreinte mal formée et un nom d'appelant invalide", () => {
    expect(() => parseJetonsDeService('RH=un-jeton-en-clair-de-quarante-caracteres-xx')).toThrow(/SHA-256/);
    expect(() => parseJetonsDeService(`RH=${empreinte('x').toUpperCase()}`)).toThrow(/SHA-256/);
    expect(() => parseJetonsDeService(`RH=${empreinte('x').slice(1)}`)).toThrow(/SHA-256/);
    expect(() => parseJetonsDeService(`rh=${empreinte('x')}`)).toThrow(/appelant invalide/);
  });

  it('refuse deux appelants qui partagent le même jeton', () => {
    expect(() => parseJetonsDeService(`RH=${empreinte('x')};CRM=${empreinte('x')}`)).toThrow(/même jeton/);
  });

  it('loadComptesConfig assemble les deux réglages', () => {
    const config = loadComptesConfig({ NODE_ENV: 'production', PLATFORM_ORIGINS: 'RH=https://rh.test', SERVICE_TOKENS: `RH=${empreinte('x')}` });
    expect(config.plateformesParOrigine.get('https://rh.test')).toBe(Plateforme.Rh);
    expect(config.jetonsDeService.get(empreinte('x'))).toBe('RH');
  });
});

describe('SERVICE_HEALTH_URLS (sondes de la supervision, D93)', () => {
  it('associe chaque service à sa sonde ; vide = seul le service des comptes est vérifié', () => {
    const map = parseSondesDeService('RH=http://127.0.0.1:3011/health/ready; FINANCE=https://finance.interne/health/ready');
    expect([...map]).toEqual([
      ['RH', 'http://127.0.0.1:3011/health/ready'],
      ['FINANCE', 'https://finance.interne/health/ready'],
    ]);
    expect(parseSondesDeService(undefined).size).toBe(0);
    expect(loadComptesConfig({}).sondesDeService.size).toBe(0);
  });

  it('refuse un nom invalide, le service des comptes, une adresse sans http(s) et un doublon', () => {
    expect(() => parseSondesDeService('rh=http://a/health')).toThrow(/nom de service invalide/);
    expect(() => parseSondesDeService('COMPTES=http://a/health')).toThrow(/toujours vérifié/);
    expect(() => parseSondesDeService('RH=ftp://a/health')).toThrow(/adresse invalide/);
    expect(() => parseSondesDeService('RH=http://a/health;RH=http://b/health')).toThrow(/deux fois/);
  });
});
