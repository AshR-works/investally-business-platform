import { Inject, Injectable } from '@nestjs/common';
import { Plateforme } from '@investally/acces';
import { CLOCK, Clock, DomainError } from '@investally/noyau';
import { SESSION_REPOSITORY, SessionRepository, USER_REPOSITORY, UserRepository } from '../../domain/auth-repositories';
import { User } from '../../domain/user';

/**
 * Interface interne (D87, D88 LC-1 et LC-4) : ce que les plateformes demandent au service des comptes, sur le réseau des
 * échanges, avec un jeton de service. Lecture seule, réponses minimales.
 */

/** État d'une session, mis en cache 60 s par la plateforme appelante (LC-1). */
export interface EtatDeSession {
  active: boolean;
  /** Renseignés seulement pour une session active : la plateforme vérifie qu'ils correspondent au jeton présenté. */
  utilisateur?: string;
  plateforme?: Plateforme;
}

/** Compte tel que le voit une plateforme (lien employé ↔ compte, LC-4) : ni rôle, ni droit, ni secret. */
export interface CompteInterne {
  id: string;
  nom: string;
  email: string;
  statut: string;
}

export const LOT_MAX = 200;
const ASSIGNABLES_MAX = 2000;

const versCompteInterne = (user: User): CompteInterne => ({ id: user.id, nom: user.displayName, email: user.email.value, statut: user.status });

/** Une session est active si elle n'est ni déconnectée, ni révoquée, ni expirée, et si son compte peut encore se connecter. */
@Injectable()
export class EtatDeSessionHandler {
  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Session inconnue, close ou dont le compte est désactivé : `{ active: false }`, sans autre détail. */
  async execute(sessionId: string): Promise<EtatDeSession> {
    const session = await this.sessions.findById(sessionId);
    if (!session || !session.isActive(this.clock.now())) return { active: false };
    const user = await this.users.findById(session.userId);
    if (!user || !user.canAuthenticate()) return { active: false };
    return { active: true, utilisateur: session.userId, plateforme: session.plateforme };
  }
}

/** Lecture des comptes pour lier une fiche à un compte (LC-4) : recherche bornée et lecture d'un compte. */
@Injectable()
export class ComptesInternesHandler {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  /** Au plus `limite` comptes (20 par défaut, 50 au plus) dont le nom ou l'e-mail contient `recherche`. */
  async rechercher(query: { recherche?: string; limite?: number }): Promise<CompteInterne[]> {
    const page = await this.users.list({ page: 1, pageSize: Math.min(Math.max(query.limite ?? 20, 1), 50), search: query.recherche });
    return page.items.map(versCompteInterne);
  }

  /** Plusieurs comptes par identifiant (200 au plus) ; les inconnus sont omis, sans erreur. */
  async lireLot(ids: readonly string[]): Promise<CompteInterne[]> {
    if (ids.length > LOT_MAX) throw new DomainError('VALIDATION', `Au plus ${LOT_MAX} identifiants par lecture`);
    return (await this.users.findManyByIds([...new Set(ids)])).map(versCompteInterne);
  }

  /** Comptes auxquels une fiche peut être liée : actifs ou en attente, triés par nom, au plus 2 000. */
  async assignables(): Promise<CompteInterne[]> {
    return (await this.users.listAssignable(ASSIGNABLES_MAX)).map(versCompteInterne);
  }

  /** Un compte par identifiant ; inconnu ou supprimé : introuvable. */
  async lire(id: string): Promise<CompteInterne> {
    const user = await this.users.findById(id);
    if (!user) throw new DomainError('NOT_FOUND', 'Compte introuvable');
    return versCompteInterne(user);
  }
}
