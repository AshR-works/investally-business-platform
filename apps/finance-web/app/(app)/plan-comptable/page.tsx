'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { type Column, DataTable } from '@investally/ui/components/data/data-table';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { QuickFilters, SearchField, Toolbar } from '@investally/ui/components/data/toolbar';
import { ApiError } from '@investally/ui/lib/api';
import { AVERTISSEMENT_PROVISOIRE, CLASSES, type Compte, type Dossier, lireComptes, lireDossiers, ouiNon } from '../../../lib/plan-comptable';

const COLONNES: Column<Compte>[] = [
  { id: 'numero', header: 'Numéro', cell: (c) => <span className="font-mono">{c.numero}</span>, nowrap: true, weight: 0.6 },
  { id: 'libelle', header: 'Libellé', cell: (c) => c.libelle, weight: 3 },
  { id: 'collectif', header: 'Collectif', cell: (c) => ouiNon(c.collectif), nowrap: true, weight: 0.6 },
  { id: 'lettrable', header: 'Lettrable', cell: (c) => ouiNon(c.lettrable), nowrap: true, weight: 0.6 },
  {
    id: 'etat',
    header: 'État',
    cell: (c) => (c.actif ? <Badge tone="ok">Actif</Badge> : <Badge tone="neutral">Inactif</Badge>),
    nowrap: true,
    weight: 0.6,
  },
];

const message = (error: unknown): string =>
  error instanceof ApiError && error.status === 403
    ? 'Votre compte n’a pas le droit de consulter le plan de comptes.'
    : 'Le plan de comptes ne peut pas être chargé. Réessayez dans un instant.';

/**
 * Plan de comptes d'un dossier, en lecture seule (R1b-1, D109) : filtre par classe, recherche sur le numéro ou le libellé. Le plan
 * est provisoire tant que la pièce P1 n'est pas validée ; l'import passe par une commande du serveur, pas par cet écran.
 */
export default function PlanComptable() {
  const [dossiers, setDossiers] = useState<Dossier[] | null>(null);
  const [dossierId, setDossierId] = useState('');
  const [classe, setClasse] = useState('');
  const [recherche, setRecherche] = useState('');
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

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

  useEffect(() => {
    if (!dossierId) return;
    let actif = true;
    setChargement(true);
    lireComptes(dossierId, { classe, recherche })
      .then((liste) => {
        if (!actif) return;
        setComptes(liste);
        setErreur(null);
      })
      .catch((error: unknown) => actif && setErreur(message(error)))
      .finally(() => actif && setChargement(false));
    return () => {
      actif = false;
    };
  }, [dossierId, classe, recherche]);

  const dossier = dossiers?.find((d) => d.id === dossierId);

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Plan de comptes"
        description={
          dossier ? `${dossier.raisonSociale} · comptes à ${dossier.longueurComptes} chiffres · ${dossier.devise}` : 'Comptes du dossier, en lecture seule.'
        }
      />
      <p role="note" className="mb-4 rounded-lg border border-warn bg-warn-bg px-4 py-3 text-[length:var(--text-sm)] text-ink">
        {AVERTISSEMENT_PROVISOIRE}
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
            <QuickFilters label="Filtrer par classe" value={classe} options={[...CLASSES]} onChange={setClasse} />
          </Toolbar>
          <Toolbar>
            <p className="m-0 text-[length:var(--text-sm)] font-semibold" aria-live="polite">
              {chargement ? 'Chargement…' : `${comptes.length} compte${comptes.length > 1 ? 's' : ''}`}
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
            <SearchField label="Rechercher un compte (numéro ou libellé)" onSearch={setRecherche} />
          </Toolbar>
          <DataTable
            caption="Plan de comptes"
            columns={COLONNES}
            rows={comptes}
            rowId={(c) => c.id}
            rowLabel={(c) => `${c.numero} ${c.libelle}`}
            busy={chargement}
            empty={classe || recherche ? 'Aucun compte ne correspond à ces critères.' : 'Aucun compte dans ce dossier : le plan n’a pas encore été importé.'}
          />
        </Card>
      )}
    </>
  );
}
