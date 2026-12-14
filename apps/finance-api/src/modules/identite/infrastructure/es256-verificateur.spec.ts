import { SignJWT, exportSPKI, generateKeyPair, KeyLike } from 'jose';
import { AppConfig } from '@investally/noyau';
import { EMETTEUR_DES_JETONS, Plateforme, Scope, audienceDe } from '@investally/acces';
import { Es256Verificateur } from './es256-verificateur';

const NOW = new Date('2026-12-10T10:00:00Z');
const config = (publicKeyPem: string | null, env: AppConfig['env'] = 'test') => ({ env, jwt: { publicKeyPem } }) as unknown as AppConfig;

describe('Vérification des jetons dans l’API Finance (clé publique seule)', () => {
  let cle: KeyLike;
  let verificateur: Es256Verificateur;
  const signer = (claims: Record<string, unknown>, options: { aud?: string | string[]; iss?: string; exp?: number; key?: KeyLike; alg?: string } = {}) =>
    new SignJWT({ sid: 's1', amr: ['pwd', 'otp'], droits: { 'finance.workspace.read': Scope.All }, ...claims })
      .setProtectedHeader({ alg: options.alg ?? 'ES256' })
      .setIssuer(options.iss ?? EMETTEUR_DES_JETONS)
      .setAudience(options.aud ?? audienceDe(Plateforme.Finance))
      .setSubject('u1')
      .setIssuedAt(Math.floor(NOW.getTime() / 1000) - 10)
      .setExpirationTime(options.exp ?? Math.floor(NOW.getTime() / 1000) + 900)
      .sign(options.key ?? cle);

  beforeAll(async () => {
    const paire = await generateKeyPair('ES256');
    cle = paire.privateKey;
    verificateur = await Es256Verificateur.create(config(await exportSPKI(paire.publicKey)));
  });

  it('jeton Finance valide : identité, méthodes et droits', async () => {
    expect(await verificateur.verifier(await signer({}), NOW)).toEqual({
      sub: 'u1',
      sid: 's1',
      amr: ['pwd', 'otp'],
      droits: { 'finance.workspace.read': Scope.All },
    });
  });

  it('refuse l’audience d’une autre plateforme, une audience multiple, un autre émetteur, une autre clé, un jeton expiré', async () => {
    for (const p of [Plateforme.Rh, Plateforme.Crm, Plateforme.Administration, Plateforme.Assets]) {
      expect(await verificateur.verifier(await signer({}, { aud: audienceDe(p) }), NOW)).toBeNull();
    }
    expect(await verificateur.verifier(await signer({}, { aud: [audienceDe(Plateforme.Finance), audienceDe(Plateforme.Crm)] }), NOW)).toBeNull();
    expect(await verificateur.verifier(await signer({}, { iss: 'autre' }), NOW)).toBeNull();
    expect(await verificateur.verifier(await signer({}, { key: (await generateKeyPair('ES256')).privateKey }), NOW)).toBeNull();
    expect(await verificateur.verifier(await signer({}, { exp: Math.floor(NOW.getTime() / 1000) - 60 }), NOW)).toBeNull();
    expect(await verificateur.verifier('pas.un.jeton', NOW)).toBeNull();
  });

  it('refuse des revendications mal formées (sid, amr, droits, portée inconnue)', async () => {
    for (const claims of [{ sid: 3 }, { amr: 'otp' }, { amr: [1] }, { droits: [] }, { droits: null }, { droits: { 'finance.workspace.read': 'GOD' } }]) {
      expect(await verificateur.verifier(await signer(claims), NOW)).toBeNull();
    }
  });

  it('ne retient que les droits de la Finance et les droits transverses', async () => {
    const res = await verificateur.verifier(
      await signer({
        droits: {
          'finance.workspace.read': Scope.All,
          'iam.session.read': Scope.Own,
          'iam.user.read': Scope.All,
          'hr.leave.read': Scope.All,
          'bd.company.read': Scope.All,
        },
      }),
      NOW,
    );
    expect(res?.droits).toEqual({ 'finance.workspace.read': Scope.All, 'iam.session.read': Scope.Own });
  });

  it('sans clé publique : refuse tout en développement, refuse de démarrer en production', async () => {
    const sansCle = await Es256Verificateur.create(config(null));
    expect(await sansCle.verifier(await signer({}), NOW)).toBeNull();
    await expect(Es256Verificateur.create(config(null, 'production'))).rejects.toThrow(/production/);
  });
});
