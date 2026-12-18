'use client';

import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { type Column, DataTable } from '@investally/ui/components/data/data-table';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { QuickFilters, SearchField, Toolbar } from '@investally/ui/components/data/toolbar';
import { Modal } from '@investally/ui/components/modal';
import { ApiError } from '@investally/ui/lib/api';
import { dateCourte } from '../../../lib/exercices';
import { type Dossier, lireDossiers } from '../../../lib/plan-comptable';
import {
  aujourdhui,
  type CodeTaxe,
  dateValide,
  decomposition,
  FILTRES_SENS,
  filtrerTaxes,
  LIBELLES_EXIGIBILITE,
  LIBELLES_SENS,
  lireTaxes,
  periode,
  tauxAffiche,
  versionEnVigueur,
} from '../../../lib/taxes';

const message = (error: unknown): string =>
  error instanceof ApiError && error.status === 403
    ? 'Votre compte n’a pas le droit de consulter les codes de taxe.'
    : 'Les codes de taxe ne peuvent pas être chargés. Réessayez dans un instant.';

const compte = (c: { numero: string; libelle: string } | null): string => (c ? `${c.numero} ${c.libelle}` : '—');

/**
 * Codes de taxe d'un dossier, en lecture seule (R1e-1b, D118 option B) : filtre par sens, recherche, taux en vigueur à une date et
 * détail des versions datées. Les codes viennent du classeur validé par le RAF, importé par l'équipe technique ; aucune action ne
 * les modifie depuis cet écran (dette D230 jusqu'à l'écran de tenue par le responsable financier).
 */
export default function Taxes() {
  const [dossiers, setDossiers] = useState<Dossier[] | null>(null);
  const [dossierId, setDossierId] = useState('');
  const [date, setDate] = useState(aujourdhui());
  const [sens, setSens] = useState('');
  const [recherche, setRecherche] = useState('');
  const [codes, setCodes] = useState<CodeTaxe[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [detail, setDetail] = useState<CodeTaxe | null>(null);
  const dateOk = dateValide(date);

  useEffect(() => {
    let actif = true;
    lireDossiers()
      .then((liste) => {
        if (!actif) return;
        setDossiers(liste);
        setDossierId(liste[0]?.id ?? '');
      })
      .catch((error: unknown) => actif && setErreur(message(error)));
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
      .catch((error: unknown) => actif && setErreur(message(error)))
      .finally(() => actif && setChargement(false));
    return () => {
      actif = false;
    };
  }, [dossierId, date, dateOk]);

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
      />
      <p className="hint">
        Consultation seule. Les codes et leurs taux viennent du classeur validé par le RAF, importé par l’équipe technique (D118) ; aucun taux n’est modifiable
        depuis cet écran.
      </p>
      {erreur && (
        <p role="alert" className="error">
          {erreur}
        </p>
      )}
      {dossiers && dossiers.length === 0 && <p className="hint">Aucun dossier comptable n’existe encore.</p>}
      {dossiers && dossiers.length > 0 && (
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
      {detail && <DetailCode code={detail} date={dateOk ? date : null} onClose={() => setDetail(null)} />}
    </>
  );
}

function DetailCode({ code, date, onClose }: { code: CodeTaxe; date: string | null; onClose: () => void }) {
  const enVigueur = date ? versionEnVigueur(code.versions, date) : undefined;
  return (
    <Modal
      title={`Code ${code.code}`}
      size="medium"
      onClose={onClose}
      actions={
        <button type="button" onClick={onClose}>
          Fermer
        </button>
      }
    >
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
    </Modal>
  );
}
