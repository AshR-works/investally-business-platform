import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import {
  KeyLike, SignJWT, calculateJwkThumbprint, exportJWK, generateKeyPair, importPKCS8, importSPKI, jwtVerify,
} from 'jose';
import { EMETTEUR_DES_JETONS, PLATEFORMES, Scope, audienceDe, plateformeDeAudience } from '@investally/acces';
import { AppConfig } from '@investally/noyau';
import { AccessTokenClaims, AccessTokenService } from '../application/ports';

const ALGORITHM = 'ES256';
const CLOCK_TOLERANCE_SECONDS = 5;
const PORTEES: ReadonlySet<string> = new Set(Object.values(Scope));

/**
 * Jeton d'accès JWT signé ES256 (asymétrique : chaque plateforme vérifie avec la clé PUBLIQUE, seul le service des comptes
 * détient la clé privée, ADR-0022).
 * - L'algorithme accepté à la vérification est FIXÉ à ES256 : `alg: none` et la confusion HS256/clé publique sont impossibles.
 * - L'audience désigne UNE plateforme (`investally:rh`) ; le jeton porte les droits du compte sur cette plateforme (D88, LC-2).
 */
export class Es256AccessTokenService implements AccessTokenService {
  private constructor(
    private readonly privateKey: KeyLike,
    private readonly publicKey: KeyLike,
    private readonly keyId: string,
  ) {}

  static async create(config: AppConfig): Promise<Es256AccessTokenService> {
    let privateKey: KeyLike;
    let publicKey: KeyLike;

    if (config.jwt.privateKeyPem && config.jwt.publicKeyPem) {
      privateKey = await importPKCS8(config.jwt.privateKeyPem, ALGORITHM);
      publicKey = await importSPKI(config.jwt.publicKeyPem, ALGORITHM);
    } else if (config.env === 'production') {
      throw new Error('Clés de signature JWT absentes en production');
    } else {
      new Logger('Es256AccessTokenService').warn(
        'Aucune clé JWT configurée : paire ÉPHÉMÈRE générée (les jetons ne survivent pas à un redémarrage). Développement et test uniquement.',
      );
      ({ privateKey, publicKey } = await generateKeyPair(ALGORITHM));
    }

    const keyId = await calculateJwkThumbprint(await exportJWK(publicKey));
    return new Es256AccessTokenService(privateKey, publicKey, keyId);
  }

  /** Signe un jeton d'accès (ES256) : identité, session, méthodes d'authentification, plateforme (audience), droits, échéance. */
  async issue(claims: AccessTokenClaims, ttlMs: number, now: Date): Promise<{ token: string; expiresAt: Date }> {
    const issuedAt = Math.floor(now.getTime() / 1000);
    const expiresAt = new Date(now.getTime() + ttlMs);
    const token = await new SignJWT({ sid: claims.sid, amr: claims.amr, droits: claims.droits })
      .setProtectedHeader({ alg: ALGORITHM, typ: 'JWT', kid: this.keyId })
      .setSubject(claims.sub)
      .setIssuer(EMETTEUR_DES_JETONS)
      .setAudience(audienceDe(claims.plateforme))
      .setJti(randomUUID())
      .setIssuedAt(issuedAt)
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .sign(this.privateKey);
    return { token, expiresAt };
  }

  /**
   * Vérifie signature, algorithme, émetteur, audience (une plateforme connue) et échéance ; renvoie les revendications,
   * ou `null` pour tout jeton invalide (jamais d'exception).
   */
  async verify(token: string, now: Date): Promise<AccessTokenClaims | null> {
    try {
      const { payload } = await jwtVerify(token, this.publicKey, {
        algorithms: [ALGORITHM],
        issuer: EMETTEUR_DES_JETONS,
        audience: PLATEFORMES.map(audienceDe),
        currentDate: now,
        clockTolerance: CLOCK_TOLERANCE_SECONDS,
        requiredClaims: ['sub', 'exp', 'iat', 'aud'],
      });
      const { sub, sid, amr, aud, droits } = payload as { sub?: unknown; sid?: unknown; amr?: unknown; aud?: unknown; droits?: unknown };
      if (typeof sub !== 'string' || typeof sid !== 'string' || typeof aud !== 'string') return null;
      if (!Array.isArray(amr) || !amr.every((method) => typeof method === 'string')) return null;
      const plateforme = plateformeDeAudience(aud);
      if (!plateforme || !droitsValides(droits)) return null;
      return { sub, sid, amr: amr as string[], plateforme, droits };
    } catch {
      // Signature, expiration, émetteur, audience, algorithme… : toujours le même refus, sans détail.
      return null;
    }
  }
}

/** Les droits sont un objet « permission → portée connue » (une seule audience : un tableau d'audiences est refusé plus haut). */
function droitsValides(droits: unknown): droits is Record<string, Scope> {
  if (typeof droits !== 'object' || droits === null || Array.isArray(droits)) return false;
  return Object.entries(droits).every(([permission, portee]) => typeof permission === 'string' && typeof portee === 'string' && PORTEES.has(portee));
}
