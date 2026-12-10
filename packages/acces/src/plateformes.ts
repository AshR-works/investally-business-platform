import { PERMISSIONS } from './permission-catalog';
import { ResolvedGrant, Scope } from './roles';

/**
 * Plateformes de l'entreprise (D82, ADR-0021) : un même compte, une session par plateforme. Le jeton d'accès émis par le
 * service des comptes porte les droits de LA plateforme visée (D88, LC-2) et son audience l'identifie.
 */
export enum Plateforme {
  Rh = 'RH',
  Finance = 'FINANCE',
  Crm = 'CRM',
  Assets = 'ASSETS',
  Administration = 'ADMINISTRATION',
}

export const PLATEFORMES: readonly Plateforme[] = Object.values(Plateforme);

/**
 * Plateforme de chaque domaine de permission. `null` = transverse : utilisable depuis toute plateforme (gérer ses propres
 * sessions). Un domaine absent de cette table n'appartient à aucune plateforme : ses droits ne voyagent dans aucun jeton.
 */
const PLATEFORME_DU_DOMAINE: Readonly<Record<string, Plateforme>> = {
  hr: Plateforme.Rh,
  bd: Plateforme.Crm,
  training: Plateforme.Crm,
  docs: Plateforme.Crm,
  reporting: Plateforme.Crm,
  iam: Plateforme.Administration,
  audit: Plateforme.Administration,
  // Domaines à venir (D80, Assets) : aucune permission encore ; le rattachement est posé pour que leurs droits suivent la règle.
  finance: Plateforme.Finance,
  assets: Plateforme.Assets,
};

/** Ressources transverses : chacun gère ses propres sessions depuis la plateforme où il se trouve (IW-4). */
const RESSOURCES_TRANSVERSES: ReadonlySet<string> = new Set(['iam.session']);

/** Plateforme d'une permission (`hr.leave.read` → RH) ; `null` si elle est transverse ; `undefined` si son domaine n'a pas de plateforme. */
export function plateformeDe(permission: string): Plateforme | null | undefined {
  const [domaine, ressource] = permission.split('.');
  if (RESSOURCES_TRANSVERSES.has(`${domaine}.${ressource}`)) return null;
  return PLATEFORME_DU_DOMAINE[domaine ?? ''];
}

/** Droits transmis dans le jeton : permission → portée la plus large. */
export type DroitsDePlateforme = Readonly<Record<string, Scope>>;

const RANG: Record<Scope, number> = { [Scope.Own]: 1, [Scope.Team]: 2, [Scope.All]: 3 };

/** Droits d'un compte utilisables sur une plateforme : ceux de la plateforme et les droits transverses. */
export function droitsPourPlateforme(grants: readonly ResolvedGrant[], plateforme: Plateforme): DroitsDePlateforme {
  const droits: Record<string, Scope> = {};
  for (const { permission, scope } of grants) {
    const cible = plateformeDe(permission);
    if (cible !== plateforme && cible !== null) continue;
    const actuel = droits[permission];
    if (!actuel || RANG[scope] > RANG[actuel]) droits[permission] = scope;
  }
  return droits;
}

/**
 * Un compte entre sur une plateforme s'il y détient au moins un droit PROPRE à cette plateforme (les droits transverses
 * ne suffisent pas : sinon tout compte entrerait partout). Un compte sans droit `hr.*` n'entre pas dans la RH (LC-2).
 */
export function peutEntrer(grants: readonly ResolvedGrant[], plateforme: Plateforme): boolean {
  return grants.some((grant) => plateformeDe(grant.permission) === plateforme);
}

/** Audience du jeton d'accès d'une plateforme (`investally:rh`) : un jeton RH est refusé par toute autre plateforme. */
export const audienceDe = (plateforme: Plateforme): string => `investally:${plateforme.toLowerCase()}`;

/** Plateforme d'une audience, ou `null` si l'audience est inconnue. */
export function plateformeDeAudience(audience: string): Plateforme | null {
  return PLATEFORMES.find((plateforme) => audienceDe(plateforme) === audience) ?? null;
}

/** Émetteur des jetons d'accès : le service des comptes (ADR-0022). */
export const EMETTEUR_DES_JETONS = 'investally-comptes';

/** Permissions du catalogue sans plateforme (garde-fou des tests : un nouveau domaine doit être rattaché). */
export function permissionsSansPlateforme(): string[] {
  return PERMISSIONS.map((p) => p.code).filter((code) => plateformeDe(code) === undefined);
}
