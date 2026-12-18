import { chevauchent, lireDate, lireTaxesCsv, versionEnVigueur } from './taxes-csv';

const TITRES = 'Code;Libellé;Sens;Compte de taxe;Compte miroir;Compte d’attente;Exigibilité;Prix TTC;Rubrique;Taux;Valable du;Valable au;Actif';
const lire = (...lignes: string[]) => lireTaxesCsv([TITRES, ...lignes].join('\r\n'), 6);

describe('lecture du classeur des codes de taxe (R1e-1, D118)', () => {
  it('lit un code à deux versions datées, triées par date de début, avec ses caractéristiques', () => {
    const { codes, erreurs } = lire(
      'tvac;TVA collectée;Vente;443100;;;Encaissement;non;R01;19,25;01/01/2026;;oui',
      'TVAC;TVA collectée;vente;443100;;;encaissement;Non;R01;18,5;2025-01-01;31/12/2025;',
    );
    expect(erreurs).toEqual([]);
    expect(codes).toEqual([
      {
        code: 'TVAC',
        libelle: 'TVA collectée',
        sens: 'VENTE',
        compteTaxe: '443100',
        compteMiroir: null,
        compteAttente: null,
        exigibilite: 'ENCAISSEMENT',
        prixTtc: false,
        rubrique: 'R01',
        actif: true,
        ligne: 2,
        versions: [
          { ligne: 3, taux: 185_000, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2025-01-01', valableAu: '2025-12-31' },
          { ligne: 2, taux: 192_500, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2026-01-01', valableAu: null },
        ],
      },
    ]);
  });

  it('reconnaît les colonnes à n’importe quelle place, sous leurs autres noms, et ignore les autres', () => {
    const texte = [
      'Commentaire,Valable du,Centimes additionnels,Taux principal,Compte de taxe,Sens,Désignation,Code de taxe,Rubrique de déclaration',
      'note,01/01/2026,10,"17,5",443100,Vente,TVA collectée,TVAC,R01',
    ].join('\n');
    const { codes, erreurs } = lireTaxesCsv(`\uFEFF${texte}`, 6);
    expect(erreurs).toEqual([]);
    expect(codes[0]).toMatchObject({ code: 'TVAC', rubrique: 'R01', actif: true, prixTtc: false });
    expect(codes[0].versions[0]).toMatchObject({ taux: 192_500, tauxPrincipal: 175_000, tauxAdditionnel: 100_000 });
  });

  it('accepte les trois taux s’ils concordent, refuse sinon', () => {
    const titres = 'Code;Libellé;Sens;Compte de taxe;Valable du;Taux;Taux principal;Taux additionnel';
    expect(lireTaxesCsv(`${titres}\nA;a;Vente;443100;01/01/2026;19,25;17,5;10`, 6).erreurs).toEqual([]);
    expect(lireTaxesCsv(`${titres}\nA;a;Vente;443100;01/01/2026;19;17,5;10`, 6).erreurs).toEqual([
      'Ligne 2 : le taux « 19 » ne correspond pas au taux principal et aux centimes additionnels',
    ]);
    expect(lireTaxesCsv(`${titres}\nA;a;Vente;443100;01/01/2026;;17,5;`, 6).erreurs[0]).toContain('deux pourcentages de 0 à 100');
  });

  it('signale les colonnes obligatoires absentes', () => {
    expect(lireTaxesCsv('Code;Libellé\nA;a', 6).erreurs).toEqual([
      'Colonnes introuvables sur la première ligne : « Sens », « Compte de taxe », « Valable du », « Taux » (ou « Taux principal » et « Centimes additionnels »)',
    ]);
  });

  it('refuse chaque valeur fausse, avec son numéro de ligne, et ne rend alors aucun code', () => {
    const { codes, erreurs } = lire(
      'trop-long-code-1;a;Vente;443100;;;;;;5;01/01/2026;;',
      'B;;Livraison;4431;;;Plus tard;peut-être;;101;31/02/2026;hier;jamais',
      'C;c;Pour compte;443100;;443100;;;;5;01/01/2026;01/01/2025;',
    );
    expect(codes).toEqual([]);
    expect(erreurs).toEqual([
      'Ligne 2 : code « trop-long-code-1 » invalide (1 à 12 caractères : lettres majuscules, chiffres, « - » ou « _ »)',
      'Ligne 3 : libellé vide',
      'Ligne 3 : sens « Livraison » inconnu (vente, achat, pour compte ou retenue)',
      'Ligne 3 : exigibilité « Plus tard » inconnue (livraison, encaissement ou dédouanement)',
      'Ligne 3 : compte de taxe « 4431 » invalide (6 chiffres)',
      'Ligne 3 : « Prix TTC » doit valoir Oui ou Non',
      'Ligne 3 : « Actif » doit valoir Oui ou Non',
      'Ligne 3 : date de début « 31/02/2026 » invalide (JJ/MM/AAAA ou AAAA-MM-JJ)',
      'Ligne 3 : date de fin « hier » invalide (JJ/MM/AAAA ou AAAA-MM-JJ)',
      'Ligne 3 : taux « 101 » invalide (pourcentage de 0 à 100, quatre décimales au plus)',
      'Ligne 4 : une taxe « pour compte » demande un compte miroir',
      'Ligne 4 : le compte d’attente doit être distinct du compte de taxe',
      'Ligne 4 : la date de fin précède la date de début',
    ]);
  });

  it('refuse des caractéristiques différentes d’une version à l’autre et deux versions qui se recouvrent', () => {
    expect(lire('A;a;Vente;443100;;;;;;5;01/01/2025;;', 'A;autre;Vente;443100;;;;;;6;01/01/2026;;').erreurs).toEqual([
      'Ligne 3 : les caractéristiques du code A diffèrent de celles de la ligne 2 (seuls le taux et les dates changent d’une version à l’autre)',
    ]);
    expect(lire('A;a;Vente;443100;;;;;;5;01/01/2025;;', 'A;a;Vente;443100;;;;;;6;01/01/2026;;').erreurs).toEqual([
      'Ligne 3 : la version du code A recouvre celle de la ligne 2 (deux versions ne sont jamais valables le même jour)',
    ]);
    expect(lire('A;a;Vente;443100;;;;;;5;01/01/2025;31/12/2025;', 'A;a;Vente;443100;;;;;;6;31/12/2025;;').erreurs[0]).toContain('recouvre celle de la ligne 2');
    expect(lire('A;a;Vente;443100;;;;;;5;01/01/2025;31/12/2025;', 'A;a;Vente;443100;;;;;;6;01/01/2026;;').erreurs).toEqual([]);
  });

  it('refuse un fichier vide ou trop long', () => {
    expect(lireTaxesCsv(`${TITRES}\n;;;\n`, 6).erreurs).toEqual(['Aucun code de taxe dans le fichier']);
    const lignes = Array.from({ length: 2001 }, (_, i) => `C${i};c;Vente;443100;;;;;;5;01/01/2026;;`);
    expect(lire(...lignes).erreurs).toEqual(['Plus de 2000 lignes : fichier refusé']);
  });

  it('lit une date réelle, sous ses deux formes', () => {
    expect(lireDate('29/02/2028')).toBe('2028-02-29');
    expect(lireDate('2026-12-17')).toBe('2026-12-17');
    for (const faux of ['29/02/2026', '2026-13-01', '1/1/2026', '17/12/26', '']) expect(lireDate(faux)).toBeNull();
  });

  it('trouve la version en vigueur, bornes comprises, et détecte un recouvrement', () => {
    const versions = [
      { valableDu: '2025-01-01', valableAu: '2025-12-31' },
      { valableDu: '2026-01-01', valableAu: null },
    ];
    expect(versionEnVigueur(versions, '2025-12-31')).toBe(versions[0]);
    expect(versionEnVigueur(versions, '2026-01-01')).toBe(versions[1]);
    expect(versionEnVigueur(versions, '2099-01-01')).toBe(versions[1]);
    expect(versionEnVigueur(versions, '2024-12-31')).toBeUndefined();
    expect(chevauchent(versions[0], versions[1])).toBe(false);
    expect(chevauchent(versions[1], { valableDu: '2030-01-01', valableAu: '2030-01-01' })).toBe(true);
  });
});
