'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { Modal } from '@investally/ui/components/modal';
import { ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { can } from '@investally/ui/lib/permissions';
import {
  dateCourte,
  debutSuivant,
  DROIT_OUVRIR,
  type DossierDetail,
  type Exercice,
  finParDefaut,
  libelleMois,
  lireDossier,
  lireExercices,
  ouvrirExercice,
  peutOuvrirEncore,
} from '../../../lib/exercices';
import { type Dossier, lireDossiers } from '../../../lib/plan-comptable';

const message = (error: unknown, defaut: string): string => (error instanceof ApiError && error.status !== 500 && error.message ? error.message : defaut);

/**
 * Dossier et exercices (R1b-2) : identité du dossier, exercices et périodes mensuelles, ouverture de l'exercice suivant par le
 * responsable financier. Les clôtures attendent les réponses du RAF (D108) : aucun bouton de clôture.
 */
export default function Exercices() {
  const { profile } = useAuth();
  const [dossiers, setDossiers] = useState<Dossier[] | null>(null);
  const [dossierId, setDossierId] = useState('');
  const [dossier, setDossier] = useState<DossierDetail | null>(null);
  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ouverture, setOuverture] = useState(false);
  const [annonce, setAnnonce] = useState<string | null>(null);

  useEffect(() => {
    lireDossiers()
      .then((liste) => {
        setDossiers(liste);
        setDossierId(liste[0]?.id ?? '');
      })
      .catch((error: unknown) => setErreur(message(error, 'Les dossiers ne peuvent pas être chargés.')));
  }, []);

  const charger = useCallback(async (id: string) => {
    try {
      const [d, e] = await Promise.all([lireDossier(id), lireExercices(id)]);
      setDossier(d);
      setExercices(e);
      setErreur(null);
    } catch (error) {
      setErreur(message(error, 'Le dossier ne peut pas être chargé.'));
    }
  }, []);

  useEffect(() => {
    if (dossierId) void charger(dossierId);
  }, [dossierId, charger]);

  const peutOuvrir = can(profile, DROIT_OUVRIR);

  return (
    <>
      <PageHeader eyebrow="Plateforme Finance" title="Dossier et exercices" description="Identité du dossier comptable, exercices et périodes mensuelles." />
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
      {dossiers && dossiers.length > 1 && (
        <label className="mb-4 flex items-center gap-2 text-[length:var(--text-sm)] font-normal">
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
      {dossier && (
        <Card>
          <div className="px-4 py-3">
            <h2 className="m-0 text-[length:var(--text-lg)]">{dossier.raisonSociale}</h2>
            <dl className="mt-2 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-[length:var(--text-sm)]">
              <dt className="text-ink-2">Pays et zone</dt>
              <dd className="m-0">
                {dossier.pays} · {dossier.zone}
              </dd>
              <dt className="text-ink-2">Monnaie</dt>
              <dd className="m-0">{dossier.devise}</dd>
              <dt className="text-ink-2">Numéros de compte</dt>
              <dd className="m-0">{dossier.longueurComptes} chiffres</dd>
              <dt className="text-ink-2">Identifiant fiscal</dt>
              <dd className="m-0">{dossier.identifiantFiscal ?? 'non renseigné'}</dd>
              <dt className="text-ink-2">RCCM</dt>
              <dd className="m-0">{dossier.rccm ?? 'non renseigné'}</dd>
            </dl>
          </div>
        </Card>
      )}
      {dossier && (
        <section aria-labelledby="titre-exercices" className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="titre-exercices" className="m-0 text-[length:var(--text-lg)]">
              Exercices
            </h2>
            {peutOuvrir &&
              (peutOuvrirEncore(exercices) ? (
                <button type="button" onClick={() => setOuverture(true)}>
                  {exercices.length === 0 ? 'Ouvrir le premier exercice' : 'Ouvrir l’exercice suivant'}
                </button>
              ) : (
                <p className="hint m-0">Deux exercices sont ouverts : il faudra clôturer le plus ancien avant d’en ouvrir un autre.</p>
              ))}
          </div>
          {exercices.length === 0 && <p className="hint">Aucun exercice n’est encore ouvert pour ce dossier.</p>}
          {[...exercices].reverse().map((exercice) => (
            <Card key={exercice.id}>
              <div className="px-4 py-3">
                <h3 className="m-0 flex flex-wrap items-center gap-2 text-[length:var(--text-base)]">
                  Exercice du {dateCourte(exercice.debut)} au {dateCourte(exercice.fin)}
                  {exercice.statut === 'OUVERT' ? <Badge tone="ok">Ouvert</Badge> : <Badge tone="neutral">Clos</Badge>}
                </h3>
                <ul className="mt-3 grid list-none grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 p-0" aria-label="Périodes mensuelles">
                  {exercice.periodes.map((p) => (
                    <li key={p.mois} className="rounded-lg border border-line px-3 py-2 text-[length:var(--text-sm)]">
                      <span className="block font-semibold">{libelleMois(p.mois)}</span>
                      <span className="text-ink-2">{p.statut === 'OUVERTE' ? 'Ouverte' : 'Close'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          ))}
          <p className="hint mt-3">
            La clôture des périodes et des exercices viendra après les réponses du responsable des affaires financières sur les règles de clôture.
          </p>
        </section>
      )}
      {ouverture && dossier && (
        <OuvertureDialog
          exercices={exercices}
          onClose={() => setOuverture(false)}
          onSubmit={async (corps) => {
            const cree = await ouvrirExercice(dossier.id, corps);
            setOuverture(false);
            setAnnonce(`Exercice du ${dateCourte(cree.debut)} au ${dateCourte(cree.fin)} ouvert, avec ${cree.periodes.length} périodes.`);
            await charger(dossier.id);
          }}
        />
      )}
    </>
  );
}

/** Fenêtre d'ouverture : le début est imposé (lendemain du précédent), sauf pour le premier exercice ; la fin est proposée à douze mois. */
function OuvertureDialog({
  exercices,
  onClose,
  onSubmit,
}: {
  exercices: Exercice[];
  onClose: () => void;
  onSubmit: (corps: { debut?: string; fin: string }) => Promise<void>;
}) {
  const impose = debutSuivant(exercices);
  const [debut, setDebut] = useState(impose ?? '');
  const [fin, setFin] = useState(impose ? finParDefaut(impose) : '');
  const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErreur(null);
    try {
      await onSubmit(impose ? { fin } : { debut, fin });
    } catch (error) {
      setErreur(message(error, 'L’exercice n’a pas pu être ouvert.'));
      setBusy(false);
    }
  }

  return (
    <Modal title={impose ? 'Ouvrir l’exercice suivant' : 'Ouvrir le premier exercice'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          Début
          <input
            type="date"
            value={debut}
            readOnly={impose !== null}
            onChange={(e) => {
              setDebut(e.target.value);
              if (e.target.value && !fin) setFin(finParDefaut(e.target.value));
            }}
            required
          />
        </label>
        {impose && <p className="hint">Imposé : lendemain de la fin de l’exercice précédent.</p>}
        <label>
          Fin
          <input type="date" value={fin} min={debut || undefined} onChange={(e) => setFin(e.target.value)} required />
        </label>
        <p className="hint">
          Les périodes mensuelles sont créées avec l’exercice. Un exercice ne se supprime pas et ses dates ne changent plus : vérifiez-les avant de valider.
        </p>
        {erreur && (
          <p role="alert" className="error">
            {erreur}
          </p>
        )}
        <div className="row end">
          <button type="button" className="secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={busy || !debut || !fin}>
            Ouvrir l’exercice
          </button>
        </div>
      </form>
    </Modal>
  );
}
