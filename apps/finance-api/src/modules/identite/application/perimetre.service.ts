import { Inject, Injectable } from '@nestjs/common';
import { type Perimetre, couvre, perimetreDe } from '../domain/perimetre';
import { SOURCE_HABILITATIONS, type SourceHabilitations } from './ports';

export type { Perimetre } from '../domain/perimetre';

/** Périmètre de la personne qui appelle, recalculé à chaque requête : un retrait d'habilitation vaut immédiatement. */
@Injectable()
export class PerimetreService {
  constructor(@Inject(SOURCE_HABILITATIONS) private readonly source: SourceHabilitations) {}

  async pour(personneId: string): Promise<Perimetre> {
    const habilitations = await this.source.actives(personneId);
    // Les têtes de groupe ne servent qu'à une personne sans habilitation.
    return perimetreDe(habilitations, habilitations.length > 0 ? [] : await this.source.tetesDeGroupe());
  }

  /** Vrai si la société est dans le périmètre. */
  couvre(perimetre: Perimetre, dossierId: string): boolean {
    return couvre(perimetre, dossierId);
  }
}
