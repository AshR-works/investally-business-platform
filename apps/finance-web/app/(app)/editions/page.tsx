'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { QuickFilters, Toolbar } from '@investally/ui/components/data/toolbar';
import { ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { can } from '@investally/ui/lib/permissions';
import { type Journal, lireJournaux, montant } from '../../../lib/ecritures';
import {
  type Balance,
  DROIT_EXPORTER,
  EDITIONS,
  exporterEdition,
  FORMATS,
  type FormatExport,
  type FiltreEdition,
  type GrandLivre,
  type JournalEdition,
  lireEdition,
  LONGUEURS_RACINE,
  NIVEAUX,
  type NiveauBalance,
  phrasePortee,
  type NomEdition,
  periodeParDefaut,
  soldeSigne,
} from '../../../lib/editions';
import { dateCourte, type Exercice, lireExercices } from '../../../lib/exercices';
import { type Dossier, lireDossiers } from '../../../lib/plan-comptable';
import { useSociete } from '../../../components/societe-context';

const message = (error: unknown, defaut: string): string => (error instanceof ApiError && error.status !== 500 && error.message ? error.message : defaut);
const aujourdhui = (): string => new Date().toISOString().slice(0, 10);
const CLASSES = [{ value: '', label: 'Toutes' }, ...['1', '2', '3', '4', '5', '6', '7', '8'].map((c) => ({ value: c, label: `Classe ${c}` }))];

type Resultat = { nom: 'balance'; donnees: Balance } | { nom: 'grand-livre'; donnees: GrandLivre } | { nom: 'journal'; donnees: JournalEdition };

/**
 * Éditions comptables (R1d, FIN-EDI-01 et 03) : balance générale, grand livre et journal d'une période, sur les pièces validées ;
 * édition provisoire avec les brouillons sur demande (RAF-2, D128), annoncée comme telle à l'écran, à l'impression et dans les exports.
 * Export CSV pour les détenteurs du droit d'export (tracé par le serveur) ; impression par le navigateur, qui propose aussi le PDF.
 */
export default function Editions() {
  const { profile } = useAuth();
  const peutExporter = can(profile, DROIT_EXPORTER);
  const [dossiers, setDossiers] = useState<Dossier[] | null>(null);
  const { dossierId } = useSociete();
  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [journaux, setJournaux] = useState<Journal[]>([]);
  const [nom, setNom] = useState<NomEdition>('balance');
  const [filtre, setFiltre] = useState<FiltreEdition>({ exercice: '', du: '', au: '' });
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [annonce, setAnnonce] = useState<string | null>(null);

  useEffect(() => {
    lireDossiers()
      .then((liste) => {
        setDossiers(liste);
      })
      .catch((error: unknown) => setErreur(message(error, 'Les dossiers ne peuvent pas être chargés.')));
  }, []);

  useEffect(() => {
    if (!dossierId) return;
    Promise.all([lireExercices(dossierId), lireJournaux(dossierId)])
      .then(([e, j]) => {
        setExercices(e);
        setJournaux(j);
        const courant = e.find((x) => x.statut === 'OUVERT' && x.debut <= aujourdhui() && aujourdhui() <= x.fin) ?? e[e.length - 1];
        if (courant) setFiltre({ exercice: courant.id, ...periodeParDefaut(courant, aujourdhui()) });
      })
      .catch((error: unknown) => setErreur(message(error, 'Les exercices ne peuvent pas être chargés.')));
  }, [dossierId]);

  async function afficher(event?: FormEvent) {
    event?.preventDefault();
    if (!dossierId || !filtre.exercice) return;
    setBusy(true);
    setAnnonce(null);
    try {
      const donnees = await lireEdition<Balance & GrandLivre & JournalEdition>(dossierId, nom, filtre);
      setResultat({ nom, donnees } as Resultat);
      setErreur(null);
    } catch (error) {
      setResultat(null);
      setErreur(message(error, 'L’édition ne peut pas être calculée.'));
    } finally {
      setBusy(false);
    }
  }

  async function exporter(format: FormatExport) {
    setBusy(true);
    try {
      const fichier = await exporterEdition(dossierId, nom, filtre, format);
      setAnnonce(`Export enregistré : ${fichier}. Il est tracé dans le journal d’audit.`);
      setErreur(null);
    } catch (error) {
      setErreur(message(error, 'L’export a échoué.'));
    } finally {
      setBusy(false);
    }
  }

  function imprimer() {
    document.body.dataset.print = 'edition';
    const fin = () => {
      delete document.body.dataset.print;
      window.removeEventListener('afterprint', fin);
    };
    window.addEventListener('afterprint', fin);
    window.print();
  }

  const exercice = exercices.find((e) => e.id === filtre.exercice);
  const titre = EDITIONS.find((e) => e.value === (resultat?.nom ?? nom))!.label;
  const dossier = dossiers?.find((d) => d.id === dossierId);
  /** Portée lue dans la réponse, pas dans le formulaire : décocher la case après l'affichage ne change pas ce qui est montré. */
  const provisoire = !!resultat?.donnees.provisoire;
  const titreAffiche = provisoire ? `${titre} provisoire` : titre;
  const portee = resultat ? phrasePortee(resultat.donnees) : null;

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Éditions"
        description="Balance générale, grand livre et journal d’une période, sur les pièces validées. Cochez « Inclure les brouillons » pour une édition provisoire."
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
      {dossiers && dossiers.length > 0 && (
        <Card>
          <form onSubmit={afficher} className="pas-imprime">
            <Toolbar>
              <QuickFilters
                label="Édition"
                value={nom}
                options={[...EDITIONS]}
                onChange={(v) => {
                  setNom(v as NomEdition);
                  setResultat(null);
                }}
              />
            </Toolbar>
            <div className="px-4 py-3">
              <div className="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] items-end gap-3">
                <label>
                  Exercice
                  <select
                    value={filtre.exercice}
                    onChange={(e) => {
                      const choisi = exercices.find((x) => x.id === e.target.value);
                      if (choisi) setFiltre({ ...filtre, exercice: choisi.id, ...periodeParDefaut(choisi, aujourdhui()) });
                    }}
                  >
                    {exercices.map((e) => (
                      <option key={e.id} value={e.id}>
                        {dateCourte(e.debut)} au {dateCourte(e.fin)}
                        {e.statut === 'CLOS' ? ' (clos)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Du
                  <input
                    type="date"
                    value={filtre.du}
                    min={exercice?.debut}
                    max={exercice?.fin}
                    onChange={(e) => setFiltre({ ...filtre, du: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Au
                  <input
                    type="date"
                    value={filtre.au}
                    min={exercice?.debut}
                    max={exercice?.fin}
                    onChange={(e) => setFiltre({ ...filtre, au: e.target.value })}
                    required
                  />
                </label>
                {nom === 'balance' && (
                  <>
                    <label>
                      Classe
                      <select value={filtre.classe ?? ''} onChange={(e) => setFiltre({ ...filtre, classe: e.target.value || undefined })}>
                        {CLASSES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Niveau de détail
                      <select
                        value={filtre.niveau ?? 'comptes'}
                        onChange={(e) => setFiltre({ ...filtre, niveau: e.target.value as NiveauBalance, longueurRacine: undefined })}
                      >
                        {NIVEAUX.map((n) => (
                          <option key={n.value} value={n.value}>
                            {n.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {filtre.niveau === 'regroupee' && (
                      <label>
                        Racine de
                        <select value={filtre.longueurRacine ?? '2'} onChange={(e) => setFiltre({ ...filtre, longueurRacine: e.target.value })}>
                          {LONGUEURS_RACINE.map((n) => (
                            <option key={n} value={n}>
                              {n} chiffres
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </>
                )}
                {nom === 'grand-livre' && (
                  <>
                    <label>
                      Racine
                      <input
                        inputMode="numeric"
                        pattern="\d{1,10}"
                        placeholder="ex. 401"
                        aria-describedby="aide-racine"
                        value={filtre.racine ?? ''}
                        onChange={(e) => setFiltre({ ...filtre, racine: e.target.value || undefined })}
                      />
                    </label>
                    <label>
                      Du compte
                      <input
                        inputMode="numeric"
                        pattern="\d{1,10}"
                        placeholder="ex. 5"
                        disabled={!!filtre.racine}
                        value={filtre.compteDe ?? ''}
                        onChange={(e) => setFiltre({ ...filtre, compteDe: e.target.value || undefined })}
                      />
                    </label>
                    <label>
                      Au compte
                      <input
                        inputMode="numeric"
                        pattern="\d{1,10}"
                        placeholder="ex. 59"
                        disabled={!!filtre.racine}
                        value={filtre.compteA ?? ''}
                        onChange={(e) => setFiltre({ ...filtre, compteA: e.target.value || undefined })}
                      />
                    </label>
                  </>
                )}
                {nom === 'journal' && (
                  <label>
                    Journal
                    <select value={filtre.journal ?? ''} onChange={(e) => setFiltre({ ...filtre, journal: e.target.value || undefined })}>
                      <option value="">Tous</option>
                      {journaux.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.code} — {j.libelle}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              {nom === 'grand-livre' && (
                <p id="aide-racine" className="hint mt-2">
                  Une racine (401) donne tous les comptes qui commencent par ces chiffres, avec leur total ; elle remplace la plage de comptes.
                </p>
              )}
              {nom === 'balance' && (
                <label className="row m-0 mt-3 font-normal">
                  <input
                    type="checkbox"
                    checked={!!filtre.sansMouvement}
                    onChange={(e) => setFiltre({ ...filtre, sansMouvement: e.target.checked || undefined })}
                  />
                  Comptes sans mouvement (comptes actifs du plan, à zéro)
                </label>
              )}
              <label className="row m-0 mt-3 font-normal">
                <input type="checkbox" checked={!!filtre.provisoire} onChange={(e) => setFiltre({ ...filtre, provisoire: e.target.checked || undefined })} />
                Inclure les brouillons (édition provisoire)
              </label>
              <div className="row mt-3 gap-2">
                <button type="submit" disabled={busy || !filtre.exercice}>
                  Afficher
                </button>
                {resultat && (
                  <>
                    {peutExporter &&
                      FORMATS.map((f) => (
                        <button key={f.value} type="button" className="secondary" onClick={() => void exporter(f.value)} disabled={busy}>
                          Exporter en {f.label}
                        </button>
                      ))}
                    <button type="button" className="secondary" onClick={imprimer}>
                      Imprimer
                    </button>
                  </>
                )}
              </div>
            </div>
          </form>
          <div aria-live="polite" className="sr-only">
            {busy ? 'Calcul en cours…' : ''}
          </div>
          {resultat && (
            <section className="edition-imprimable px-4 pb-4 pt-1" aria-label={titreAffiche}>
              <h2 className="m-0 text-[length:var(--text-lg)]">{titreAffiche}</h2>
              <p className="hint mt-1">
                {dossier?.raisonSociale} · du {dateCourte(filtre.du)} au {dateCourte(filtre.au)} ·{' '}
                {provisoire ? 'pièces validées et brouillons' : 'pièces validées'} · montants en {dossier?.devise ?? 'XAF'}
              </p>
              {portee &&
                (provisoire ? (
                  <p role="note" className="error mt-2 font-semibold">
                    {portee}
                  </p>
                ) : (
                  <p className="hint mt-1">{portee}</p>
                ))}
              {resultat.nom === 'balance' && <TableBalance b={resultat.donnees} />}
              {resultat.nom === 'grand-livre' && <TableGrandLivre g={resultat.donnees} />}
              {resultat.nom === 'journal' && <TableJournal j={resultat.donnees} />}
            </section>
          )}
        </Card>
      )}
    </>
  );
}

const num = 'text-right tabular-nums whitespace-nowrap';

function Equilibre({ ok, quoi, provisoire }: { ok: boolean; quoi: string; provisoire?: boolean }) {
  return ok ? (
    <Badge tone="ok">{quoi} équilibré(e)</Badge>
  ) : (
    <p role="alert" className="error">
      {quoi} déséquilibré(e) :{' '}
      {provisoire ? 'un brouillon au moins n’est pas équilibré ; il ne pourra pas être validé en l’état.' : 'contrôlez l’intégrité du dossier.'}
    </p>
  );
}

/** Numéro d'une pièce dans une édition : « Brouillon » pour une pièce non validée (édition provisoire). */
function NumeroPiece({ numero, brouillon }: { numero: string; brouillon?: boolean }) {
  return brouillon ? <Badge tone="neutral">Brouillon</Badge> : <>{numero}</>;
}

function TableBalance({ b }: { b: Balance }) {
  if (!b.lignes.length) return <p className="hint">{b.sansMouvement ? 'Aucun compte sur ce périmètre.' : 'Aucun compte mouvementé sur cette période.'}</p>;
  const t = b.totaux;
  return (
    <>
      <Equilibre ok={b.equilibree} quoi="Balance" provisoire={b.provisoire} />
      <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Balance générale, tableau défilant">
        <table className="w-full text-[length:var(--text-sm)]">
          <caption className="sr-only">Balance générale</caption>
          <thead>
            <tr>
              <th scope="col">Compte</th>
              <th scope="col">Intitulé</th>
              <th scope="col" className={num}>
                Antérieur débit
              </th>
              <th scope="col" className={num}>
                Antérieur crédit
              </th>
              <th scope="col" className={num}>
                Période débit
              </th>
              <th scope="col" className={num}>
                Période crédit
              </th>
              <th scope="col" className={num}>
                Solde débiteur
              </th>
              <th scope="col" className={num}>
                Solde créditeur
              </th>
            </tr>
          </thead>
          <tbody>
            {b.lignes.map((l) => (
              <tr key={`${l.genre ?? 'compte'}-${l.numero}`} className={l.genre === 'sous-total' ? 'font-semibold' : undefined}>
                <th scope="row" className={l.genre === 'sous-total' ? undefined : 'font-normal'}>
                  {l.numero}
                </th>
                <td>{l.libelle}</td>
                <td className={num}>{montant(l.anterieur.debit)}</td>
                <td className={num}>{montant(l.anterieur.credit)}</td>
                <td className={num}>{montant(l.periode.debit)}</td>
                <td className={num}>{montant(l.periode.credit)}</td>
                <td className={num}>{l.soldeDebiteur ? montant(l.soldeDebiteur) : ''}</td>
                <td className={num}>{l.soldeCrediteur ? montant(l.soldeCrediteur) : ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="font-semibold">
            <tr>
              <th scope="row" colSpan={2} className="text-left">
                Total général
              </th>
              <td className={num}>{montant(t.anterieur.debit)}</td>
              <td className={num}>{montant(t.anterieur.credit)}</td>
              <td className={num}>{montant(t.periode.debit)}</td>
              <td className={num}>{montant(t.periode.credit)}</td>
              <td className={num}>{montant(t.soldesDebiteurs)}</td>
              <td className={num}>{montant(t.soldesCrediteurs)}</td>
            </tr>
            <tr>
              <th scope="row" colSpan={6} className="text-left">
                Solde net
              </th>
              <td className={num} colSpan={2}>
                {soldeSigne(t.soldeNet, montant)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}

function TableGrandLivre({ g }: { g: GrandLivre }) {
  if (!g.comptes.length) return <p className="hint">Aucun mouvement sur ces comptes.</p>;
  return (
    <>
      {g.comptes.map((c) => (
        <div key={c.numero} className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label={`Compte ${c.numero}, tableau défilant`}>
          <table className="w-full text-[length:var(--text-sm)]">
            <caption className="text-left font-semibold">
              {c.numero} — {c.libelle}
            </caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Pièce</th>
                <th scope="col">Libellé</th>
                <th scope="col" className={num}>
                  Débit
                </th>
                <th scope="col" className={num}>
                  Crédit
                </th>
                <th scope="col" className={num}>
                  Solde
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={3}>Report des mouvements antérieurs</td>
                <td className={num}>{montant(c.report.debit)}</td>
                <td className={num}>{montant(c.report.credit)}</td>
                <td className={num}>{soldeSigne(c.report.debit - c.report.credit, montant)}</td>
              </tr>
              {c.lignes.map((l, i) => (
                <tr key={`${l.numeroPiece}-${i}`}>
                  <td className="whitespace-nowrap">{dateCourte(l.datePiece)}</td>
                  <td className="whitespace-nowrap">
                    <NumeroPiece numero={l.numeroPiece} brouillon={l.brouillon} />
                  </td>
                  <td>{l.libelle}</td>
                  <td className={num}>{l.debit ? montant(l.debit) : ''}</td>
                  <td className={num}>{l.credit ? montant(l.credit) : ''}</td>
                  <td className={num}>{soldeSigne(l.solde, montant)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="font-semibold">
              <tr>
                <th scope="row" colSpan={3} className="text-left">
                  Total de la période
                </th>
                <td className={num}>{montant(c.totalPeriode.debit)}</td>
                <td className={num}>{montant(c.totalPeriode.credit)}</td>
                <td className={num}>{soldeSigne(c.soldeFinal.debiteur - c.soldeFinal.crediteur, montant)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      ))}
      {g.racine ? (
        <p className="mt-3 font-semibold">
          Total de la racine {g.racine.racine}
          {g.racine.intitule ? ` (${g.racine.intitule})` : ''} : report débit {montant(g.racine.report.debit)}, crédit {montant(g.racine.report.credit)} ;
          période débit {montant(g.racine.totalPeriode.debit)}, crédit {montant(g.racine.totalPeriode.credit)} ; solde{' '}
          {soldeSigne(g.racine.soldeFinal.debiteur - g.racine.soldeFinal.crediteur, montant)}.
        </p>
      ) : (
        <p className="mt-3 font-semibold">
          Total de la période, tous comptes : débit {montant(g.totalPeriode.debit)}, crédit {montant(g.totalPeriode.credit)}.
        </p>
      )}
    </>
  );
}

function TableJournal({ j }: { j: JournalEdition }) {
  if (!j.pieces.length) return <p className="hint">{j.provisoire ? 'Aucune pièce sur cette période.' : 'Aucune pièce validée sur cette période.'}</p>;
  return (
    <>
      <Equilibre ok={j.equilibre} quoi="Journal" provisoire={j.provisoire} />
      <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Journal, tableau défilant">
        <table className="w-full text-[length:var(--text-sm)]">
          <caption className="sr-only">{j.provisoire ? 'Journal provisoire : pièces validées et brouillons' : 'Journal des pièces validées'}</caption>
          <thead>
            <tr>
              <th scope="col">Pièce</th>
              <th scope="col">Date</th>
              <th scope="col">Compte</th>
              <th scope="col">Libellé</th>
              <th scope="col" className={num}>
                Débit
              </th>
              <th scope="col" className={num}>
                Crédit
              </th>
            </tr>
          </thead>
          {j.pieces.map((p) => (
            <tbody key={p.id ?? p.numero}>
              <tr className="font-semibold">
                <th scope="rowgroup" className="whitespace-nowrap text-left">
                  <NumeroPiece numero={p.numero} brouillon={p.brouillon} />
                </th>
                <td className="whitespace-nowrap">{dateCourte(p.datePiece)}</td>
                <td colSpan={4}>{p.libelle}</td>
              </tr>
              {p.lignes.map((l, i) => (
                <tr key={i}>
                  <td />
                  <td />
                  <td className="whitespace-nowrap">{l.compteNumero}</td>
                  <td>{l.libelle ?? l.compteLibelle}</td>
                  <td className={num}>{l.debit ? montant(l.debit) : ''}</td>
                  <td className={num}>{l.credit ? montant(l.credit) : ''}</td>
                </tr>
              ))}
            </tbody>
          ))}
          <tfoot className="font-semibold">
            {j.parJournal.map((x) => (
              <tr key={x.journal}>
                <th scope="row" colSpan={4} className="text-left">
                  Total du journal {x.journal} ({x.pieces} pièce{x.pieces > 1 ? 's' : ''})
                </th>
                <td className={num}>{montant(x.total.debit)}</td>
                <td className={num}>{montant(x.total.credit)}</td>
              </tr>
            ))}
            <tr>
              <th scope="row" colSpan={4} className="text-left">
                Total général
              </th>
              <td className={num}>{montant(j.total.debit)}</td>
              <td className={num}>{montant(j.total.credit)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
