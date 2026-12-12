import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentActor, Protected } from '../../identite';
import type { AuthenticatedActor } from '../../identite';

/** Ce que l'application Finance affiche à l'entrée : le compte reconnu et ses droits Finance (jamais l'e-mail ni le mot de passe). */
export interface EspaceView {
  utilisateur: string;
  droits: string[];
}

/**
 * Entrée de la plateforme Finance (D100, R1a-1) : seule route métier du squelette. Elle prouve la chaîne complète
 * (jeton de la plateforme Finance, session active, second facteur, droit `finance.workspace.read`) avant tout module comptable.
 */
@ApiTags('Espace Finance')
@Controller('espace')
export class EspaceController {
  @Get()
  @Protected('finance.workspace.read')
  lire(@CurrentActor() actor: AuthenticatedActor): EspaceView {
    return { utilisateur: actor.userId, droits: Object.keys(actor.droits).sort() };
  }
}
