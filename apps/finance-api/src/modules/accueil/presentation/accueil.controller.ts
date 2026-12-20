import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentActor, PerimetreCourant, Protected } from '../../identite';
import type { AuthenticatedActor, Perimetre } from '../../identite';
import { AccueilService } from '../application/accueil.service';
import type { Accueil } from '../application/accueil.service';

/**
 * Accueil de la plateforme Finance (G-c, D125) : sociétés du périmètre, exercice en cours, brouillons à terminer, pièces à valider et
 * état d'intégrité, chacun selon les droits de la personne. Ouvert à quiconque entre dans la plateforme.
 */
@ApiTags('Accueil Finance')
@Controller('accueil')
export class AccueilController {
  constructor(private readonly service: AccueilService) {}

  @Get()
  @Protected('finance.workspace.read')
  lire(@CurrentActor() actor: AuthenticatedActor, @PerimetreCourant() perimetre: Perimetre): Promise<Accueil> {
    return this.service.lire(actor.userId, Object.keys(actor.droits), perimetre);
  }
}
