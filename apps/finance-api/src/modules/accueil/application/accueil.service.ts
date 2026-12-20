import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, Clock } from '@investally/noyau';
import { type Perimetre, couvre } from '../../identite';
import { ControleIntegriteService } from '../../integrite';
import { type Accueil, composerAccueil, DROIT_INTEGRITE } from '../domain/accueil';
import { DEPOT_ACCUEIL, DepotAccueil } from './ports';

export type { Accueil, SocieteAccueil } from '../domain/accueil';

/**
 * Accueil de la plateforme Finance (G-c, D125) : un seul appel pour tous les compteurs (exigence de légèreté, FIN-SOC-10), limité aux
 * sociétés du périmètre de la personne (D124). L'état d'intégrité n'est lu que pour qui a le droit de le lire.
 */
@Injectable()
export class AccueilService {
  constructor(
    @Inject(DEPOT_ACCUEIL) private readonly depot: DepotAccueil,
    private readonly integrite: ControleIntegriteService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async lire(utilisateur: string, droits: readonly string[], perimetre: Perimetre): Promise<Accueil> {
    const ensemble = new Set(droits);
    const [societes, exercices, compteurs, integrite] = await Promise.all([
      this.depot.societes(),
      this.depot.exercicesOuverts(),
      this.depot.compteurs(utilisateur),
      ensemble.has(DROIT_INTEGRITE) ? this.integrite.etats() : Promise.resolve([]),
    ]);
    return composerAccueil({
      groupe: perimetre.groupe,
      societes: societes.filter((s) => couvre(perimetre, s.id)),
      exercices,
      compteurs,
      integrite,
      droits: ensemble,
      aujourdhui: this.clock.now().toISOString().slice(0, 10),
    });
  }
}
