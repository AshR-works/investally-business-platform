import { createServer, IncomingMessage, Server, ServerResponse } from 'node:http';
import { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import { RoleCode } from '@investally/acces';

export interface CompteStub {
  id: string;
  nom: string;
  email: string;
  statut: string;
  roles: RoleCode[];
}
export interface SessionStub {
  id: string;
  userId: string;
  plateforme: string;
  active: boolean;
}

/**
 * Faux service des comptes : son interface interne (`/interne/v1`) telle que l'API Finance la consomme, avec un jeton de
 * service. On y crée des comptes et des sessions, on révoque, on l'arrête et on le relance (essai « service arrêté »).
 */
export class ComptesStub {
  readonly comptes = new Map<string, CompteStub>();
  readonly sessions = new Map<string, SessionStub>();
  /** Nombre d'appels reçus, par chemin sans identifiant (preuve du cache de 60 s). */
  readonly appels = new Map<string, number>();
  private server: Server | null = null;
  private port = 0;

  constructor(readonly jetonDeService: string) {}

  get url(): string {
    return `http://127.0.0.1:${this.port}`;
  }

  async demarrer(): Promise<void> {
    if (this.server) return;
    this.server = createServer((req, res) => this.repondre(req, res));
    await new Promise<void>((resolve) => this.server!.listen(this.port, '127.0.0.1', resolve));
    this.port = (this.server.address() as AddressInfo).port;
  }

  async arreter(): Promise<void> {
    const server = this.server;
    this.server = null;
    if (!server) return;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  creerCompte(roles: RoleCode[], options: { nom?: string; email?: string; statut?: string } = {}): CompteStub {
    const compte: CompteStub = {
      id: randomUUID(),
      nom: options.nom ?? 'Utilisateur Test',
      email: options.email ?? `${randomUUID()}@investally.test`,
      statut: options.statut ?? 'ACTIVE',
      roles,
    };
    this.comptes.set(compte.id, compte);
    return compte;
  }

  ouvrirSession(userId: string, plateforme = 'FINANCE'): SessionStub {
    const session: SessionStub = { id: randomUUID(), userId, plateforme, active: true };
    this.sessions.set(session.id, session);
    return session;
  }

  private compter(chemin: string): void {
    const cle = chemin.replace(/[0-9a-f-]{36}/gi, ':id').replace(/\?.*$/, '');
    this.appels.set(cle, (this.appels.get(cle) ?? 0) + 1);
  }

  private repondre(req: IncomingMessage, res: ServerResponse): void {
    const envoyer = (statut: number, corps: unknown) => {
      res.writeHead(statut, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify(corps));
    };
    const url = new URL(req.url ?? '/', 'http://stub');
    this.compter(url.pathname);
    if (req.headers.authorization !== `Bearer ${this.jetonDeService}`) return envoyer(401, { title: 'UNAUTHENTICATED' });
    const vue = (c: CompteStub) => ({ id: c.id, nom: c.nom, email: c.email, statut: c.statut });
    let m: RegExpExecArray | null;
    if ((m = /^\/interne\/v1\/sessions\/([^/]+)$/.exec(url.pathname))) {
      const s = this.sessions.get(m[1]);
      const compte = s ? this.comptes.get(s.userId) : undefined;
      if (!s || !s.active || !compte || compte.statut !== 'ACTIVE') return envoyer(200, { active: false });
      return envoyer(200, { active: true, utilisateur: s.userId, plateforme: s.plateforme });
    }
    if (url.pathname === '/interne/v1/comptes/assignables') {
      return envoyer(
        200,
        [...this.comptes.values()]
          .filter((c) => c.statut === 'ACTIVE' || c.statut === 'PENDING')
          .sort((a, b) => a.nom.localeCompare(b.nom))
          .map(vue),
      );
    }
    if (url.pathname === '/interne/v1/comptes') {
      const texte = (url.searchParams.get('recherche') ?? '').toLowerCase();
      const limite = Number(url.searchParams.get('limite') ?? 20);
      return envoyer(
        200,
        [...this.comptes.values()]
          .filter((c) => c.nom.toLowerCase().includes(texte) || c.email.toLowerCase().includes(texte))
          .sort((a, b) => a.nom.localeCompare(b.nom))
          .slice(0, limite)
          .map(vue),
      );
    }
    if (url.pathname === '/interne/v1/comptes/lot') {
      const ids = (url.searchParams.get('ids') ?? '').split(',').filter(Boolean);
      return envoyer(
        200,
        ids.flatMap((id) => (this.comptes.has(id) ? [vue(this.comptes.get(id)!)] : [])),
      );
    }
    if ((m = /^\/interne\/v1\/comptes\/([^/]+)$/.exec(url.pathname))) {
      const c = this.comptes.get(m[1]);
      return c ? envoyer(200, vue(c)) : envoyer(404, { title: 'NOT_FOUND' });
    }
    return envoyer(404, { title: 'NOT_FOUND' });
  }
}
