'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { type Column, DataTable } from '@investally/ui/components/data/data-table';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { QuickFilters, SearchField, Toolbar } from '@investally/ui/components/data/toolbar';
import { Modal } from '@investally/ui/components/modal';
import { ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { can } from '@investally/ui/lib/permissions';
import {
  CLASSES,
  type Compte,
  controlerNouveauCompte,
  creerCompte,
  type Dossier,
  DROIT_CREER_COMPTE,
  lireComptes,
  lireDossiers,
  type NouveauCompte,
  ouiNon,
} from '../../../lib/plan-comptable';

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

/** Message d'un refus du serveur à la création : son explication (400, 409), ou un texte générique. */
const messageCreation = (error: unknown): string =>
  error instanceof ApiError && error.status === 403
    ? 'Votre compte n’a pas le droit de créer un compte du plan.'
    : error instanceof ApiError && [400, 409].includes(error.status) && error.message
      ? error.message
      : 'Le compte n’a pas pu être créé. Réessayez dans un instant.';

/**
 * Plan de comptes d'un dossier (R1b-1, D109) : filtre par classe, recherche sur le numéro ou le libellé. Le plan du RAF est validé (D116) ;
 * l'import d'un fichier passe par une commande du serveur. L'administrateur des comptes et le RAF, qui détiennent `finance.accounts.create`,
 * y créent un compte (D116, D128) ; les autres le consultent.
 */
export default function PlanComptable() {
  const { profile } = useAuth();
  const peutCreer = can(profile, DROIT_CREER_COMPTE);
  const [creation, setCreation] = useState(false);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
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
  }, [dossierId, classe, recherche, version]);

  const dossier = dossiers?.find((d) => d.id === dossierId);

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Plan de comptes"
        description={dossier ? `${dossier.raisonSociale} · comptes à ${dossier.longueurComptes} chiffres · ${dossier.devise}` : 'Comptes du dossier.'}
        actions={
          peutCreer && dossier ? (
            <button type="button" onClick={() => setCreation(true)}>
              Nouveau compte
            </button>
          ) : undefined
        }
      />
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
      {creation && dossier && (
        <NouveauCompteDialog
          dossier={dossier}
          onClose={() => setCreation(false)}
          onCree={(compte) => {
            setCreation(false);
            setAnnonce(`Compte ${compte.numero} « ${compte.libelle} » créé.`);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </>
  );
}

function NouveauCompteDialog({ dossier, onClose, onCree }: { dossier: Dossier; onClose: () => void; onCree: (compte: Compte) => void }) {
  const [s, setS] = useState<NouveauCompte>({ numero: '', libelle: '', collectif: false, lettrable: false });
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const r = controlerNouveauCompte(s, dossier.longueurComptes);
    if (!r.ok) {
      setErreurs(r.erreurs);
      return;
    }
    setBusy(true);
    setErreurs([]);
    try {
      onCree(await creerCompte(dossier.id, r.corps));
    } catch (error) {
      setErreurs([messageCreation(error)]);
      setBusy(false);
    }
  }

  return (
    <Modal title="Nouveau compte" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="hint">
          Numéro à {dossier.longueurComptes} chiffres, le premier étant la classe. Un compte créé ne peut pas être supprimé ; chaque création est enregistrée
          dans le journal d’audit.
        </p>
        {erreurs.length > 0 && (
          <div role="alert" className="error">
            {erreurs.map((e) => (
              <p key={e} className="m-0">
                {e}
              </p>
            ))}
          </div>
        )}
        <label>
          Numéro
          <input
            name="numero"
            inputMode="numeric"
            autoComplete="off"
            required
            maxLength={dossier.longueurComptes}
            value={s.numero}
            onChange={(e) => setS({ ...s, numero: e.target.value })}
          />
        </label>
        <label>
          Libellé
          <input name="libelle" required maxLength={200} value={s.libelle} onChange={(e) => setS({ ...s, libelle: e.target.value })} />
        </label>
        <label className="row">
          <input type="checkbox" checked={s.collectif} onChange={(e) => setS({ ...s, collectif: e.target.checked })} />
          Compte collectif (tiers)
        </label>
        <label className="row">
          <input type="checkbox" checked={s.lettrable} onChange={(e) => setS({ ...s, lettrable: e.target.checked })} />
          Compte lettrable
        </label>
        <div className="row end">
          <button type="button" className="secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={busy}>
            {busy ? 'Création…' : 'Créer le compte'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
