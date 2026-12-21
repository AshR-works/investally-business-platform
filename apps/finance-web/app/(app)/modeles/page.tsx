'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { type Column, DataTable } from '@investally/ui/components/data/data-table';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { Toolbar } from '@investally/ui/components/data/toolbar';
import { ConfirmDialog } from '@investally/ui/components/confirm-dialog';
import { Modal } from '@investally/ui/components/modal';
import { ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { can } from '@investally/ui/lib/permissions';
import { ChoixCompte } from '../../../components/choix-compte';
import { useSociete } from '../../../components/societe-context';
import { type Journal, journauxDeSaisie, lireJournaux } from '../../../lib/ecritures';
import {
  changerEtatModele,
  corpsModele,
  creerModele,
  DROIT_TENIR_MODELES,
  type Formulaire,
  formulaireDepuis,
  formulaireVide,
  LIGNES_MAX,
  ligneVide,
  lireModeles,
  type LigneFormulaire,
  messageModele,
  type ModeleEcriture,
  modifierModele,
  resumeLignes,
  type Sens,
} from '../../../lib/modeles';
import { type Compte, lireComptes } from '../../../lib/plan-comptable';
import { aujourdhui, type CodeTaxe, lireTaxes } from '../../../lib/taxes';

/**
 * Modèles d'écritures de la société (D130, option B ; défauts D131) : le RAF et le comptable les créent, les modifient, les désactivent
 * ou les réactivent ; ceux qui saisissent s'en servent dans « Écritures » (« Depuis un modèle »). Un modèle ne crée aucune écriture.
 */
export default function Modeles() {
  const { profile } = useAuth();
  const peutTenir = can(profile, DROIT_TENIR_MODELES);
  const { dossierId, societe } = useSociete();
  const [modeles, setModeles] = useState<ModeleEcriture[]>([]);
  const [journaux, setJournaux] = useState<Journal[]>([]);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [codes, setCodes] = useState<CodeTaxe[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [relecture, setRelecture] = useState(0);
  const [edition, setEdition] = useState<{ modele: ModeleEcriture | null } | null>(null);
  const [aBasculer, setABasculer] = useState<ModeleEcriture | null>(null);

  useEffect(() => {
    if (!dossierId || !peutTenir) return;
    let actif = true;
    setChargement(true);
    lireModeles(dossierId, true)
      .then((liste) => {
        if (!actif) return;
        setModeles(liste);
        setErreur(null);
      })
      .catch(
        (error: unknown) =>
          actif &&
          setErreur(
            error instanceof ApiError && error.status === 403
              ? 'Votre compte n’a pas le droit de tenir les modèles.'
              : 'Les modèles ne peuvent pas être chargés. Réessayez dans un instant.',
          ),
      )
      .finally(() => actif && setChargement(false));
    return () => {
      actif = false;
    };
  }, [dossierId, peutTenir, relecture]);

  // Référentiel de la société pour le formulaire : journaux, comptes ouverts à la saisie, codes de taxe actifs.
  useEffect(() => {
    if (!dossierId || !peutTenir) return;
    let actif = true;
    Promise.all([lireJournaux(dossierId), lireComptes(dossierId, {}), lireTaxes(dossierId, aujourdhui())])
      .then(([j, c, t]) => {
        if (!actif) return;
        setJournaux(j);
        setComptes(c.filter((x) => x.actif && !x.collectif));
        setCodes(t.filter((x) => x.actif));
      })
      .catch(() => undefined);
    return () => {
      actif = false;
    };
  }, [dossierId, peutTenir]);

  const colonnes: Column<ModeleEcriture>[] = [
    { id: 'nom', header: 'Nom', cell: (m) => <span className="font-semibold">{m.nom}</span>, weight: 2 },
    { id: 'journal', header: 'Journal', cell: (m) => <span className="font-mono">{m.journal.code}</span>, nowrap: true, min: 7 },
    { id: 'libelle', header: 'Libellé de la pièce', cell: (m) => m.libelle, weight: 3 },
    { id: 'lignes', header: 'Lignes', cell: (m) => resumeLignes(m), weight: 2 },
    { id: 'etat', header: 'État', cell: (m) => (m.actif ? <Badge tone="ok">Actif</Badge> : <Badge tone="neutral">Désactivé</Badge>), nowrap: true, min: 8 },
    {
      id: 'actions',
      header: 'Actions',
      srOnlyHeader: true,
      min: 18,
      cell: (m) => (
        <span className="row">
          <button type="button" className="secondary" onClick={() => setEdition({ modele: m })} aria-label={`Modifier le modèle ${m.nom}`}>
            Modifier
          </button>
          <button type="button" className="secondary" onClick={() => setABasculer(m)} aria-label={`${m.actif ? 'Désactiver' : 'Réactiver'} le modèle ${m.nom}`}>
            {m.actif ? 'Désactiver' : 'Réactiver'}
          </button>
        </span>
      ),
    },
  ];

  if (!peutTenir)
    return (
      <>
        <PageHeader eyebrow="Plateforme Finance" title="Modèles d’écritures" />
        <p role="alert" className="error">
          Votre compte n’a pas le droit de tenir les modèles d’écritures. Ils sont tenus par le RAF et le comptable ; vous pouvez vous en servir depuis «
          Écritures ».
        </p>
      </>
    );

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Modèles d’écritures"
        description={societe ? `${societe.raisonSociale} : pièces types pour la saisie.` : 'Pièces types pour la saisie.'}
        actions={
          dossierId ? (
            <button type="button" onClick={() => setEdition({ modele: null })}>
              Nouveau modèle
            </button>
          ) : undefined
        }
      />
      <p className="hint">
        Un modèle prépare un brouillon dans « Écritures » (« Depuis un modèle ») : la pièce s’enregistre, se relit et se valide comme toute autre, par une autre
        personne que son auteur. Un montant laissé vide est à saisir ; une ligne de taxe porte sa base, et son montant est calculé au taux en vigueur à la date
        de la pièce. Un modèle ne se supprime pas : il se désactive. Chaque changement est tracé dans le journal d’audit.
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {annonce ?? ''}
      </p>
      {annonce && <p className="hint">{annonce}</p>}
      {erreur && (
        <p role="alert" className="error">
          {erreur}
        </p>
      )}
      <Card>
        <Toolbar>
          <p className="m-0 text-[length:var(--text-sm)] font-semibold" aria-live="polite">
            {chargement ? 'Chargement…' : `${modeles.length} modèle${modeles.length > 1 ? 's' : ''}`}
          </p>
        </Toolbar>
        <DataTable
          caption="Modèles d’écritures"
          columns={colonnes}
          rows={modeles}
          rowId={(m) => m.id}
          rowLabel={(m) => m.nom}
          busy={chargement}
          empty="Aucun modèle dans cette société : « Nouveau modèle » en crée un."
        />
      </Card>
      {edition && dossierId && (
        <ModeleDialog
          dossierId={dossierId}
          modele={edition.modele}
          journaux={journaux}
          comptes={comptes}
          codes={codes}
          onClose={() => setEdition(null)}
          onEnregistre={(m, cree) => {
            setEdition(null);
            setAnnonce(cree ? `Modèle « ${m.nom} » créé.` : `Modèle « ${m.nom} » enregistré.`);
            setRelecture((n) => n + 1);
          }}
        />
      )}
      {aBasculer && dossierId && (
        <ConfirmDialog
          title={aBasculer.actif ? `Désactiver le modèle « ${aBasculer.nom} » ?` : `Réactiver le modèle « ${aBasculer.nom} » ?`}
          confirmLabel={aBasculer.actif ? 'Désactiver' : 'Réactiver'}
          onCancel={() => setABasculer(null)}
          onConfirm={async () => {
            const m = aBasculer;
            setABasculer(null);
            try {
              const rendu = await changerEtatModele(dossierId, m.id, m.version, !m.actif);
              setAnnonce(rendu.actif ? `Modèle « ${rendu.nom} » réactivé.` : `Modèle « ${rendu.nom} » désactivé.`);
            } catch (error) {
              setErreur(messageModele(error, 'Le modèle n’a pas pu être changé. Réessayez dans un instant.'));
            }
            setRelecture((n) => n + 1);
          }}
        >
          <p>
            {aBasculer.actif
              ? 'Il ne sera plus proposé dans la saisie. Les pièces déjà préparées avec lui ne changent pas. Vous pourrez le réactiver.'
              : 'Il sera de nouveau proposé dans la saisie.'}
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

/** Création ou modification d'un modèle : nom, journal, libellé et lignes (compte, sens, montant fixe ou à saisir, taxe et base). */
function ModeleDialog({
  dossierId,
  modele,
  journaux,
  comptes,
  codes,
  onClose,
  onEnregistre,
}: {
  dossierId: string;
  modele: ModeleEcriture | null;
  journaux: readonly Journal[];
  comptes: readonly Compte[];
  codes: readonly CodeTaxe[];
  onClose: () => void;
  onEnregistre: (m: ModeleEcriture, cree: boolean) => void;
}) {
  const [f, setF] = useState<Formulaire>(() => (modele ? formulaireDepuis(modele) : formulaireVide(journaux)));
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const ouverts = journauxDeSaisie(journaux);
  // Le journal et les comptes déjà choisis restent affichés même s'ils ont été fermés depuis (le serveur refusera l'enregistrement).
  const affichage = modele ? [...comptes, ...modele.lignes.map((l) => l.compte).filter((c) => !comptes.some((x) => x.id === c.id))] : comptes;
  const ligne = (i: number, l: Partial<LigneFormulaire>) => setF((x) => ({ ...x, lignes: x.lignes.map((y, j) => (j === i ? { ...y, ...l } : y)) }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = corpsModele(f);
    if (!r.ok) {
      setErreurs(r.erreurs);
      return;
    }
    setBusy(true);
    setErreurs([]);
    try {
      onEnregistre(modele ? await modifierModele(dossierId, modele.id, modele.version, r.corps) : await creerModele(dossierId, r.corps), !modele);
    } catch (error) {
      setErreurs([messageModele(error, 'Le modèle n’a pas pu être enregistré. Réessayez dans un instant.')]);
      setBusy(false);
    }
  }

  return (
    <Modal title={modele ? `Modifier le modèle « ${modele.nom} »` : 'Nouveau modèle d’écriture'} size="wide" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {erreurs.length > 0 && (
          <div role="alert" className="error">
            {erreurs.map((x) => (
              <p key={x} className="m-0">
                {x}
              </p>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Nom du modèle
            <input required maxLength={100} value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} />
          </label>
          <label>
            Journal
            <select required value={f.journalId} onChange={(e) => setF({ ...f, journalId: e.target.value })}>
              <option value="">Choisir le journal</option>
              {ouverts.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.code} — {j.libelle}
                </option>
              ))}
              {modele && !ouverts.some((j) => j.id === modele.journal.id) && (
                <option value={modele.journal.id}>
                  {modele.journal.code} — {modele.journal.libelle} (fermé)
                </option>
              )}
            </select>
          </label>
        </div>
        <label>
          Libellé de la pièce
          <input required maxLength={300} value={f.libelle} onChange={(e) => setF({ ...f, libelle: e.target.value })} />
        </label>
        <fieldset className="mt-3 rounded-lg border border-line p-4">
          <legend>Lignes</legend>
          <p className="hint m-0">Montant vide : à saisir dans la pièce. Ligne de taxe : choisir le code et la base hors taxe ; le montant sera calculé.</p>
          {f.lignes.map((l, i) => {
            const taxe = l.codeTaxeId !== '';
            return (
              <div key={i} className="mt-3 grid gap-3 border-t border-line pt-3 sm:grid-cols-6" role="group" aria-label={`Ligne ${i + 1}`}>
                <div className="sm:col-span-2">
                  <ChoixCompte
                    label={`Compte, ligne ${i + 1}`}
                    comptes={comptes}
                    affichage={affichage}
                    valeur={l.compteId}
                    onChange={(compteId) => ligne(i, { compteId })}
                  />
                </div>
                <label className="sm:col-span-2">
                  Libellé de la ligne (facultatif)
                  <input maxLength={300} value={l.libelle} onChange={(e) => ligne(i, { libelle: e.target.value })} />
                </label>
                <label>
                  Sens
                  <select value={l.sens} onChange={(e) => ligne(i, { sens: e.target.value as Sens })}>
                    <option value="D">Débit</option>
                    <option value="C">Crédit</option>
                  </select>
                </label>
                <label>
                  Montant (F)
                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    value={taxe ? '' : l.montant}
                    disabled={taxe}
                    placeholder={taxe ? 'calculé' : 'à saisir'}
                    onChange={(e) => ligne(i, { montant: e.target.value })}
                  />
                </label>
                <label className="sm:col-span-2">
                  Taxe (facultatif)
                  <select value={l.codeTaxeId} onChange={(e) => ligne(i, { codeTaxeId: e.target.value, ...(e.target.value ? { montant: '' } : { base: '' }) })}>
                    <option value="">Aucune</option>
                    {codes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.libelle}
                      </option>
                    ))}
                    {modele?.lignes[i]?.codeTaxe && !codes.some((c) => c.id === modele.lignes[i].codeTaxe!.id) && (
                      <option value={modele.lignes[i].codeTaxe!.id}>{modele.lignes[i].codeTaxe!.code} (désactivé)</option>
                    )}
                  </select>
                </label>
                {taxe && (
                  <label className="sm:col-span-2">
                    Base hors taxe (F)
                    <input inputMode="numeric" autoComplete="off" value={l.base} onChange={(e) => ligne(i, { base: e.target.value })} />
                  </label>
                )}
                <div className="row end sm:col-span-2" style={{ alignSelf: 'end' }}>
                  <button
                    type="button"
                    className="secondary"
                    disabled={f.lignes.length <= 2}
                    onClick={() => setF((x) => ({ ...x, lignes: x.lignes.filter((_, j) => j !== i) }))}
                    aria-label={`Retirer la ligne ${i + 1}`}
                  >
                    Retirer
                  </button>
                </div>
              </div>
            );
          })}
          <div className="row mt-3">
            <button
              type="button"
              className="secondary"
              disabled={f.lignes.length >= LIGNES_MAX}
              onClick={() => setF((x) => ({ ...x, lignes: [...x.lignes, ligneVide()] }))}
            >
              Ajouter une ligne
            </button>
          </div>
        </fieldset>
        <div className="row end mt-3">
          <button type="button" className="secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={busy}>
            {busy ? 'Enregistrement…' : modele ? 'Enregistrer le modèle' : 'Créer le modèle'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
