import { Module } from '@nestjs/common';
import { IdentiteModule } from '../identite';
import { EspaceController } from './presentation/espace.controller';

/** Espace Finance : l'entrée de la plateforme (D100, R1a-1), sans donnée ni base propre. */
@Module({
  imports: [IdentiteModule],
  controllers: [EspaceController],
})
export class EspaceModule {}
