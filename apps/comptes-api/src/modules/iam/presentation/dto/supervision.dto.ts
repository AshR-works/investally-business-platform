import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsISO8601, IsInt, IsOptional, Max, Min } from 'class-validator';
import { SUPERVISION_DEFAULT_LIMIT, SUPERVISION_MAX_LIMIT } from '../../application/admin/supervision.queries';

/** Page d'un flux de la supervision : taille et curseur (date ISO 8601 renvoyée par la page précédente). */
export class SupervisionPageDto {
  @ApiPropertyOptional({ default: SUPERVISION_DEFAULT_LIMIT, maximum: SUPERVISION_MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERVISION_MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ description: 'Curseur : date ISO 8601 renvoyée par la page précédente (nextBefore).' })
  @IsOptional()
  @IsISO8601({ strict: true })
  before?: string;
}
