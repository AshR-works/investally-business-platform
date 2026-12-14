import type { ControleChaine } from '../modules/integrite';
import { codeDeSortie, lignesDuBilan } from './controle-chaine.logic';

const controle = (resultat: 'CONFORME' | 'DEFAUT', autres: Partial<ControleChaine> = {}): ControleChaine => ({
  id: 'c1',
  dossierId: 'd1',
  lanceLe: new Date(0),
  origine: 'PLANIFIE',
  lancePar: null,
  resultat,
  piecesControlees: 3,
  pieceEnDefaut: null,
  rangEnDefaut: resultat === 'DEFAUT' ? 2 : null,
  anomalie: resultat === 'DEFAUT' ? 'contenu modifié' : null,
  ...autres,
});

describe('Tâche de nuit du contrôle d’intégrité (D221)', () => {
  it('sort en 0 si tout est conforme (aucun dossier compris), 2 au moindre défaut, 3 si un dossier n’a pas pu être contrôlé', () => {
    expect(codeDeSortie({ controles: [], echecs: [] })).toBe(0);
    expect(codeDeSortie({ controles: [controle('CONFORME')], echecs: [] })).toBe(0);
    expect(codeDeSortie({ controles: [controle('CONFORME'), controle('DEFAUT')], echecs: [] })).toBe(2);
    expect(codeDeSortie({ controles: [controle('DEFAUT')], echecs: ['d2'] })).toBe(3);
  });

  it('journalise identifiants et résultats, une ligne par dossier, puis le bilan', () => {
    expect(lignesDuBilan({ controles: [controle('CONFORME'), controle('DEFAUT', { id: 'c2' })], echecs: ['d3'] })).toEqual([
      'CONFORME dossier=d1 pieces=3 controle=c1',
      'DEFAUT dossier=d1 pieces=3 controle=c2 rang=2 anomalie="contenu modifié"',
      'ECHEC dossier=d3 (contrôle impossible, voir les journaux de la base)',
      'bilan : 2 contrôle(s), 1 défaut(s), 1 échec(s)',
    ]);
  });
});
