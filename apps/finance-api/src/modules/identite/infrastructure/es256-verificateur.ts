import { Logger } from '@nestjs/common';
import { KeyLike, importSPKI, jwtVerify } from 'jose';
import { AppConfig } from '@investally/noyau';
import { EMETTEUR_DES_JETONS, Plateforme, Scope, audienceDe, plateformeDe } from '@investally/acces';
import type { JetonFinance, VerificateurDeJeton } from '../application/ports';

const ALGORITHME = 'ES256';
const TOLERANCE_HORLOGE_SECONDES = 5;
const PORTEES: ReadonlySet<string> = new Set(Object.values(Scope));

/**
 * Vérification des jetons d'accès avec la clé PUBLIQUE du service des comptes (ADR-0022) : algorithme ES256 seul, émetteur
 * `investally-comptes`, audience UNIQUE `investally:rh`, échéance. Un jeton d'une autre plateforme est refusé. Les droits
 * hors de la Finance qu'un jeton porterait malgré tout sont ignorés (défense en profondeur).
 */
export class Es256Verificateur implements VerificateurDeJeton {
  private constructor(private readonly clePublique: KeyLike | null) {}

  static async create(config: AppConfig): Promise<Es256Verificateur> {
    if (!config.jwt.publicKeyPem) {
      if (config.env === 'production') throw new Error('Clé publique des jetons absente en production');
      new Logger('Es256Verificateur').warn('Aucune clé publique configurée (JWT_PUBLIC_KEY_PEM) : tous les jetons sont refusés.');
      return new Es256Verificateur(null);
    }
    return new Es256Verificateur(await importSPKI(config.jwt.publicKeyPem, ALGORITHME));
  }

  async verifier(jeton: string, now: Date): Promise<JetonFinance | null> {
    if (!this.clePublique) return null;
    try {
      const { payload } = await jwtVerify(jeton, this.clePublique, {
        algorithms: [ALGORITHME],
        issuer: EMETTEUR_DES_JETONS,
        audience: audienceDe(Plateforme.Finance),
        currentDate: now,
        clockTolerance: TOLERANCE_HORLOGE_SECONDES,
        requiredClaims: ['sub', 'exp', 'iat', 'aud'],
      });
      const { sub, sid, amr, aud, droits } = payload as { sub?: unknown; sid?: unknown; amr?: unknown; aud?: unknown; droits?: unknown };
      // jose accepte un tableau d'audiences qui CONTIENT la Finance : seule une audience unique, égale à la Finance, est admise.
      if (typeof sub !== 'string' || typeof sid !== 'string' || aud !== audienceDe(Plateforme.Finance)) return null;
      if (!Array.isArray(amr) || !amr.every((methode) => typeof methode === 'string')) return null;
      if (typeof droits !== 'object' || droits === null || Array.isArray(droits)) return null;
      const entrees = Object.entries(droits);
      if (!entrees.every(([, portee]) => typeof portee === 'string' && PORTEES.has(portee))) return null;
      const droitsFinance = Object.fromEntries(
        entrees.filter(([permission]) => {
          const plateforme = plateformeDe(permission);
          return plateforme === Plateforme.Finance || plateforme === null;
        }),
      ) as Record<string, Scope>;
      return { sub, sid, amr: amr as string[], droits: droitsFinance };
    } catch {
      return null;
    }
  }
}
