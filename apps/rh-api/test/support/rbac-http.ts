import { RoleCode } from '@investally/acces';
import { TestApp, startTestApp } from './test-app';

export interface ApiResponse {
  status: number;
  headers: Headers;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  /** Corps brut de la réponse (fichiers téléchargés). */
  bytes: Buffer;
}

/** Client HTTP minimal. `ip` simule le client réel derrière le proxy (TRUST_PROXY=loopback) : une limite par IP par scénario. */
export class Api {
  constructor(private readonly baseUrl: string) {}

  async call(
    method: string,
    path: string,
    options: { token?: string; body?: unknown; raw?: { type: string; data: Buffer }; ip?: string; headers?: Record<string, string>; cookie?: string } = {},
  ): Promise<ApiResponse> {
    const headers: Record<string, string> = { 'user-agent': 'recette-rbac', ...options.headers };
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.raw) headers['content-type'] = options.raw.type;
    if (options.token) headers.authorization = `Bearer ${options.token}`;
    if (options.cookie) headers.cookie = options.cookie;
    if (options.ip) headers['x-forwarded-for'] = options.ip;
    const payload = options.raw ? new Uint8Array(options.raw.data) : options.body === undefined ? undefined : JSON.stringify(options.body);
    const res = await fetch(`${this.baseUrl}${path}`, { method, headers, body: payload });
    const bytes = Buffer.from(await res.arrayBuffer());
    const text = bytes.toString('utf8');
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return { status: res.status, headers: res.headers, body, bytes };
  }
}

export async function startRbacApp(): Promise<{ t: TestApp; api: Api }> {
  const t = await startTestApp();
  return { t, api: new Api(t.baseUrl) };
}

/** Crée un compte (dans le faux service des comptes) portant ces rôles. La hiérarchie des comptes n'existe plus pour la RH (LC-3). */
export async function createUserWithRoles(t: TestApp, roles: RoleCode[], options: { email?: string; name?: string } = {}) {
  const compte = t.comptes.creerCompte(roles, { nom: options.name, email: options.email });
  return { id: compte.id, email: compte.email };
}

/** Session RH active et jeton `pwd+otp` portant les droits RH des rôles du compte, comme les émet le service des comptes. */
export async function mfaSession(t: TestApp, _api: Api, email: string, _ip = '127.0.0.1') {
  const compte = [...t.comptes.comptes.values()].find((c) => c.email === email);
  if (!compte) throw new Error(`compte inconnu : ${email}`);
  const session = t.comptes.ouvrirSession(compte.id);
  const token = await t.signer({ sub: compte.id, sid: session.id, droits: t.droitsRh(compte.roles) });
  const passwordOnlyToken = await t.signer({ sub: compte.id, sid: session.id, amr: ['pwd'], droits: t.droitsRh(compte.roles) });
  return { token, userId: compte.id, sessionId: session.id, passwordOnlyToken };
}
