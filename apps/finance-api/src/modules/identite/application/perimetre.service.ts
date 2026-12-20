import { Inject, Injectable } from '@nestjs/common';
import { type Perimetre, couvre, perimetreDe } from '../domain/perimetre';
import { SOURCE_HABILITATIONS, type SourceHabilitations } from './ports';

export type { Perimetre } from '../domain/perimetre';

/** Droit de gérer les sociétés du groupe et les habilitations (G-a). */
export const DROIT_GESTION_DES_SOCIETES = 'finance.companies.manage';

/** Périmètre de la personne qui appelle, recalculé à chaque requête : un retrait d'habilitation vaut immédiatement. */
@Injectable()
export class PerimetreService {
  constructor(@Inject(SOURCE_HABILITATIONS) private readonly source: SourceHabilitations) {}

  /** `droits` : droits Finance de la personne (jeton) ; celui de gérer les sociétés ouvre tout le groupe (D127). */
  async pour(personneId: string, droits: Readonly<Record<string, unknown>> = {}): Promise<Perimetre> {
    if (Object.hasOwn(droits, DROIT_GESTION_DES_SOCIETES)) return perimetreDe([], [], true);
    const habilitations = await this.source.actives(personneId);
    // Les têtes de groupe ne servent qu'à une personne sans habilitation.
    return perimetreDe(habilitations, habilitations.length > 0 ? [] : await this.source.tetesDeGroupe());
  }

  /** Vrai si la société est dans le périmètre. */
  couvre(perimetre: Perimetre, dossierId: string): boolean {
    return couvre(perimetre, dossierId);
  }
}
