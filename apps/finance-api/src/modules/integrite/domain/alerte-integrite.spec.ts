import type { ControleChaine } from './controle-chaine';
import { alertesIntegrite, DELAI_SANS_CONTROLE_H, EtatDossier } from './alerte-integrite';

const MAINTENANT = new Date('2027-03-10T12:00:00Z');
const ilYa = (heures: number) => new Date(MAINTENANT.getTime() - heures * 3_600_000);
const controle = (resultat: 'CONFORME' | 'DEFAUT', heures: number): ControleChaine => ({
  id: `c-${resultat}-${heures}`,
  dossierId: 'd',
  lanceLe: ilYa(heures),
  origine: 'PLANIFIE',
  lancePar: null,
  resultat,
  piecesControlees: 4,
  pieceEnDefaut: resultat === 'DEFAUT' ? 'p3' : null,
  rangEnDefaut: resultat === 'DEFAUT' ? 3 : null,
  anomalie: resultat === 'DEFAUT' ? 'contenu modifié' : null,
});
const etat = (dernier: ControleChaine | null, creeIlYaH = 1000): EtatDossier => ({
  dossierId: 'd',
  raisonSociale: 'Investally',
  creeLe: ilYa(creeIlYaH),
  dernier,
});

describe('Alertes d’intégrité (D223, D104)', () => {
  it('dernier contrôle conforme et récent : aucune alerte', () => {
    expect(alertesIntegrite([etat(controle('CONFORME', 2))], MAINTENANT)).toEqual([]);
  });

  it('dernier contrôle en défaut : alerte, avec l’anomalie et le rang, quel que soit son âge', () => {
    for (const age of [1, 500]) {
      expect(alertesIntegrite([etat(controle('DEFAUT', age))], MAINTENANT)).toEqual([
        {
          dossierId: 'd',
          raisonSociale: 'Investally',
          raison: 'DEFAUT',
          controleId: `c-DEFAUT-${age}`,
          lanceLe: ilYa(age),
          anomalie: 'contenu modifié',
          rangEnDefaut: 3,
        },
      ]);
    }
  });

  it(`plus de ${DELAI_SANS_CONTROLE_H} h sans contrôle (tâche de nuit arrêtée) : alerte ; à ${DELAI_SANS_CONTROLE_H} h tout juste, pas encore`, () => {
    expect(alertesIntegrite([etat(controle('CONFORME', DELAI_SANS_CONTROLE_H))], MAINTENANT)).toEqual([]);
    expect(alertesIntegrite([etat(controle('CONFORME', DELAI_SANS_CONTROLE_H + 0.01))], MAINTENANT)).toEqual([
      expect.objectContaining({ raison: 'SANS_CONTROLE', controleId: `c-CONFORME-${DELAI_SANS_CONTROLE_H + 0.01}`, anomalie: null, rangEnDefaut: null }),
    ]);
  });

  it('dossier jamais contrôlé : il attend sa première nuit, puis alerte passé le délai', () => {
    expect(alertesIntegrite([etat(null, 10)], MAINTENANT)).toEqual([]);
    expect(alertesIntegrite([etat(null, DELAI_SANS_CONTROLE_H + 1)], MAINTENANT)).toEqual([
      expect.objectContaining({ raison: 'SANS_CONTROLE', controleId: null, lanceLe: null }),
    ]);
  });

  it('un contrôle conforme après un défaut lève l’alerte (seul le dernier compte)', () => {
    expect(alertesIntegrite([etat(controle('CONFORME', 1)), { ...etat(controle('DEFAUT', 3)), dossierId: 'e' }], MAINTENANT).map((a) => a.dossierId)).toEqual([
      'e',
    ]);
  });
});
