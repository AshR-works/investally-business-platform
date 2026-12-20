import { Injectable } from '@nestjs/common';
import { ComptesInternesClient } from '../../../platform/comptes-internes.client';
import type { AnnuaireDesComptes, PersonneVue } from '../application/ports';

/** Lot maximal accepté par `GET /interne/v1/comptes/lot`. */
const LOT = 200;

const estPersonne = (x: unknown): x is PersonneVue =>
  typeof x === 'object' && x !== null && ['id', 'nom', 'email', 'statut'].every((k) => typeof (x as Record<string, unknown>)[k] === 'string');

/** Noms et recherche des comptes par l'interface interne du service des comptes (D87), avec le jeton de service de la Finance. */
@Injectable()
export class HttpAnnuaireDesComptes implements AnnuaireDesComptes {
  constructor(private readonly comptes: ComptesInternesClient) {}

  async noms(ids: readonly string[]): Promise<ReadonlyMap<string, string> | 'indisponible'> {
    const noms = new Map<string, string>();
    for (let i = 0; i < ids.length; i += LOT) {
      const reponse = await this.comptes.lire(`/interne/v1/comptes/lot?ids=${ids.slice(i, i + LOT).join(',')}`);
      if (reponse === 'indisponible' || reponse.statut !== 200 || !Array.isArray(reponse.corps)) return 'indisponible';
      for (const p of reponse.corps) if (estPersonne(p)) noms.set(p.id, p.nom);
    }
    return noms;
  }

  async rechercher(texte: string): Promise<PersonneVue[] | 'indisponible'> {
    const reponse = await this.comptes.lire(`/interne/v1/comptes?recherche=${encodeURIComponent(texte)}&limite=20`);
    if (reponse === 'indisponible' || reponse.statut !== 200 || !Array.isArray(reponse.corps)) return 'indisponible';
    return reponse.corps.filter(estPersonne).map(({ id, nom, email, statut }) => ({ id, nom, email, statut }));
  }
}
