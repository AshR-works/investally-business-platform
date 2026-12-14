import { classeDe, CompteExistant, differencePlan } from './difference-plan';
import type { LignePlan } from './plan-csv';

const ligne = (numero: string, libelle: string, autres: Partial<LignePlan> = {}): LignePlan => ({
  ligne: 2,
  numero,
  libelle,
  collectif: false,
  lettrable: false,
  actif: true,
  ...autres,
});
const existant = (numero: string, libelle: string, autres: Partial<CompteExistant> = {}): CompteExistant => ({
  id: `id-${numero}`,
  numero,
  libelle,
  collectif: false,
  lettrable: false,
  actif: true,
  mouvemente: false,
  ...autres,
});

describe('différence entre le plan du dossier et le fichier (R1b-1)', () => {
  it('crée les nouveaux comptes, met à jour les comptes changés, compte les inchangés', () => {
    const d = differencePlan(
      [existant('101000', 'Capital'), existant('401000', 'Fournisseurs')],
      [ligne('101000', 'Capital'), ligne('401000', 'Fournisseurs, dettes en compte', { collectif: true, lettrable: true }), ligne('571000', 'Caisse')],
    );
    expect(d.aCreer.map((c) => c.numero)).toEqual(['571000']);
    expect(d.aModifier).toEqual([
      { id: 'id-401000', numero: '401000', libelle: 'Fournisseurs, dettes en compte', lettrable: true, actif: true, collectif: true },
    ]);
    expect(d.inchanges).toBe(1);
    expect(d.refus).toEqual([]);
  });

  it('ne supprime ni ne désactive les comptes absents du fichier : il les signale', () => {
    const d = differencePlan([existant('108000', 'Compte de l’exploitant'), existant('101000', 'Capital'), existant('104000', 'Exploitant')], []);
    expect(d.absents).toEqual(['101000', '104000', '108000']);
    expect(d.aModifier).toEqual([]);
  });

  it('refuse de changer le caractère collectif d’un compte déjà mouvementé, mais accepte son libellé', () => {
    const d = differencePlan(
      [existant('411000', 'Clients', { mouvemente: true }), existant('512000', 'Banque', { mouvemente: true })],
      [ligne('411000', 'Clients', { collectif: true }), ligne('512000', 'Banque principale')],
    );
    expect(d.refus).toEqual(['Compte 411000 : déjà mouvementé, son caractère collectif ne peut plus changer']);
    expect(d.aModifier.map((c) => [c.numero, c.libelle])).toEqual([['512000', 'Banque principale']]);
  });

  it('donne la classe d’un compte par son premier chiffre', () => {
    expect(classeDe('601000')).toBe(6);
  });
});
