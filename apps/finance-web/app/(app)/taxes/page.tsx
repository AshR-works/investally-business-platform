'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { type Column, DataTable } from '@investally/ui/components/data/data-table';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { QuickFilters, SearchField, Toolbar } from '@investally/ui/components/data/toolbar';
import { ConfirmDialog } from '@investally/ui/components/confirm-dialog';
import { Modal } from '@investally/ui/components/modal';
import { useAuth } from '@investally/ui/lib/auth-context';
import { can } from '@investally/ui/lib/permissions';
import { dateCourte } from '../../../lib/exercices';
import { type Compte, type Dossier, lireComptes, lireDossiers } from '../../../lib/plan-comptable';
import {
  ajouterVersionTaxe,
  aujourdhui,
  changerEtatCode,
  type CodeTaxe,
  corpsNouveauCode,
  corpsVersion,
  creerCodeTaxe,
  dateValide,
  decomposition,
  DROIT_TENIR_TAXES,
  erreurTaxes,
  type Exigibilite,
  FILTRES_SENS,
  filtrerTaxes,
  LIBELLES_EXIGIBILITE,
  LIBELLES_SENS,
  lireTaxes,
  lireTolerance,
  lireToleranceSaisie,
  messageTenue,
  nouveauCodeVide,
  periode,
  reglerTolerance,
  type SaisieNouveauCode,
  type SaisieVersion,
  type Sens,
  tauxAffiche,
  TOLERANCE_MAX,
  versionEnVigueur,
  versionVide,
} from '../../../lib/taxes';

const compte = (c: { numero: string; libelle: string } | null): string => (c ? `${c.numero} ${c.libelle}` : '—');

/**
 * Codes de taxe d'un dossier : consultation (R1e-1b, D118 option B) avec filtre par sens, recherche, taux en vigueur à une date et
 * détail des versions datées ; tenue par le responsable financier (R1e-3, D118 option C, D121) : nouveau code, nouveau taux daté,
 * désactivation et réactivation, réglage de la tolérance de la taxe (D122). Rien ne se supprime ; chaque action est auditée.
 */
export default function Taxes() {
  const { profile } = useAuth();
  const peutTenir = can(profile, DROIT_TENIR_TAXES);
  const [dossiers, setDossiers] = useState<Dossier[] | null>(null);
  const [dossierId, setDossierId] = useState('');
  const [date, setDate] = useState(aujourdhui());
  const [sens, setSens] = useState('');
  const [recherche, setRecherche] = useState('');
  const [codes, setCodes] = useState<CodeTaxe[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [refus, setRefus] = useState(false);
  const [detail, setDetail] = useState<CodeTaxe | null>(null);
  const [creation, setCreation] = useState(false);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [relecture, setRelecture] = useState(0);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [tolerance, setTolerance] = useState<number | null>(null);
  const dateOk = dateValide(date);

  const signaler = (error: unknown) => {
    const { message, refus } = erreurTaxes(error);
    setErreur(message);
    setRefus(refus);
  };

  useEffect(() => {
    let actif = true;
    lireDossiers()
      .then((liste) => {
        if (!actif) return;
        setDossiers(liste);
        setDossierId(liste[0]?.id ?? '');
      })
      .catch((error: unknown) => actif && signaler(error));
    return () => {
      actif = false;
    };
  }, []);

  // Une requête par changement de dossier ou de date ; le filtre et la recherche se font dans le navigateur.
  useEffect(() => {
    if (!dossierId || !dateOk) return;
    let actif = true;
    setChargement(true);
    lireTaxes(dossierId, date)
      .then((liste) => {
        if (!actif) return;
        setCodes(liste);
        setErreur(null);
      })
      .catch((error: unknown) => actif && signaler(error))
      .finally(() => actif && setChargement(false));
    return () => {
      actif = false;
    };
  }, [dossierId, date, dateOk, relecture]);

  // Comptes ouverts à la saisie (actifs, non collectifs, D121 point 4), pour les listes de la tenue seulement.
  useEffect(() => {
    if (!peutTenir || !dossierId) return;
    let actif = true;
    lireComptes(dossierId, {})
      .then((liste) => actif && setComptes(liste.filter((c) => c.actif && !c.collectif)))
      .catch(() => actif && setComptes([]));
    return () => {
      actif = false;
    };
  }, [peutTenir, dossierId]);

  useEffect(() => {
    if (!dossierId) return;
    let actif = true;
    lireTolerance(dossierId)
      .then((t) => actif && setTolerance(t.tolerance))
      .catch(() => actif && setTolerance(null));
    return () => {
      actif = false;
    };
  }, [dossierId]);

  /** Après une action : annonce, liste relue, détail remplacé par le code rendu par l'API. */
  const apres = (texte: string, code?: CodeTaxe) => {
    setAnnonce(texte);
    setRelecture((n) => n + 1);
    if (code) setDetail(code);
  };

  const visibles = useMemo(() => filtrerTaxes(codes, { sens, recherche }), [codes, sens, recherche]);
  const dossier = dossiers?.find((d) => d.id === dossierId);

  const colonnes: Column<CodeTaxe>[] = [
    { id: 'code', header: 'Code', cell: (c) => <span className="font-mono">{c.code}</span>, nowrap: true, min: 8 },
    { id: 'libelle', header: 'Libellé', cell: (c) => c.libelle, weight: 3 },
    { id: 'sens', header: 'Sens', cell: (c) => LIBELLES_SENS[c.sens], nowrap: true, min: 8 },
    {
      id: 'taux',
      header: `Taux au ${dateOk ? dateCourte(date) : '…'}`,
      cell: (c) => (c.tauxEnVigueur === null ? <span className="text-ink-2">{tauxAffiche(null)}</span> : tauxAffiche(c.tauxEnVigueur)),
      align: 'right',
      nowrap: true,
      min: 11,
    },
    { id: 'compte', header: 'Compte de taxe', cell: (c) => <span className="font-mono">{c.compteTaxe.numero}</span>, nowrap: true, min: 7 },
    {
      id: 'etat',
      header: 'État',
      cell: (c) => (c.actif ? <Badge tone="ok">Actif</Badge> : <Badge tone="neutral">Inactif</Badge>),
      nowrap: true,
      min: 7,
    },
    {
      id: 'detail',
      header: 'Détail',
      srOnlyHeader: true,
      min: 7,
      cell: (c) => (
        <button type="button" className="secondary" onClick={() => setDetail(c)} aria-label={`Détail du code ${c.code}`}>
          Détail
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Codes de taxe"
        description={dossier ? `${dossier.raisonSociale} · ${dossier.devise}` : 'Codes de taxe du dossier.'}
        actions={
          peutTenir && dossier && !refus ? (
            <button type="button" onClick={() => setCreation(true)}>
              Nouveau code
            </button>
          ) : undefined
        }
      />
      {peutTenir ? (
        <p className="hint">
          Vous tenez les codes de taxe de ce dossier : créer un code, ajouter un taux daté, désactiver ou réactiver un code, régler la tolérance. Rien ne se
          supprime et un taux enregistré ne se corrige pas : un changement de taux est un nouveau taux daté. Chaque action est tracée dans le journal d’audit et
          soumise à la revue du RCCI.
        </p>
      ) : (
        <p className="hint">
          Consultation seule. Les codes et leurs taux sont tenus par le responsable financier (D118) ; un taux enregistré ne se modifie pas depuis cet écran.
        </p>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {annonce ?? ''}
      </p>
      {annonce && <p className="hint">{annonce}</p>}
      {erreur && (
        <p role="alert" className="error">
          {erreur}
        </p>
      )}
      {dossiers && dossiers.length === 0 && <p className="hint">Aucun dossier comptable n’existe encore.</p>}
      {dossiers && dossiers.length > 0 && !refus && (
        <Card>
          <Toolbar>
            <QuickFilters label="Filtrer par sens" value={sens} options={[...FILTRES_SENS]} onChange={setSens} />
          </Toolbar>
          <Toolbar>
            <p className="m-0 text-[length:var(--text-sm)] font-semibold" aria-live="polite">
              {chargement ? 'Chargement…' : `${visibles.length} code${visibles.length > 1 ? 's' : ''}`}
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
              Taux en vigueur au
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={!dateOk}
                aria-describedby={dateOk ? undefined : 'taxes-date-erreur'}
                style={{ width: 'auto', marginTop: 0 }}
              />
            </label>
            <SearchField label="Rechercher un code (code, libellé ou compte)" onSearch={setRecherche} />
          </Toolbar>
          {!dateOk && (
            <p id="taxes-date-erreur" role="alert" className="error">
              Choisissez une date complète pour lire les taux.
            </p>
          )}
          <DataTable
            caption="Codes de taxe"
            columns={colonnes}
            rows={visibles}
            rowId={(c) => c.id}
            rowLabel={(c) => `${c.code} ${c.libelle}`}
            busy={chargement}
            empty={
              sens || recherche
                ? 'Aucun code ne correspond à ces critères.'
                : 'Aucun code de taxe dans ce dossier : le classeur du RAF n’a pas encore été importé.'
            }
          />
        </Card>
      )}
      {dossier && !refus && tolerance !== null && (
        <Tolerance
          dossierId={dossier.id}
          tolerance={tolerance}
          peutTenir={peutTenir}
          onReglee={(t) => {
            setTolerance(t);
            setAnnonce(t === 0 ? 'Tolérance réglée : aucun écart admis.' : `Tolérance réglée à ${t} F.`);
          }}
        />
      )}
      {detail && dossier && (
        <DetailCode code={detail} date={dateOk ? date : null} dossierId={dossier.id} peutTenir={peutTenir} onChange={apres} onClose={() => setDetail(null)} />
      )}
      {creation && dossier && (
        <NouveauCode
          dossierId={dossier.id}
          comptes={comptes}
          onClose={() => setCreation(false)}
          onCree={(code) => {
            setCreation(false);
            apres(`Code ${code.code} créé.`);
          }}
        />
      )}
    </>
  );
}

/** Erreurs listées et annoncées. */
function Erreurs({ erreurs }: { erreurs: string[] }) {
  if (!erreurs.length) return null;
  return (
    <div role="alert" className="error">
      {erreurs.map((e) => (
        <p key={e} className="m-0">
          {e}
        </p>
      ))}
    </div>
  );
}

/** Champs d'un taux daté : taux simple, ou taux principal et centimes additionnels. */
function ChampsVersion({ v, onChange, legende }: { v: SaisieVersion; onChange: (v: SaisieVersion) => void; legende: string }) {
  return (
    <fieldset className="mt-3 rounded-lg border border-line p-4">
      <legend>{legende}</legend>
      <label className="row">
        <input type="checkbox" checked={v.decompose} onChange={(e) => onChange({ ...v, decompose: e.target.checked })} />
        Taux principal et centimes additionnels
      </label>
      {v.decompose ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Taux principal (%)
            <input inputMode="decimal" autoComplete="off" value={v.tauxPrincipal} onChange={(e) => onChange({ ...v, tauxPrincipal: e.target.value })} />
          </label>
          <label>
            Centimes additionnels (% du principal)
            <input inputMode="decimal" autoComplete="off" value={v.tauxAdditionnel} onChange={(e) => onChange({ ...v, tauxAdditionnel: e.target.value })} />
          </label>
        </div>
      ) : (
        <label>
          Taux (%)
          <input inputMode="decimal" autoComplete="off" value={v.taux} onChange={(e) => onChange({ ...v, taux: e.target.value })} />
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          Valable du
          <input type="date" required value={v.valableDu} onChange={(e) => onChange({ ...v, valableDu: e.target.value })} />
        </label>
        <label>
          Valable au (facultatif)
          <input type="date" value={v.valableAu} onChange={(e) => onChange({ ...v, valableAu: e.target.value })} />
        </label>
      </div>
    </fieldset>
  );
}

const SENS: readonly Sens[] = ['VENTE', 'ACHAT', 'POUR_COMPTE', 'RETENUE'];
const EXIGIBILITES: readonly Exigibilite[] = ['LIVRAISON', 'ENCAISSEMENT', 'DEDOUANEMENT'];

function ChoixCompte({
  label,
  value,
  comptes,
  facultatif,
  onChange,
}: {
  label: string;
  value: string;
  comptes: Compte[];
  facultatif?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} required={!facultatif}>
        <option value="">{facultatif ? 'Aucun' : 'Choisir un compte'}</option>
        {comptes.map((c) => (
          <option key={c.id} value={c.numero}>
            {c.numero} {c.libelle}
          </option>
        ))}
      </select>
    </label>
  );
}

function NouveauCode({ dossierId, comptes, onClose, onCree }: { dossierId: string; comptes: Compte[]; onClose: () => void; onCree: (code: CodeTaxe) => void }) {
  const [s, setS] = useState<SaisieNouveauCode>(nouveauCodeVide());
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const r = corpsNouveauCode(s);
    if (!r.ok) {
      setErreurs(r.erreurs);
      return;
    }
    setBusy(true);
    setErreurs([]);
    try {
      onCree(await creerCodeTaxe(dossierId, r.corps));
    } catch (error) {
      setErreurs([messageTenue(error, 'Le code n’a pas pu être créé. Réessayez dans un instant.')]);
      setBusy(false);
    }
  }

  return (
    <Modal title="Nouveau code de taxe" size="medium" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="hint">
          Seuls les comptes du plan ouverts à la saisie (actifs, non collectifs) sont proposés. Un code créé ne se supprime pas : il se désactive.
        </p>
        <Erreurs erreurs={erreurs} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Code
            <input autoComplete="off" required maxLength={12} value={s.code} onChange={(e) => setS({ ...s, code: e.target.value.toUpperCase() })} />
          </label>
          <label>
            Sens
            <select required value={s.sens} onChange={(e) => setS({ ...s, sens: e.target.value as Sens | '' })}>
              <option value="">Choisir le sens</option>
              {SENS.map((x) => (
                <option key={x} value={x}>
                  {LIBELLES_SENS[x]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Libellé
          <input required maxLength={200} value={s.libelle} onChange={(e) => setS({ ...s, libelle: e.target.value })} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <ChoixCompte label="Compte de taxe" value={s.compteTaxe} comptes={comptes} onChange={(v) => setS({ ...s, compteTaxe: v })} />
          <ChoixCompte
            label={s.sens === 'POUR_COMPTE' ? 'Compte miroir' : 'Compte miroir (facultatif)'}
            value={s.compteMiroir}
            comptes={comptes}
            facultatif={s.sens !== 'POUR_COMPTE'}
            onChange={(v) => setS({ ...s, compteMiroir: v })}
          />
          <ChoixCompte
            label="Compte d’attente (facultatif)"
            value={s.compteAttente}
            comptes={comptes}
            facultatif
            onChange={(v) => setS({ ...s, compteAttente: v })}
          />
          <label>
            Exigibilité
            <select value={s.exigibilite} onChange={(e) => setS({ ...s, exigibilite: e.target.value as Exigibilite | '' })}>
              <option value="">Non précisée</option>
              {EXIGIBILITES.map((x) => (
                <option key={x} value={x}>
                  {LIBELLES_EXIGIBILITE[x]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Rubrique de déclaration (facultatif)
            <input maxLength={30} value={s.rubrique} onChange={(e) => setS({ ...s, rubrique: e.target.value })} />
          </label>
        </div>
        <label className="row">
          <input type="checkbox" checked={s.prixTtc} onChange={(e) => setS({ ...s, prixTtc: e.target.checked })} />
          Prix toutes taxes comprises
        </label>
        <ChampsVersion legende="Premier taux daté" v={s.version} onChange={(version) => setS({ ...s, version })} />
        <div className="row end mt-3">
          <button type="button" className="secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={busy}>
            {busy ? 'Création…' : 'Créer le code'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Tolérance de la taxe du dossier (D122) : lue par tous, réglée par le responsable financier. */
function Tolerance({ dossierId, tolerance, peutTenir, onReglee }: { dossierId: string; tolerance: number; peutTenir: boolean; onReglee: (t: number) => void }) {
  const [valeur, setValeur] = useState(String(tolerance));
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setValeur(String(tolerance)), [tolerance]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const n = lireToleranceSaisie(valeur);
    if (n === null) {
      setErreur(`La tolérance est un nombre entier de francs, de 0 à ${TOLERANCE_MAX}.`);
      return;
    }
    setBusy(true);
    setErreur(null);
    try {
      onReglee((await reglerTolerance(dossierId, n)).tolerance);
    } catch (error) {
      setErreur(messageTenue(error, 'La tolérance n’a pas pu être réglée. Réessayez dans un instant.'));
    } finally {
      setBusy(false);
    }
  }

  const texte = tolerance === 0 ? 'aucun écart admis' : `${tolerance} F d’écart au plus`;
  return (
    <Card className="mt-4">
      <div className="px-4 py-3">
        <h2 className="m-0 text-[length:var(--text-md)] font-semibold">Tolérance de la taxe</h2>
        <p className="hint">
          Écart admis entre le montant d’une ligne de taxe et la base fois le taux, arrondi au franc : <strong>{texte}</strong>. Elle s’applique aux pièces
          validées ensuite ; les pièces déjà validées ne changent pas (D122).
        </p>
        {peutTenir && (
          <form onSubmit={submit} noValidate className="row">
            <label className="m-0 flex items-center gap-2 font-normal">
              Tolérance (F, de 0 à {TOLERANCE_MAX})
              <input
                inputMode="numeric"
                autoComplete="off"
                value={valeur}
                onChange={(e) => setValeur(e.target.value)}
                style={{ width: '6rem', marginTop: 0 }}
              />
            </label>
            <button type="submit" className="secondary" disabled={busy || valeur.trim() === String(tolerance)}>
              {busy ? 'Enregistrement…' : 'Régler la tolérance'}
            </button>
          </form>
        )}
        {erreur && (
          <p role="alert" className="error">
            {erreur}
          </p>
        )}
      </div>
    </Card>
  );
}

function DetailCode({
  code,
  date,
  dossierId,
  peutTenir,
  onChange,
  onClose,
}: {
  code: CodeTaxe;
  date: string | null;
  dossierId: string;
  peutTenir: boolean;
  onChange: (annonce: string, code: CodeTaxe) => void;
  onClose: () => void;
}) {
  const enVigueur = date ? versionEnVigueur(code.versions, date) : undefined;
  const [confirmation, setConfirmation] = useState(false);
  const [version, setVersion] = useState<SaisieVersion | null>(null);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function executer(action: () => Promise<CodeTaxe>, annonce: (c: CodeTaxe) => string, defaut: string) {
    setBusy(true);
    setErreurs([]);
    try {
      const rendu = await action();
      setConfirmation(false);
      setVersion(null);
      onChange(annonce(rendu), rendu);
    } catch (error) {
      setConfirmation(false);
      setErreurs([messageTenue(error, defaut)]);
    } finally {
      setBusy(false);
    }
  }

  function ajouter(event: FormEvent) {
    event.preventDefault();
    if (!version) return;
    const r = corpsVersion(version);
    if (!r.ok) {
      setErreurs(r.erreurs);
      return;
    }
    void executer(
      () => ajouterVersionTaxe(dossierId, code.id, r.corps),
      (c) => `Nouveau taux daté du code ${c.code} enregistré.`,
      'Le taux n’a pas pu être ajouté. Réessayez dans un instant.',
    );
  }

  return (
    <Modal
      title={`Code ${code.code}`}
      size="medium"
      onClose={onClose}
      actions={
        <>
          {peutTenir && (
            <>
              <button type="button" className="secondary" disabled={busy} onClick={() => setConfirmation(true)}>
                {code.actif ? 'Désactiver le code' : 'Réactiver le code'}
              </button>
              {!version && (
                <button type="button" className="secondary" disabled={busy} onClick={() => setVersion(versionVide())}>
                  Nouveau taux daté
                </button>
              )}
            </>
          )}
          <button type="button" onClick={onClose}>
            Fermer
          </button>
        </>
      }
    >
      <Erreurs erreurs={erreurs} />
      <p>{code.libelle}</p>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
        <dt>Sens</dt>
        <dd className="m-0">{LIBELLES_SENS[code.sens]}</dd>
        <dt>Compte de taxe</dt>
        <dd className="m-0">{compte(code.compteTaxe)}</dd>
        <dt>Compte miroir</dt>
        <dd className="m-0">{compte(code.compteMiroir)}</dd>
        <dt>Compte d’attente</dt>
        <dd className="m-0">{compte(code.compteAttente)}</dd>
        <dt>Exigibilité</dt>
        <dd className="m-0">{code.exigibilite ? LIBELLES_EXIGIBILITE[code.exigibilite] : '—'}</dd>
        <dt>Prix toutes taxes comprises</dt>
        <dd className="m-0">{code.prixTtc ? 'Oui' : 'Non'}</dd>
        <dt>Rubrique de déclaration</dt>
        <dd className="m-0">{code.rubrique ?? '—'}</dd>
        <dt>État</dt>
        <dd className="m-0">{code.actif ? 'Actif' : 'Inactif'}</dd>
      </dl>
      <table className="mt-4 w-full">
        <caption className="text-left font-semibold">Versions datées ({code.versions.length})</caption>
        <thead>
          <tr>
            <th scope="col">Période de validité</th>
            <th scope="col" className="text-right">
              Taux
            </th>
            <th scope="col">Décomposition</th>
          </tr>
        </thead>
        <tbody>
          {code.versions.map((v) => (
            <tr key={v.id}>
              <td>
                {periode(v)}
                {enVigueur?.id === v.id && date && (
                  <>
                    {' '}
                    <Badge tone="ok">En vigueur au {dateCourte(date)}</Badge>
                  </>
                )}
              </td>
              <td className="text-right whitespace-nowrap">{v.taux} %</td>
              <td>{decomposition(v) ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {version && (
        <form onSubmit={ajouter} noValidate>
          <ChampsVersion legende="Nouveau taux daté" v={version} onChange={setVersion} />
          <p className="hint">
            Il commence après le dernier taux ; le taux précédent est clos la veille, mais jamais avant la dernière pièce validée qui l’applique.
          </p>
          <div className="row end">
            <button type="button" className="secondary" onClick={() => setVersion(null)}>
              Annuler
            </button>
            <button type="submit" disabled={busy}>
              {busy ? 'Enregistrement…' : 'Ajouter le taux'}
            </button>
          </div>
        </form>
      )}
      {confirmation && (
        <ConfirmDialog
          title={code.actif ? `Désactiver le code ${code.code} ?` : `Réactiver le code ${code.code} ?`}
          confirmLabel={code.actif ? 'Désactiver' : 'Réactiver'}
          busy={busy}
          onCancel={() => setConfirmation(false)}
          onConfirm={() =>
            void executer(
              () => changerEtatCode(dossierId, code.id, !code.actif),
              (c) => (c.actif ? `Code ${c.code} réactivé.` : `Code ${c.code} désactivé.`),
              'L’état du code n’a pas pu être changé. Réessayez dans un instant.',
            )
          }
        >
          {code.actif
            ? 'Il ne sera plus proposé à la saisie et une pièce qui le porte ne pourra plus être validée. Les pièces déjà validées et leurs contrepassations ne changent pas. Le changement est tracé à votre nom.'
            : 'Il sera de nouveau proposé à la saisie, avec ses taux datés. Le changement est tracé à votre nom.'}
        </ConfirmDialog>
      )}
    </Modal>
  );
}
