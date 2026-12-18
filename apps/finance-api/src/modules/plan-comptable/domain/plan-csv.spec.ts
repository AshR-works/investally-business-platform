import { decouperCsv } from '@investally/noyau';
import { COMPTES_MAX, LIBELLE_MAX, lirePlanCsv } from './plan-csv';

const ENTETE = 'Numéro;Libellé;Classe;Collectif;Lettrable;Actif;À vérifier';

describe('lecture du plan de comptes CSV (R1b-1, D109)', () => {
  it('lit les colonnes par leur titre, ignore les autres, accepte la marque BOM et les fins de ligne Windows', () => {
    const texte = `\uFEFF${ENTETE}\r\n101000;Capital social;1;Non;Non;Oui;Non\r\n401000;Fournisseurs;4;Oui;Oui;Oui;Oui\r\n`;
    expect(lirePlanCsv(texte, 6)).toEqual({
      comptes: [
        { ligne: 2, numero: '101000', libelle: 'Capital social', collectif: false, lettrable: false, actif: true },
        { ligne: 3, numero: '401000', libelle: 'Fournisseurs', collectif: true, lettrable: true, actif: true },
      ],
      erreurs: [],
    });
  });

  it('reconnaît les titres du fichier reçu (« N° Compte », « Désignation ») et la virgule comme séparateur', () => {
    const r = lirePlanCsv('N° Compte,Désignation\n571000,Caisse\n', 6);
    expect(r.comptes.map((c) => [c.numero, c.libelle, c.collectif, c.lettrable, c.actif])).toEqual([['571000', 'Caisse', false, false, true]]);
  });

  it('gère les guillemets : séparateur et guillemet doublé dans un libellé', () => {
    expect(decouperCsv('a;"b;c";"d ""e"""\n', ';')).toEqual([['a', 'b;c', 'd "e"']]);
    expect(lirePlanCsv(`Numéro;Libellé\n622000;"Locations; charges locatives"\n`, 6).comptes[0].libelle).toBe('Locations; charges locatives');
  });

  it('refuse tout le fichier à la moindre erreur, en disant la ligne', () => {
    const r = lirePlanCsv(
      `${ENTETE}\n101000;Capital;1;Non;Non;Oui;\n10100;Trop court;1;;;;\n0123456;Zéro en tête;;;;;\n202000;;2;;;;\n101000;Doublon;1;;;;\n203000;Mauvais collectif;2;Peut-être;;;\n`,
      6,
    );
    expect(r.comptes).toEqual([]);
    expect(r.erreurs).toEqual([
      'Ligne 3 : le compte 10100 doit compter 6 chiffres',
      'Ligne 4 : numéro « 0123456 » invalide (chiffres seulement, sans 0 en tête)',
      'Ligne 5 : libellé vide',
      'Ligne 6 : le compte 101000 figure déjà ligne 2',
      'Ligne 7 : « Collectif » doit valoir Oui ou Non',
    ]);
  });

  it('refuse un fichier sans les colonnes obligatoires, vide, ou un libellé trop long', () => {
    expect(lirePlanCsv('Compte;Nom\n101000;Capital\n', 6).erreurs).toEqual(['Colonnes « Numéro » et « Libellé » introuvables sur la première ligne']);
    expect(lirePlanCsv(`${ENTETE}\n;;;;;;\n`, 6).erreurs).toEqual(['Aucun compte dans le fichier']);
    expect(lirePlanCsv(`Numéro;Libellé\n101000;${'x'.repeat(LIBELLE_MAX + 1)}\n`, 6).erreurs).toEqual([
      `Ligne 2 : libellé de plus de ${LIBELLE_MAX} caractères`,
    ]);
  });

  it(`refuse plus de ${COMPTES_MAX} comptes`, () => {
    const lignes = Array.from({ length: COMPTES_MAX + 1 }, (_, i) => `${100000 + i};Compte ${i}`).join('\n');
    expect(lirePlanCsv(`Numéro;Libellé\n${lignes}\n`, 6).erreurs).toEqual([`Plus de ${COMPTES_MAX} comptes : fichier refusé`]);
  });
});
