'use client';

import { FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { type Column, DataTable } from '@investally/ui/components/data/data-table';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { QuickFilters, Toolbar } from '@investally/ui/components/data/toolbar';
import { ConfirmDialog } from '@investally/ui/components/confirm-dialog';
import { Modal } from '@investally/ui/components/modal';
import { ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { can } from '@investally/ui/lib/permissions';
import {
  statutDemande,
  actionsPossibles,
  anomalies,
  baseSuggeree,
  bilan,
  comptesDuCode,
  type Cote,
  coteParDefaut,
  contrepasserPiece,
  corrigerPiece,
  corpsDeSaisie,
  creerPiece,
  DROIT_SAISIR,
  DROIT_VALIDER,
  type Journal,
  journauxDeSaisie,
  ligneDeContrepartie,
  lignesDeTaxe,
  ligneVide,
  lireMontant,
  lireJournaux,
  lirePiece,
  lirePieces,
  modifierPiece,
  montant,
  type PieceDetail,
  type PieceResume,
  type Saisie,
  saisieDe,
  supprimerPiece,
  type TaxeSaisie,
  tauxDeLaLigne,
  TOLERANCE_TAXE_DEFAUT,
  validerPiece,
} from '../../../lib/ecritures';
import { dateCourte } from '../../../lib/exercices';
import { type Compte, type Dossier, lireComptes, lireDossiers } from '../../../lib/plan-comptable';
import { type CodeTaxe, codesSaisissables, DROIT_TAXES, LIBELLES_SENS, lireTaxes, lireTolerance, montantTaxe } from '../../../lib/taxes';
import { ChoixCompte } from '../../../components/choix-compte';
import {
  baseDepuisTtc,
  demandeNouvellePiece,
  duplicable,
  EVENEMENT_NOUVELLE_PIECE,
  montantSaisi,
  saisieDupliquee,
  soldePour,
} from '../../../lib/saisie-rapide';
import { useSociete } from '../../../components/societe-context';
import { lireModeles, type ModeleEcriture, resumeLignes, saisieDepuisModele } from '../../../lib/modeles';
import { aujourdhui as jourDuJour } from '../../../lib/taxes';

const message = (error: unknown, defaut: string): string => (error instanceof ApiError && error.status !== 500 && error.message ? error.message : defaut);

const STATUTS = [
  { value: '', label: 'Toutes' },
  { value: 'BROUILLON', label: 'Brouillons' },
  { value: 'VALIDEE', label: 'Validées' },
];

/**
 * Écritures (D111) : pièces du dossier par journal, mois et état ; saisie, modification et suppression d'un brouillon par
 * l'agent de saisie et le comptable (R1c-1) ; validation par le comptable ou le responsable financier, jamais par un auteur de
 * la pièce, et contrepassation d'une pièce validée (R1c-2).
 */
export default function Ecritures() {
  const { profile } = useAuth();
  const [dossiers, setDossiers] = useState<Dossier[] | null>(null);
  const { dossierId } = useSociete();
  const [journaux, setJournaux] = useState<Journal[]>([]);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [pieces, setPieces] = useState<PieceResume[]>([]);
  const [filtre, setFiltre] = useState({ journal: '', mois: '', statut: '' });
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [edition, setEdition] = useState<{ piece: PieceDetail | null; depart?: Saisie; cle?: string } | null>(null);
  const peutSaisir = can(profile, DROIT_SAISIR);
  const peutValider = can(profile, DROIT_VALIDER);
  /** « Ajouter une taxe » demande aussi de lire les codes de taxe (R1e-2b, D120). */
  const peutTaxer = can(profile, DROIT_TAXES);
  /** Modèles actifs de la société (D130), proposés à qui peut saisir. */
  const [modeles, setModeles] = useState<ModeleEcriture[]>([]);
  const [choixModele, setChoixModele] = useState(false);

  useEffect(() => {
    if (!dossierId || !peutSaisir) return;
    let actif = true;
    lireModeles(dossierId)
      .then((liste) => actif && setModeles(liste))
      .catch(() => actif && setModeles([]));
    return () => {
      actif = false;
    };
  }, [dossierId, peutSaisir]);

  /** Brouillon préparé depuis un modèle, au taux de taxe du jour ; rien n'est enregistré avant « Enregistrer le brouillon ». */
  async function depuisModele(m: ModeleEcriture) {
    setChoixModele(false);
    const jour = jourDuJour();
    const codes = m.lignes.some((l) => l.codeTaxe) && peutTaxer ? await lireTaxes(dossierId, jour).catch(() => []) : [];
    const { saisie, remarques } = saisieDepuisModele(m, journaux, codes, jour);
    setAnnonce(
      [`Modèle « ${m.nom} » ouvert en nouvelle pièce, à la date du jour : rien n’est enregistré avant « Enregistrer le brouillon ».`, ...remarques].join(' '),
    );
    setEdition({ piece: null, depart: saisie, cle: `modele-${m.id}-${Date.now()}` });
  }

  useEffect(() => {
    lireDossiers()
      .then((liste) => {
        setDossiers(liste);
      })
      .catch((error: unknown) => setErreur(message(error, 'Les dossiers ne peuvent pas être chargés.')));
  }, []);

  useEffect(() => {
    if (!dossierId) return;
    Promise.all([lireJournaux(dossierId), lireComptes(dossierId, {})])
      .then(([j, c]) => {
        setJournaux(j);
        setComptes(c);
      })
      .catch((error: unknown) => setErreur(message(error, 'Les journaux ne peuvent pas être chargés.')));
  }, [dossierId]);

  const charger = useCallback(async () => {
    if (!dossierId) return;
    setChargement(true);
    try {
      setPieces(await lirePieces(dossierId, filtre));
      setErreur(null);
    } catch (error) {
      setErreur(message(error, 'Les écritures ne peuvent pas être chargées.'));
    } finally {
      setChargement(false);
    }
  }, [dossierId, filtre]);

  useEffect(() => {
    void charger();
  }, [charger]);

  /** F2 (R1f-1) : depuis un autre écran, l'adresse « ?nouvelle=1 » ; sur cet écran, un événement de la coque. */
  const [nouvelleDemandee, setNouvelleDemandee] = useState(false);
  useEffect(() => {
    const statut = statutDemande(window.location.search);
    if (statut) setFiltre((f) => ({ ...f, statut }));
    if (demandeNouvellePiece(window.location.search)) setNouvelleDemandee(true);
    if (statut || demandeNouvellePiece(window.location.search)) window.history.replaceState(null, '', window.location.pathname);
    const demander = () => setNouvelleDemandee(true);
    window.addEventListener(EVENEMENT_NOUVELLE_PIECE, demander);
    return () => window.removeEventListener(EVENEMENT_NOUVELLE_PIECE, demander);
  }, []);
  useEffect(() => {
    if (!nouvelleDemandee || !journaux.length) return;
    setNouvelleDemandee(false);
    if (peutSaisir && journauxDeSaisie(journaux).length > 0) setEdition((e) => e ?? { piece: null });
  }, [nouvelleDemandee, journaux, peutSaisir]);

  async function ouvrir(id: string) {
    try {
      setEdition({ piece: await lirePiece(dossierId, id) });
    } catch (error) {
      setErreur(message(error, 'La pièce ne peut pas être ouverte.'));
    }
  }

  const colonnes: Column<PieceResume>[] = [
    { id: 'date', header: 'Date', cell: (p) => dateCourte(p.datePiece) },
    { id: 'journal', header: 'Journal', cell: (p) => p.journal },
    {
      id: 'numero',
      header: 'Numéro',
      // assez large pour « BQ1-2026-000001 » et la pastille « Contrepassation en attente » sans déborder sur le libellé
      min: 15,
      cell: (p) => (
        <span className="inline-flex flex-wrap items-center gap-1">
          {p.numero ?? <Badge tone="neutral">Brouillon</Badge>}
          {p.estContrepassation && <Badge tone="info">Contrepassation</Badge>}
          {p.estCorrection && <Badge tone="info">Correction</Badge>}
          {p.contrepassee && <Badge tone="warn">Contrepassée</Badge>}
          {p.contrepassationEnAttente && <Badge tone="neutral">Contrepassation en attente</Badge>}
        </span>
      ),
    },
    { id: 'libelle', header: 'Libellé', cell: (p) => p.libelle, weight: 4 },
    { id: 'debit', header: 'Débit', cell: (p) => montant(p.totalDebit), align: 'right', min: 9, nowrap: true },
    { id: 'credit', header: 'Crédit', cell: (p) => montant(p.totalCredit), align: 'right', min: 9, nowrap: true },
    {
      id: 'actions',
      header: 'Actions',
      srOnlyHeader: true,
      // « Modifier » tient sur une ligne
      min: 8,
      cell: (p) => (
        <button
          type="button"
          className="secondary"
          onClick={() => void ouvrir(p.id)}
          aria-label={`${p.statut === 'BROUILLON' && peutSaisir ? 'Modifier' : 'Voir'} la pièce ${p.numero ?? p.libelle}`}
        >
          {p.statut === 'BROUILLON' && peutSaisir ? 'Modifier' : 'Voir'}
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Écritures"
        description="Pièces comptables du dossier, par journal et par mois. Une pièce reçoit son numéro à la validation, par une autre personne que son auteur."
      />
      {erreur && (
        <p role="alert" className="error">
          {erreur}
        </p>
      )}
      {annonce && (
        <p role="status" className="hint">
          {annonce}
        </p>
      )}
      {dossiers && dossiers.length === 0 && <p className="hint">Aucun dossier comptable n’existe encore.</p>}
      {dossiers && dossiers.length > 0 && journaux.length === 0 && <p className="hint">Aucun journal n’est encore paramétré pour ce dossier.</p>}
      {dossiers && dossiers.length > 0 && (
        <Card>
          <Toolbar>
            <QuickFilters label="Filtrer par état" value={filtre.statut} options={STATUTS} onChange={(statut) => setFiltre((f) => ({ ...f, statut }))} />
            {peutSaisir && journauxDeSaisie(journaux).length > 0 && (
              <button type="button" onClick={() => setEdition({ piece: null })}>
                Nouvelle pièce
              </button>
            )}
            {peutSaisir && journauxDeSaisie(journaux).length > 0 && modeles.length > 0 && (
              <button type="button" className="secondary" onClick={() => setChoixModele(true)}>
                Depuis un modèle
              </button>
            )}
          </Toolbar>
          <Toolbar>
            <p className="m-0 text-[length:var(--text-sm)] font-semibold" aria-live="polite">
              {chargement ? 'Chargement…' : `${pieces.length} pièce${pieces.length > 1 ? 's' : ''}`}
            </p>
            <label className="m-0 flex items-center gap-2 text-[length:var(--text-sm)] font-normal">
              Journal
              <select value={filtre.journal} onChange={(e) => setFiltre((f) => ({ ...f, journal: e.target.value }))} style={{ width: 'auto', marginTop: 0 }}>
                <option value="">Tous</option>
                {journaux.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.code} — {j.libelle}
                  </option>
                ))}
              </select>
            </label>
            <label className="m-0 flex items-center gap-2 text-[length:var(--text-sm)] font-normal">
              Mois
              <input
                type="month"
                value={filtre.mois}
                onChange={(e) => setFiltre((f) => ({ ...f, mois: e.target.value }))}
                style={{ width: 'auto', marginTop: 0 }}
              />
            </label>
          </Toolbar>
          <DataTable
            caption="Pièces comptables"
            columns={colonnes}
            rows={pieces}
            rowId={(p) => p.id}
            rowLabel={(p) => `${p.numero ?? 'brouillon'} ${p.libelle}`}
            busy={chargement}
            empty={filtre.journal || filtre.mois || filtre.statut ? 'Aucune pièce ne correspond à ces critères.' : 'Aucune pièce dans ce dossier.'}
          />
        </Card>
      )}
      {choixModele && (
        <Modal title="Nouvelle pièce depuis un modèle" size="medium" onClose={() => setChoixModele(false)}>
          <p className="hint">Le modèle pré-remplit la pièce ; vous la complétez, puis elle s’enregistre et se valide comme toute autre.</p>
          <ul className="m-0 list-none p-0">
            {modeles.map((m) => (
              <li key={m.id} className="mt-2">
                <button type="button" className="secondary w-full text-left" onClick={() => void depuisModele(m)}>
                  <span className="font-semibold">{m.nom}</span> · {m.journal.code} · {m.libelle} · {resumeLignes(m)}
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {edition && (
        <PieceDialog
          key={edition.cle ?? edition.piece?.id ?? 'nouvelle'}
          piece={edition.piece}
          depart={edition.depart}
          peutSaisir={peutSaisir}
          onDupliquer={(depart) => {
            setAnnonce('Copie de la pièce ouverte en nouvelle pièce, à la date du jour : rien n’est enregistré avant « Enregistrer le brouillon ».');
            setEdition({ piece: null, depart, cle: `copie-${Date.now()}` });
          }}
          dossierId={dossierId}
          peutTaxer={peutTaxer}
          journaux={journaux}
          comptes={comptes}
          modifiable={peutSaisir && (edition.piece === null || edition.piece.statut === 'BROUILLON')}
          actions={edition.piece ? actionsPossibles(edition.piece, profile?.userId, { saisir: peutSaisir, valider: peutValider }) : null}
          onClose={() => setEdition(null)}
          onValider={async () => {
            if (!edition.piece) return;
            const validee = await validerPiece(dossierId, edition.piece.id, edition.piece.version);
            setEdition(null);
            setAnnonce(`Pièce « ${validee.libelle} » validée sous le numéro ${validee.numero}.`);
            await charger();
          }}
          onContrepasser={async (datePiece, libelle) => {
            if (!edition.piece) return;
            const brouillon = await contrepasserPiece(dossierId, edition.piece.id, datePiece, libelle);
            setAnnonce(`Contrepassation de ${edition.piece.numero} créée en brouillon : elle se valide par une autre personne que vous.`);
            await charger();
            setEdition({ piece: brouillon });
          }}
          onCorriger={async (datePiece) => {
            if (!edition.piece) return;
            const { correction } = await corrigerPiece(dossierId, edition.piece.id, datePiece);
            setAnnonce(
              `Correction de ${edition.piece.numero} préparée : la contrepassation et la pièce corrigée sont en brouillon ; les deux se valident par une autre personne que vous.`,
            );
            await charger();
            setEdition({ piece: correction });
          }}
          onSave={async (corps) => {
            const enregistree = edition.piece
              ? await modifierPiece(dossierId, edition.piece.id, corps, edition.piece.version)
              : await creerPiece(dossierId, corps);
            setEdition(null);
            setAnnonce(
              `Brouillon « ${enregistree.libelle} » enregistré${enregistree.anomalies.length ? ` ; à corriger avant la validation : ${enregistree.anomalies.join(' ')}` : ', prêt pour la validation'}.`,
            );
            await charger();
          }}
          onDelete={async () => {
            if (!edition.piece) return;
            await supprimerPiece(dossierId, edition.piece.id, edition.piece.version);
            setEdition(null);
            setAnnonce(`Brouillon « ${edition.piece.libelle} » supprimé.`);
            await charger();
          }}
        />
      )}
    </>
  );
}

const aujourdhui = (): string => new Date().toISOString().slice(0, 10);

/** Le montant TTC n'a de sens que pour une vente ou un achat : une retenue ou une taxe pour compte se calcule sur la base. */
const ttcPossible = (code: CodeTaxe): boolean => code.sens === 'VENTE' || code.sens === 'ACHAT';

/** Fenêtre de saisie d'une pièce : en-tête, lignes, totaux en direct et anomalies avant la validation. En lecture seule si validée. */
function PieceDialog({
  piece,
  depart,
  peutSaisir,
  onDupliquer,
  dossierId,
  peutTaxer,
  journaux,
  comptes,
  modifiable,
  actions,
  onClose,
  onSave,
  onDelete,
  onValider,
  onContrepasser,
  onCorriger,
}: {
  piece: PieceDetail | null;
  /** Saisie de départ d'une nouvelle pièce : copie d'une pièce existante (duplication, R1f-1). */
  depart?: Saisie;
  peutSaisir: boolean;
  onDupliquer: (depart: Saisie) => void;
  dossierId: string;
  peutTaxer: boolean;
  journaux: Journal[];
  comptes: Compte[];
  modifiable: boolean;
  actions: ReturnType<typeof actionsPossibles> | null;
  onClose: () => void;
  onSave: (corps: Record<string, unknown>) => Promise<void>;
  onDelete: () => Promise<void>;
  onValider: () => Promise<void>;
  onContrepasser: (datePiece: string, libelle?: string) => Promise<void>;
  onCorriger: (datePiece: string) => Promise<void>;
}) {
  const choix = journauxDeSaisie(journaux);
  const [s, setS] = useState<Saisie>(() => (!piece && depart ? depart : saisieDe(piece, choix[0]?.id ?? '', aujourdhui())));
  const [busy, setBusy] = useState(false);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [suppression, setSuppression] = useState(false);
  const [validation, setValidation] = useState(false);
  const [contrepassation, setContrepassation] = useState<{ datePiece: string; libelle: string } | null>(null);
  const [correction, setCorrection] = useState<{ datePiece: string } | null>(null);
  const [initiale] = useState(() => JSON.stringify(saisieDe(piece, choix[0]?.id ?? '', aujourdhui())));
  /** Une modification non enregistrée empêche la validation : on valide ce qui est enregistré, pas ce qui est à l'écran. */
  const modifiee = JSON.stringify(s) !== initiale;
  /** Une contrepassation garde le journal et les lignes de la pièce d'origine. */
  const lignesFigees = !!piece?.pieceContrepassee;
  /** Taxe sur les lignes (R1e-2b) : codes du dossier avec leur taux à la date de la pièce ; jamais sur une contrepassation (taux d'origine). */
  const taxable = peutTaxer && modifiable && !lignesFigees;
  const [codes, setCodes] = useState<CodeTaxe[] | null>(null);
  const [ajoutTaxe, setAjoutTaxe] = useState<{
    codeId: string;
    base: string;
    /** Montant saisi hors taxe, ou toutes taxes comprises pour une vente ou un achat (R1f-1). */
    mode: 'HT' | 'TTC';
    cote: Cote;
    compte: string;
    erreur: string | null;
  } | null>(null);
  /** Calcul illisible dans une case débit ou crédit, ou « = » sans rien à équilibrer : message par case (R1f-1). */
  const [erreursMontant, setErreursMontant] = useState<Record<string, string>>({});
  const formulaire = useRef<HTMLFormElement>(null);
  /** Ligne dont le compte reçoit le focus après un ajout au clavier (Inser, Entrée en fin de pièce). */
  const [focusLigne, setFocusLigne] = useState<number | null>(null);
  useEffect(() => {
    if (focusLigne === null) return;
    formulaire.current?.querySelector<HTMLInputElement>(`input[aria-label="Compte de la ligne ${focusLigne + 1}"]`)?.focus();
    setFocusLigne(null);
  }, [focusLigne]);
  useEffect(() => {
    if (!taxable || !dossierId || !/^\d{4}-\d{2}-\d{2}$/.test(s.datePiece)) return;
    let actif = true;
    lireTaxes(dossierId, s.datePiece)
      .then((liste) => actif && setCodes(liste))
      .catch(() => actif && setCodes(null));
    return () => {
      actif = false;
    };
  }, [taxable, dossierId, s.datePiece]);
  const tauxEnVigueur = useMemo(() => (taxable && codes ? new Map(codes.map((c) => [c.id, c.tauxEnVigueur] as const)) : undefined), [taxable, codes]);
  /** Tolérance de la taxe du dossier (D122), lue par qui peut consulter les codes ; 1 F tant qu'elle n'est pas lue. */
  const [tolerance, setTolerance] = useState(TOLERANCE_TAXE_DEFAUT);
  useEffect(() => {
    if (!peutTaxer || !dossierId) return;
    let actif = true;
    lireTolerance(dossierId)
      .then((t) => actif && setTolerance(t.tolerance))
      .catch(() => undefined);
    return () => {
      actif = false;
    };
  }, [peutTaxer, dossierId]);
  const proposables = useMemo(() => codesSaisissables(codes ?? []), [codes]);

  async function executer(action: () => Promise<void>, defaut: string) {
    setBusy(true);
    setErreurs([]);
    try {
      await action();
    } catch (error) {
      setErreurs([message(error, defaut)]);
      setValidation(false);
      setBusy(false);
    }
  }
  const journal = journaux.find((j) => j.id === s.journalId) ?? null;
  const b = bilan(s.lignes);
  const aCorriger = useMemo(() => anomalies(s.lignes, journal?.contrepartie ?? null, tauxEnVigueur, tolerance), [s.lignes, journal, tauxEnVigueur, tolerance]);
  const equilibre = ligneDeContrepartie(s.lignes, journal?.contrepartie?.id ?? null);
  const comptesActifs = comptes.filter((c) => c.actif && !c.collectif);
  const titre = piece ? (piece.numero ? `Pièce ${piece.numero}` : `Brouillon du ${dateCourte(piece.datePiece)}`) : 'Nouvelle pièce';

  const majLigne = (i: number, champ: 'compteId' | 'libelle' | 'debit' | 'credit', valeur: string) =>
    setS((x) => ({ ...x, lignes: x.lignes.map((l, k) => (k === i ? { ...l, [champ]: valeur } : l)) }));
  const noterMontant = (cle: string, erreur: string | null) =>
    setErreursMontant((e) => {
      const { [cle]: _ancienne, ...reste } = e;
      return erreur ? { ...reste, [cle]: erreur } : reste;
    });
  /** Case débit ou crédit : « = » dans une case vide pose le solde ; ailleurs, le texte est gardé tel quel jusqu'à la sortie du champ. */
  const changerMontant = (i: number, cote: 'debit' | 'credit', valeur: string) => {
    const cle = `${i}-${cote}`;
    if (valeur.trim() === '=') {
      const solde = soldePour(s.lignes, i, cote);
      noterMontant(cle, solde ? null : `Ligne ${i + 1} : rien à équilibrer au ${cote === 'debit' ? 'débit' : 'crédit'}.`);
      majLigne(i, cote, solde ?? '');
      return;
    }
    noterMontant(cle, null);
    majLigne(i, cote, valeur);
  };
  /** Sortie d'une case débit ou crédit : un calcul (« 250k », « 1500*19,25% ») est remplacé par son résultat au franc. */
  const calculerMontant = (i: number, cote: 'debit' | 'credit') => {
    const r = montantSaisi(s.lignes[i]?.[cote] ?? '');
    noterMontant(`${i}-${cote}`, r.erreur ? `Ligne ${i + 1}, ${cote === 'debit' ? 'débit' : 'crédit'} : ${r.erreur}` : null);
    if (r.texte !== s.lignes[i]?.[cote]) majLigne(i, cote, r.texte);
  };
  const ajouterLigne = () => {
    setFocusLigne(s.lignes.length);
    setS((x) => ({ ...x, lignes: [...x.lignes, ligneVide()] }));
  };
  /**
   * Clavier de la saisie (R1f-1, D114, défauts D123) : Entrée passe au champ suivant (et ajoute une ligne après le crédit de la dernière),
   * Ctrl+Entrée enregistre le brouillon, Inser ajoute une ligne. Les boutons gardent leur Entrée.
   */
  function onClavier(e: KeyboardEvent<HTMLFormElement>) {
    if (!modifiable || e.defaultPrevented) return;
    const cible = e.target as HTMLElement;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      formulaire.current?.requestSubmit();
      return;
    }
    if (e.key === 'Insert' && !lignesFigees) {
      e.preventDefault();
      ajouterLigne();
      return;
    }
    if (e.key !== 'Enter' || !(cible instanceof HTMLInputElement || cible instanceof HTMLSelectElement)) return;
    e.preventDefault();
    if (!lignesFigees && cible.getAttribute('aria-label') === `Crédit de la ligne ${s.lignes.length}`) {
      ajouterLigne();
      return;
    }
    champSuivant(cible);
  }
  const champSuivant = (depuis: HTMLElement) => {
    const champs = [...(formulaire.current?.querySelectorAll<HTMLElement>('fieldset input:not([disabled]), fieldset select:not([disabled])') ?? [])];
    champs[champs.indexOf(depuis) + 1]?.focus();
  };
  const retirerTaxe = (i: number) => setS((x) => ({ ...x, lignes: x.lignes.map((l, k) => (k === i ? { ...l, taxe: null } : l)) }));

  const codeChoisi = ajoutTaxe ? proposables.find((c) => c.id === ajoutTaxe.codeId) : undefined;
  const ouvrirTaxe = () => {
    const premier = proposables[0];
    if (!premier) return;
    const base = baseSuggeree(s.lignes, comptes);
    setAjoutTaxe({
      codeId: premier.id,
      base: base ? String(base) : '',
      mode: 'HT',
      cote: coteParDefaut(premier.sens),
      compte: premier.compteTaxe.numero,
      erreur: null,
    });
  };
  const choisirCode = (id: string) => {
    const code = proposables.find((c) => c.id === id);
    if (code && ajoutTaxe)
      setAjoutTaxe({
        ...ajoutTaxe,
        codeId: id,
        mode: ttcPossible(code) ? ajoutTaxe.mode : 'HT',
        cote: coteParDefaut(code.sens),
        compte: code.compteTaxe.numero,
        erreur: null,
      });
  };
  const ajouterTaxe = () => {
    if (!ajoutTaxe || !codeChoisi) return;
    const r = lignesDeTaxe(codeChoisi, baseLue ?? NaN, ajoutTaxe.cote, ajoutTaxe.compte, comptesActifs);
    if (!r.ok) {
      setAjoutTaxe({ ...ajoutTaxe, erreur: r.erreur });
      return;
    }
    setS((x) => {
      const lignes = [...x.lignes];
      while (
        lignes.length &&
        !lignes[lignes.length - 1].compteId &&
        !lignes[lignes.length - 1].debit.trim() &&
        !lignes[lignes.length - 1].credit.trim() &&
        !lignes[lignes.length - 1].libelle.trim()
      )
        lignes.pop();
      return { ...x, lignes: [...lignes, ...r.lignes] };
    });
    setAjoutTaxe(null);
  };
  /** Montant tapé dans l'assistant ; en TTC, la base hors taxe en est déduite au franc. */
  const montantLu = ajoutTaxe ? lireMontant(ajoutTaxe.base) : null;
  const baseLue = ajoutTaxe?.mode === 'TTC' && codeChoisi?.tauxEnVigueur && montantLu ? baseDepuisTtc(montantLu, codeChoisi.tauxEnVigueur) : montantLu;
  const taxeCalculee = codeChoisi?.tauxEnVigueur && baseLue ? montantTaxe(baseLue, codeChoisi.tauxEnVigueur) : null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    // un calcul encore affiché (Ctrl+Entrée sans quitter la case) est lu avant l'envoi
    const lue = { ...s, lignes: s.lignes.map((l) => ({ ...l, debit: montantSaisi(l.debit).texte, credit: montantSaisi(l.credit).texte })) };
    setS(lue);
    const r = corpsDeSaisie(lue);
    if (!r.ok) {
      setErreurs(r.erreurs);
      return;
    }
    setBusy(true);
    setErreurs([]);
    try {
      await onSave(r.corps);
    } catch (error) {
      setErreurs([message(error, 'La pièce n’a pas pu être enregistrée.')]);
      setBusy(false);
    }
  }

  return (
    <Modal title={titre} onClose={onClose} size="wide">
      <form ref={formulaire} onSubmit={submit} onKeyDown={onClavier}>
        {piece && (piece.statut === 'VALIDEE' || piece.pieceContrepassee || piece.contrepassation || piece.pieceCorrigee) && (
          <ul className="hint m-0 mb-3 list-none p-0">
            {piece.statut === 'VALIDEE' && piece.valideLe && (
              <li>
                Pièce validée le {dateCourte(piece.valideLe.slice(0, 10))} sous le numéro <strong>{piece.numero}</strong> : elle ne se modifie plus ; une erreur
                se corrige par contrepassation.
              </li>
            )}
            {piece.pieceContrepassee && <li>Contrepassation de la pièce {piece.pieceContrepassee.numero} : journal et lignes figés.</li>}
            {piece.pieceCorrigee && (
              <li>
                Correction de la pièce {piece.pieceCorrigee.numero}
                {piece.pieceCorrigee.contrepassationValidee ? '.' : ' : elle se valide après la contrepassation de cette pièce.'}
              </li>
            )}
            {piece.correctionEnAttente && <li>Elle accompagne une pièce corrigée en brouillon : supprimez d’abord la pièce corrigée pour la supprimer.</li>}
            {piece.contrepassation && (
              <li>
                {piece.contrepassation.numero
                  ? `Contrepassée par la pièce ${piece.contrepassation.numero}.`
                  : 'Une contrepassation de cette pièce attend sa validation.'}
              </li>
            )}
          </ul>
        )}
        <fieldset disabled={!modifiable || busy} className="m-0 border-0 p-0">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-3">
            <label>
              Journal
              <select value={s.journalId} onChange={(e) => setS({ ...s, journalId: e.target.value })} required disabled={lignesFigees}>
                {(modifiable ? choix : journaux).map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.code} — {j.libelle}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Date de la pièce
              <input type="date" value={s.datePiece} onChange={(e) => setS({ ...s, datePiece: e.target.value })} required />
            </label>
            <label>
              Référence du justificatif
              <input value={s.referenceJustificatif} maxLength={100} onChange={(e) => setS({ ...s, referenceJustificatif: e.target.value })} />
            </label>
            <label>
              Date du justificatif
              <input type="date" value={s.dateJustificatif} onChange={(e) => setS({ ...s, dateJustificatif: e.target.value })} />
            </label>
          </div>
          <label>
            Libellé de la pièce
            <input value={s.libelle} maxLength={300} onChange={(e) => setS({ ...s, libelle: e.target.value })} required />
          </label>
          {journal?.contrepartie && (
            <p className="hint">
              Journal de trésorerie : une ligne au moins sur son compte de contrepartie {journal.contrepartie.numero} ({journal.contrepartie.libelle}).
            </p>
          )}
          <table className="mt-3 w-full text-[length:var(--text-sm)]">
            <caption className="sr-only">Lignes de la pièce</caption>
            <thead>
              <tr>
                <th scope="col">Compte</th>
                <th scope="col">Libellé de la ligne</th>
                <th scope="col" className="text-right">
                  Débit
                </th>
                <th scope="col" className="text-right">
                  Crédit
                </th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {s.lignes.map((l, i) => (
                <tr key={i}>
                  <td className="min-w-[17rem]">
                    <ChoixCompte
                      label={`Compte de la ligne ${i + 1}`}
                      comptes={comptesActifs}
                      affichage={comptes}
                      disabled={lignesFigees || !modifiable || busy}
                      valeur={l.compteId}
                      onChange={(id) => majLigne(i, 'compteId', id)}
                      onEntree={() => {
                        const champ = formulaire.current?.querySelector<HTMLElement>(`input[aria-label="Compte de la ligne ${i + 1}"]`);
                        if (champ) champSuivant(champ);
                      }}
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`Libellé de la ligne ${i + 1}`}
                      value={l.libelle}
                      maxLength={300}
                      placeholder={s.libelle.trim() || undefined}
                      title={s.libelle.trim() ? 'Laissé vide, il reprend le libellé de la pièce.' : undefined}
                      onChange={(e) => majLigne(i, 'libelle', e.target.value)}
                    />
                    {l.taxe && (
                      <TaxeDeLaLigne
                        taxe={l.taxe}
                        taux={tauxDeLaLigne(l.taxe, tauxEnVigueur)}
                        onRetirer={modifiable && !lignesFigees ? () => retirerTaxe(i) : undefined}
                      />
                    )}
                  </td>
                  <td>
                    <input
                      aria-label={`Débit de la ligne ${i + 1}`}
                      aria-invalid={erreursMontant[`${i}-debit`] ? true : undefined}
                      disabled={lignesFigees}
                      inputMode="text"
                      className="text-right"
                      value={l.debit}
                      onChange={(e) => changerMontant(i, 'debit', e.target.value)}
                      onBlur={() => calculerMontant(i, 'debit')}
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`Crédit de la ligne ${i + 1}`}
                      aria-invalid={erreursMontant[`${i}-credit`] ? true : undefined}
                      disabled={lignesFigees}
                      inputMode="text"
                      className="text-right"
                      value={l.credit}
                      onChange={(e) => changerMontant(i, 'credit', e.target.value)}
                      onBlur={() => calculerMontant(i, 'credit')}
                    />
                  </td>
                  <td>
                    {modifiable && !lignesFigees && (
                      <button
                        type="button"
                        className="secondary"
                        aria-label={`Retirer la ligne ${i + 1}`}
                        onClick={() => {
                          setErreursMontant({});
                          setS((x) => ({ ...x, lignes: x.lignes.filter((_, k) => k !== i) }));
                        }}
                      >
                        Retirer
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={2} className="text-right">
                  Totaux
                </th>
                <td className="text-right font-semibold">{montant(b.debit)}</td>
                <td className="text-right font-semibold">{montant(b.credit)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
          {Object.keys(erreursMontant).length > 0 && (
            <div role="alert" className="error mt-2">
              <ul className="m-0 pl-5">
                {Object.values(erreursMontant).map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}
          {modifiable && !lignesFigees && (
            <p className="hint m-0 mt-2">
              Montants : calculs admis (250k, 1,5m, 250000*19,25%) ; « = » dans une case vide pose le solde. Clavier : Entrée champ suivant, Inser nouvelle
              ligne, Ctrl+Entrée enregistrer, F2 nouvelle pièce.
            </p>
          )}
          {modifiable && !lignesFigees && (
            <div className="row mt-2 gap-2">
              <button type="button" className="secondary" onClick={ajouterLigne}>
                Ajouter une ligne
              </button>
              {taxable && proposables.length > 0 && !ajoutTaxe && (
                <button type="button" className="secondary" onClick={ouvrirTaxe}>
                  Ajouter une taxe
                </button>
              )}
              {equilibre && journal?.contrepartie && (
                <button type="button" className="secondary" onClick={() => setS((x) => ({ ...x, lignes: [...x.lignes, equilibre] }))}>
                  Équilibrer sur {journal.contrepartie.numero}
                </button>
              )}
            </div>
          )}
          {taxable && codes && proposables.length === 0 && (
            <p className="hint mt-2">Aucun code de taxe n’a de taux valable à cette date : la taxe ne se propose pas.</p>
          )}
          {ajoutTaxe && codeChoisi && (
            <fieldset className="mt-3 rounded-lg border border-line p-4">
              <legend className="px-1 font-semibold">Ajouter une taxe</legend>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-3">
                <label>
                  Code de taxe
                  <select value={ajoutTaxe.codeId} onChange={(e) => choisirCode(e.target.value)}>
                    {proposables.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.libelle} ({c.tauxEnVigueur} %)
                      </option>
                    ))}
                  </select>
                </label>
                {ttcPossible(codeChoisi) && (
                  <label>
                    Montant saisi
                    <select value={ajoutTaxe.mode} onChange={(e) => setAjoutTaxe({ ...ajoutTaxe, mode: e.target.value as 'HT' | 'TTC', erreur: null })}>
                      <option value="HT">Hors taxe</option>
                      <option value="TTC">Toutes taxes comprises</option>
                    </select>
                  </label>
                )}
                <label>
                  {ajoutTaxe.mode === 'TTC' ? 'Montant TTC (F)' : 'Base hors taxe (F)'}
                  <input
                    inputMode="text"
                    className="text-right"
                    value={ajoutTaxe.base}
                    onChange={(e) => setAjoutTaxe({ ...ajoutTaxe, base: e.target.value, erreur: null })}
                    onBlur={() => {
                      const r = montantSaisi(ajoutTaxe.base);
                      setAjoutTaxe({ ...ajoutTaxe, base: r.texte, erreur: r.erreur });
                    }}
                  />
                </label>
                {comptesDuCode(codeChoisi).length > 1 && (
                  <label>
                    Compte
                    <select value={ajoutTaxe.compte} onChange={(e) => setAjoutTaxe({ ...ajoutTaxe, compte: e.target.value, erreur: null })}>
                      {comptesDuCode(codeChoisi).map((c) => (
                        <option key={c.numero} value={c.numero}>
                          {c.numero} — {c.libelle}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Côté
                  <select value={ajoutTaxe.cote} onChange={(e) => setAjoutTaxe({ ...ajoutTaxe, cote: e.target.value as Cote, erreur: null })}>
                    <option value="debit">Débit</option>
                    <option value="credit">Crédit</option>
                  </select>
                </label>
              </div>
              <p className="hint mb-0 mt-2" aria-live="polite">
                {LIBELLES_SENS[codeChoisi.sens]} · taux {codeChoisi.tauxEnVigueur} % au {dateCourte(s.datePiece)} ·{' '}
                {taxeCalculee === null || baseLue === null
                  ? ajoutTaxe.mode === 'TTC'
                    ? 'saisissez le montant TTC'
                    : 'saisissez la base'
                  : `${ajoutTaxe.mode === 'TTC' ? `base hors taxe ${montant(baseLue)} F · ` : ''}taxe ${montant(taxeCalculee)} F, arrondie au franc`}
                {codeChoisi.sens === 'POUR_COMPTE' && codeChoisi.compteMiroir
                  ? ` · deux lignes : ${ajoutTaxe.compte} et le compte miroir ${codeChoisi.compteMiroir.numero}, de côtés opposés`
                  : ''}
              </p>
              {ajoutTaxe.erreur && (
                <p role="alert" className="error mb-0 mt-2">
                  {ajoutTaxe.erreur}
                </p>
              )}
              <div className="row end mt-3 gap-2">
                <button type="button" className="secondary" onClick={() => setAjoutTaxe(null)}>
                  Annuler
                </button>
                <button type="button" onClick={ajouterTaxe}>
                  Ajouter la ligne de taxe
                </button>
              </div>
            </fieldset>
          )}
        </fieldset>
        <div aria-live="polite" className="mt-3">
          {piece?.statut !== 'VALIDEE' &&
            (aCorriger.length ? (
              <div className="rounded-lg border border-warn bg-warn-bg px-4 py-3 text-[length:var(--text-sm)]">
                <p className="m-0 font-semibold">À corriger avant la validation (le brouillon peut être enregistré tel quel) :</p>
                <ul className="m-0 mt-1 pl-5">
                  {aCorriger.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="hint m-0">Pièce équilibrée : prête pour la validation.</p>
            ))}
          {actions?.pourquoiPasValider && <p className="hint m-0 mt-2">{actions.pourquoiPasValider}</p>}
        </div>
        {erreurs.length > 0 && (
          <div role="alert" className="error mt-3">
            <ul className="m-0 pl-5">
              {erreurs.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="row end mt-4">
          {modifiable && piece && actions?.supprimer !== false && (
            <button type="button" className="secondary" onClick={() => setSuppression(true)} disabled={busy}>
              Supprimer le brouillon
            </button>
          )}
          {modifiable && (
            <button type="button" className="secondary" onClick={onClose}>
              Annuler
            </button>
          )}
          {piece && duplicable(piece, peutSaisir) && choix.length > 0 && (
            <button type="button" className="secondary" onClick={() => onDupliquer(saisieDupliquee(piece, journaux, aujourdhui()))} disabled={busy}>
              Dupliquer
            </button>
          )}
          {actions?.contrepasser && (
            <button type="button" className="secondary" onClick={() => setContrepassation({ datePiece: aujourdhui(), libelle: '' })} disabled={busy}>
              Contrepasser
            </button>
          )}
          {actions?.corriger && (
            <button type="button" onClick={() => setCorrection({ datePiece: aujourdhui() })} disabled={busy}>
              Corriger la pièce
            </button>
          )}
          {modifiable && (
            <button type="submit" className={actions?.valider ? 'secondary' : undefined} disabled={busy}>
              Enregistrer le brouillon
            </button>
          )}
          {actions?.valider && (
            <button
              type="button"
              onClick={() => setValidation(true)}
              disabled={busy || modifiee}
              title={modifiee ? 'Enregistrez d’abord vos modifications' : undefined}
            >
              Valider la pièce
            </button>
          )}
        </div>
      </form>
      {validation && (
        <ConfirmDialog
          title="Valider cette pièce ?"
          confirmLabel="Valider"
          busy={busy}
          onCancel={() => setValidation(false)}
          onConfirm={() => void executer(onValider, 'La pièce n’a pas pu être validée.')}
        >
          Elle reçoit son numéro définitif dans le journal et ne se modifie plus : une erreur se corrigera par contrepassation. La validation est tracée à votre
          nom.
        </ConfirmDialog>
      )}
      {contrepassation && (
        <Modal title={`Contrepasser la pièce ${piece?.numero ?? ''}`} onClose={() => setContrepassation(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void executer(() => onContrepasser(contrepassation.datePiece, contrepassation.libelle.trim() || undefined), 'La contrepassation a échoué.');
            }}
          >
            <p className="hint mt-0">
              Un brouillon inverse est créé dans le même journal : mêmes comptes, débit et crédit échangés. Il se valide ensuite par une autre personne que
              vous.
            </p>
            <label>
              Date de la contrepassation
              <input
                type="date"
                value={contrepassation.datePiece}
                onChange={(e) => setContrepassation({ ...contrepassation, datePiece: e.target.value })}
                required
              />
            </label>
            <label>
              Libellé (facultatif)
              <input
                value={contrepassation.libelle}
                maxLength={300}
                placeholder={`Contrepassation de ${piece?.numero ?? ''}`}
                onChange={(e) => setContrepassation({ ...contrepassation, libelle: e.target.value })}
              />
            </label>
            {erreurs.length > 0 && (
              <p role="alert" className="error">
                {erreurs.join(' ')}
              </p>
            )}
            <div className="row end mt-4">
              <button type="button" className="secondary" onClick={() => setContrepassation(null)}>
                Annuler
              </button>
              <button type="submit" disabled={busy}>
                Créer le brouillon de contrepassation
              </button>
            </div>
          </form>
        </Modal>
      )}
      {correction && (
        <Modal title={`Corriger la pièce ${piece?.numero ?? ''}`} onClose={() => setCorrection(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void executer(() => onCorriger(correction.datePiece), 'La correction n’a pas pu être préparée.');
            }}
          >
            <p className="hint mt-0">
              Une pièce validée ne se modifie pas. Deux brouillons sont créés à cette date : la contrepassation, qui annule la pièce, et la pièce corrigée,
              préremplie avec ses lignes, que vous modifiez ensuite. Les deux se valident par une autre personne que vous.
            </p>
            <label>
              Date de la correction
              <input type="date" value={correction.datePiece} onChange={(e) => setCorrection({ datePiece: e.target.value })} required />
            </label>
            {erreurs.length > 0 && (
              <p role="alert" className="error">
                {erreurs.join(' ')}
              </p>
            )}
            <div className="row end mt-4">
              <button type="button" className="secondary" onClick={() => setCorrection(null)}>
                Annuler
              </button>
              <button type="submit" disabled={busy}>
                Préparer la correction
              </button>
            </div>
          </form>
        </Modal>
      )}
      {suppression && (
        <ConfirmDialog
          title="Supprimer ce brouillon ?"
          confirmLabel="Supprimer"
          busy={busy}
          onCancel={() => setSuppression(false)}
          onConfirm={() => {
            setBusy(true);
            onDelete().catch((error: unknown) => {
              setErreurs([message(error, 'Le brouillon n’a pas pu être supprimé.')]);
              setSuppression(false);
              setBusy(false);
            });
          }}
        >
          Le brouillon n’a pas de numéro : sa suppression ne laisse aucun trou dans la numérotation. Elle est tracée dans le journal d’audit.
        </ConfirmDialog>
      )}
    </Modal>
  );
}

/** Sous le libellé d'une ligne de taxe : le code, le calcul attendu et, si la pièce se modifie, le retrait de la taxe (la ligne reste). */
function TaxeDeLaLigne({ taxe, taux, onRetirer }: { taxe: TaxeSaisie; taux: string | null; onRetirer?: () => void }) {
  const attendu = taux === null ? null : montantTaxe(taxe.base, taux);
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-[length:var(--text-sm)]">
      <Badge tone="neutral">Taxe {taxe.code}</Badge>
      <span className="text-ink-2">
        {taux === null || attendu === null ? 'aucun taux à cette date' : `${taux} % sur ${montant(taxe.base)} F = ${montant(attendu)} F`}
      </span>
      {onRetirer && (
        <button type="button" className="secondary" onClick={onRetirer}>
          Retirer la taxe
        </button>
      )}
    </div>
  );
}
