/**
 * Les entités de l'application RH qui ont une fiche dédiée et l'adresse de leur fiche (repris de `apps/web/lib/entity-links.ts`,
 * réduit à l'employé : l'application RH ne montre aucune fiche du CRM).
 */
export type EntityKind = 'employee';

const BASE: Record<EntityKind, string> = {
  employee: '/employees',
};

/** Libellé de l'entité dans les phrases d'aide (« Ouvrir la fiche de l'employé … »). */
export const ENTITY_NOUN: Record<EntityKind, string> = { employee: 'l’employé' };

/** Adresse de la fiche d'une entité ; l'identifiant est encodé. */
export const entityHref = (kind: EntityKind, id: string): string => `${BASE[kind]}/${encodeURIComponent(id)}`;
