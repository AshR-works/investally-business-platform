'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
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
  actionsPossibles,
  anomalies,
  baseSuggeree,
  bilan,
  comptesDuCode,
  type Cote,
  coteParDefaut,
  contrepasserPiece,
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
  const [dossierId, setDossierId] = useState('');
  const [journaux, setJournaux] = useState<Journal[]>([]);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [pieces, setPieces] = useState<PieceResume[]>([]);
  const [filtre, setFiltre] = useState({ journal: '', mois: '', statut: '' });
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [edition, setEdition] = useState<{ piece: PieceDetail | null } | null>(null);
  const peutSaisir = can(profile, DROIT_SAISIR);
  const peutValider = can(profile, DROIT_VALIDER);
  /** « Ajouter une taxe » demande aussi de lire les codes de taxe (R1e-2b, D120). */
  const peutTaxer = can(profile, DROIT_TAXES);

  useEffect(() => {
    lireDossiers()
      .then((liste) => {
        setDossiers(liste);
        setDossierId(liste[0]?.id ?? '');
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
      // assez large pour « BQ1-2026-000001 » et la pastille « Contrepassation » sans déborder sur le libellé
      min: 11,
      cell: (p) => (
        <span className="inline-flex flex-wrap items-center gap-1">
          {p.numero ?? <Badge tone="neutral">Brouillon</Badge>}
          {p.estContrepassation && <Badge tone="info">Contrepassation</Badge>}
          {p.contrepassee && <Badge tone="warn">Contrepassée</Badge>}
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
          </Toolbar>
          <Toolbar>
            <p className="m-0 text-[length:var(--text-sm)] font-semibold" aria-live="polite">
              {chargement ? 'Chargement…' : `${pieces.length} pièce${pieces.length > 1 ? 's' : ''}`}
            </p>
            {dossiers.length > 1 && (
              <label className="m-0 flex items-center gap-2 text-[length:var(--text-sm)] font-normal">
                Dossier
                <select value={dossierId} onChange={(e) => setDossierId(e.target.value)} style={{ width: 'auto', marginTop: 0 }}>
                  {dossiers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.raisonSociale}
                    </option>
                  ))}
                </select>
              </label>
            )}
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
      {edition && (
        <PieceDialog
          key={edition.piece?.id ?? 'nouvelle'}
          piece={edition.piece}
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

/** Fenêtre de saisie d'une pièce : en-tête, lignes, totaux en direct et anomalies avant la validation. En lecture seule si validée. */
function PieceDialog({
  piece,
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
}: {
  piece: PieceDetail | null;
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
}) {
  const choix = journauxDeSaisie(journaux);
  const [s, setS] = useState<Saisie>(() => saisieDe(piece, choix[0]?.id ?? '', aujourdhui()));
  const [busy, setBusy] = useState(false);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [suppression, setSuppression] = useState(false);
  const [validation, setValidation] = useState(false);
  const [contrepassation, setContrepassation] = useState<{ datePiece: string; libelle: string } | null>(null);
  const [initiale] = useState(() => JSON.stringify(saisieDe(piece, choix[0]?.id ?? '', aujourdhui())));
  /** Une modification non enregistrée empêche la validation : on valide ce qui est enregistré, pas ce qui est à l'écran. */
  const modifiee = JSON.stringify(s) !== initiale;
  /** Une contrepassation garde le journal et les lignes de la pièce d'origine. */
  const lignesFigees = !!piece?.pieceContrepassee;
  /** Taxe sur les lignes (R1e-2b) : codes du dossier avec leur taux à la date de la pièce ; jamais sur une contrepassation (taux d'origine). */
  const taxable = peutTaxer && modifiable && !lignesFigees;
  const [codes, setCodes] = useState<CodeTaxe[] | null>(null);
  const [ajoutTaxe, setAjoutTaxe] = useState<{ codeId: string; base: string; cote: Cote; compte: string; erreur: string | null } | null>(null);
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
  const retirerTaxe = (i: number) => setS((x) => ({ ...x, lignes: x.lignes.map((l, k) => (k === i ? { ...l, taxe: null } : l)) }));

  const codeChoisi = ajoutTaxe ? proposables.find((c) => c.id === ajoutTaxe.codeId) : undefined;
  const ouvrirTaxe = () => {
    const premier = proposables[0];
    if (!premier) return;
    const base = baseSuggeree(s.lignes, comptes);
    setAjoutTaxe({ codeId: premier.id, base: base ? String(base) : '', cote: coteParDefaut(premier.sens), compte: premier.compteTaxe.numero, erreur: null });
  };
  const choisirCode = (id: string) => {
    const code = proposables.find((c) => c.id === id);
    if (code && ajoutTaxe) setAjoutTaxe({ ...ajoutTaxe, codeId: id, cote: coteParDefaut(code.sens), compte: code.compteTaxe.numero, erreur: null });
  };
  const ajouterTaxe = () => {
    if (!ajoutTaxe || !codeChoisi) return;
    const r = lignesDeTaxe(codeChoisi, lireMontant(ajoutTaxe.base) ?? NaN, ajoutTaxe.cote, ajoutTaxe.compte, comptesActifs);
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
  const baseLue = ajoutTaxe ? lireMontant(ajoutTaxe.base) : null;
  const taxeCalculee = codeChoisi?.tauxEnVigueur && baseLue ? montantTaxe(baseLue, codeChoisi.tauxEnVigueur) : null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const r = corpsDeSaisie(s);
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
      <form onSubmit={submit}>
        {piece && (piece.statut === 'VALIDEE' || piece.pieceContrepassee || piece.contrepassation) && (
          <ul className="hint m-0 mb-3 list-none p-0">
            {piece.statut === 'VALIDEE' && piece.valideLe && (
              <li>
                Pièce validée le {dateCourte(piece.valideLe.slice(0, 10))} sous le numéro <strong>{piece.numero}</strong> : elle ne se modifie plus ; une erreur
                se corrige par contrepassation.
              </li>
            )}
            {piece.pieceContrepassee && <li>Contrepassation de la pièce {piece.pieceContrepassee.numero} : journal et lignes figés.</li>}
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
                  <td>
                    <select
                      aria-label={`Compte de la ligne ${i + 1}`}
                      disabled={lignesFigees}
                      value={l.compteId}
                      onChange={(e) => majLigne(i, 'compteId', e.target.value)}
                    >
                      <option value="">Choisir…</option>
                      {comptesActifs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.numero} — {c.libelle}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      aria-label={`Libellé de la ligne ${i + 1}`}
                      value={l.libelle}
                      maxLength={300}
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
                      disabled={lignesFigees}
                      inputMode="numeric"
                      className="text-right"
                      value={l.debit}
                      onChange={(e) => majLigne(i, 'debit', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`Crédit de la ligne ${i + 1}`}
                      disabled={lignesFigees}
                      inputMode="numeric"
                      className="text-right"
                      value={l.credit}
                      onChange={(e) => majLigne(i, 'credit', e.target.value)}
                    />
                  </td>
                  <td>
                    {modifiable && !lignesFigees && (
                      <button
                        type="button"
                        className="secondary"
                        aria-label={`Retirer la ligne ${i + 1}`}
                        onClick={() => setS((x) => ({ ...x, lignes: x.lignes.filter((_, k) => k !== i) }))}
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
          {modifiable && !lignesFigees && (
            <div className="row mt-2 gap-2">
              <button type="button" className="secondary" onClick={() => setS((x) => ({ ...x, lignes: [...x.lignes, ligneVide()] }))}>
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
                <label>
                  Base hors taxe (F)
                  <input
                    inputMode="numeric"
                    className="text-right"
                    value={ajoutTaxe.base}
                    onChange={(e) => setAjoutTaxe({ ...ajoutTaxe, base: e.target.value, erreur: null })}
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
                {taxeCalculee === null ? 'saisissez la base' : `taxe ${montant(taxeCalculee)} F, arrondie au franc`}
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
          {modifiable && piece && (
            <button type="button" className="secondary" onClick={() => setSuppression(true)} disabled={busy}>
              Supprimer le brouillon
            </button>
          )}
          <button type="button" className="secondary" onClick={onClose}>
            {modifiable ? 'Annuler' : 'Fermer'}
          </button>
          {actions?.contrepasser && (
            <button type="button" className="secondary" onClick={() => setContrepassation({ datePiece: aujourdhui(), libelle: '' })} disabled={busy}>
              Contrepasser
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
