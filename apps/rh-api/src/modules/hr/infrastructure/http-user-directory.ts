import { Injectable } from '@nestjs/common';
import { DomainError } from '@investally/noyau';
import { ComptesInternesClient } from '../../../platform/comptes-internes.client';
import { UserDirectory, UserRef } from '../domain/user-directory';

const LOT_MAX = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Compte tel que le renvoie l'interface interne ; l'e-mail qu'elle porte n'est jamais repris (le module RH n'en a pas besoin). */
interface CompteInterne {
  id: string;
  nom: string;
  statut: string;
}

const versRef = (c: CompteInterne): UserRef => ({ id: c.id, displayName: c.nom, status: c.statut });

function comptes(corps: unknown): CompteInterne[] {
  if (!Array.isArray(corps)) throw indisponible();
  return corps.filter((c): c is CompteInterne => typeof c?.id === 'string' && typeof c?.nom === 'string' && typeof c?.statut === 'string');
}

const indisponible = () => new DomainError('UNAVAILABLE', 'Le service des comptes ne répond pas ; réessayez dans un instant');

/**
 * Comptes lus par l'interface interne du service des comptes (LC-4). S'il est arrêté, la liaison d'une fiche à un compte
 * et l'affichage du nom des comptes répondent 503 ; le reste de la RH fonctionne (critère d'isolation des pannes).
 */
@Injectable()
export class HttpUserDirectory implements UserDirectory {
  constructor(private readonly client: ComptesInternesClient) {}

  async find(id: string): Promise<UserRef | null> {
    if (!UUID.test(id)) return null;
    const reponse = await this.client.lire(`/interne/v1/comptes/${id}`);
    if (reponse === 'indisponible') throw indisponible();
    if (reponse.statut === 404) return null;
    if (reponse.statut !== 200) throw indisponible();
    const [compte] = comptes([reponse.corps]);
    return compte ? versRef(compte) : null;
  }

  async findMany(ids: readonly string[]): Promise<UserRef[]> {
    const valides = [...new Set(ids.filter((id) => UUID.test(id)))];
    const resultat: UserRef[] = [];
    for (let i = 0; i < valides.length; i += LOT_MAX) {
      const reponse = await this.client.lire(`/interne/v1/comptes/lot?ids=${valides.slice(i, i + LOT_MAX).join(',')}`);
      if (reponse === 'indisponible' || reponse.statut !== 200) throw indisponible();
      resultat.push(...comptes(reponse.corps).map(versRef));
    }
    return resultat;
  }

  async assignable(): Promise<UserRef[]> {
    const reponse = await this.client.lire('/interne/v1/comptes/assignables');
    if (reponse === 'indisponible' || reponse.statut !== 200) throw indisponible();
    return comptes(reponse.corps).map(versRef);
  }
}
