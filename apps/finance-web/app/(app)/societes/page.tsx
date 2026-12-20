'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '@investally/ui/components/confirm-dialog';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { type Column, DataTable } from '@investally/ui/components/data/data-table';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { Toolbar } from '@investally/ui/components/data/toolbar';
import { Modal } from '@investally/ui/components/modal';
import { ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { can } from '@investally/ui/lib/permissions';
import {
  accorderHabilitation,
  CHAMPS_IDENTITE,
  controlerExercice,
  controlerIdentite,
  creerSociete,
  DROIT_SOCIETES,
  ficheDe,
  type Habilitation,
  type Identite,
  jourLisible,
  lireHabilitations,
  lireSocietes,
  modifierIdentite,
  type Personne,
  porteeLisible,
  type Portee,
  rattachement,
  rechercherPersonnes,
  resumeCopie,
  retirerHabilitation,
  type Societe,
} from '../../../lib/societes';

/** Bouton radio à sa taille, à côté de son libellé (comme les écrans RH). */
const RADIO = { width: 'auto', marginTop: 0 } as const;

/** Explication d'un refus du serveur (400, 404, 409, 503), ou un texte générique. */
const refus = (error: unknown, defaut: string): string =>
  error instanceof ApiError && error.status === 403
    ? 'Votre compte n’a pas le droit de gérer les sociétés du groupe.'
    : error instanceof ApiError && [400, 404, 409, 503].includes(error.status) && error.message
      ? error.message
      : defaut;

/**
 * Sociétés du groupe Investally (G-b, D124, ADR-0025, défauts D127), pour l'administrateur des comptes et le compte de secours :
 * liste des sociétés et de leur rattachement, création d'une société rattachée (copie du paramétrage d'une société du groupe et
 * premier exercice), fiche d'identité, habilitations des personnes sur une société ou sur tout le groupe.
 */
export default function SocietesDuGroupe() {
  const { profile } = useAuth();
  const gestion = can(profile, DROIT_SOCIETES);
  const [societes, setSocietes] = useState<Societe[] | null>(null);
  const [habilitations, setHabilitations] = useState<Habilitation[]>([]);
  const [nomsDisponibles, setNomsDisponibles] = useState(true);
  const [retirees, setRetirees] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [creation, setCreation] = useState(false);
  const [fiche, setFiche] = useState<Societe | null>(null);
  const [nouvelle, setNouvelle] = useState(false);
  const [aRetirer, setARetirer] = useState<Habilitation | null>(null);

  const charger = useCallback(async () => {
    try {
      const [liste, h] = await Promise.all([lireSocietes(), lireHabilitations()]);
      setSocietes(liste);
      setHabilitations(h.habilitations);
      setNomsDisponibles(h.nomsDisponibles);
      setErreur(null);
    } catch (error) {
      setErreur(refus(error, 'Les sociétés du groupe ne peuvent pas être chargées. Réessayez dans un instant.'));
    }
  }, []);

  useEffect(() => {
    if (gestion) void charger();
  }, [gestion, charger]);

  const annoncer = (texte: string) => {
    setAnnonce(texte);
    void charger();
  };

  if (!gestion) {
    return (
      <>
        <PageHeader eyebrow="Plateforme Finance" title="Sociétés du groupe" />
        <p role="alert" className="error">
          Votre compte n’a pas le droit de gérer les sociétés du groupe.
        </p>
      </>
    );
  }

  const colonnesSocietes: Column<Societe>[] = [
    {
      id: 'nom',
      header: 'Raison sociale',
      cell: (s) => (
        <>
          <strong>{s.raisonSociale}</strong>
          {s.sigle && <span className="hint"> ({s.sigle})</span>}
        </>
      ),
      weight: 2.4,
    },
    {
      id: 'rattachement',
      header: 'Rattachement',
      cell: (s) => (s.societeMereId === null ? <Badge tone="info">Tête de groupe</Badge> : rattachement(s)),
      weight: 1.6,
    },
    { id: 'forme', header: 'Forme juridique', cell: (s) => s.formeJuridique ?? '—', weight: 1 },
    { id: 'niu', header: 'NIU', cell: (s) => <span className="font-mono">{s.identifiantFiscal ?? '—'}</span>, nowrap: true, weight: 1.2 },
    {
      id: 'actions',
      header: 'Actions',
      srOnlyHeader: true,
      cell: (s) => (
        <button type="button" className="secondary" onClick={() => setFiche(s)} aria-label={`Fiche d’identité de ${s.raisonSociale}`}>
          Fiche
        </button>
      ),
      nowrap: true,
      min: 7,
      weight: 0.6,
    },
  ];

  const colonnesHabilitations: Column<Habilitation>[] = [
    {
      id: 'personne',
      header: 'Personne',
      cell: (h) => h.personneNom ?? <span className="font-mono text-[length:var(--text-sm)]">{h.personneId}</span>,
      weight: 2,
    },
    {
      id: 'portee',
      header: 'Portée',
      cell: (h) => (h.portee === 'GROUPE' ? <Badge tone="warn">Tout le groupe</Badge> : porteeLisible(h)),
      weight: 1.8,
    },
    { id: 'accordee', header: 'Accordée le', cell: (h) => jourLisible(h.accordeeLe), nowrap: true, weight: 0.9 },
    {
      id: 'etat',
      header: 'État',
      cell: (h) => (h.retireeLe ? <Badge tone="neutral">Retirée le {jourLisible(h.retireeLe)}</Badge> : <Badge tone="ok">Active</Badge>),
      weight: 1,
    },
    {
      id: 'actions',
      header: 'Actions',
      srOnlyHeader: true,
      cell: (h) =>
        h.retireeLe ? null : (
          <button
            type="button"
            className="secondary"
            onClick={() => setARetirer(h)}
            aria-label={`Retirer l’habilitation de ${h.personneNom ?? h.personneId} sur ${porteeLisible(h)}`}
          >
            Retirer
          </button>
        ),
      nowrap: true,
      min: 7,
      weight: 0.6,
    },
  ];

  const visibles = retirees ? habilitations : habilitations.filter((h) => !h.retireeLe);
  const tetes = (societes ?? []).filter((s) => s.societeMereId === null);

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Sociétés du groupe"
        description="Chaque société tient sa propre comptabilité. Une habilitation dit sur quelle société s’exercent les rôles Finance d’une personne ; sans habilitation, une personne travaille sur Investally."
        actions={
          societes && tetes.length > 0 ? (
            <button type="button" onClick={() => setCreation(true)}>
              Nouvelle société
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
      {societes && (
        <Card>
          <Toolbar>
            <h2 className="m-0 text-[length:var(--text-lg)]">Sociétés</h2>
          </Toolbar>
          <DataTable
            caption="Sociétés du groupe"
            columns={colonnesSocietes}
            rows={societes}
            rowId={(s) => s.id}
            rowLabel={(s) => s.raisonSociale}
            empty="Aucune société."
          />
        </Card>
      )}
      {societes && (
        <Card>
          <Toolbar>
            <h2 className="m-0 text-[length:var(--text-lg)]">Habilitations</h2>
            <label className="row m-0 font-normal">
              <input type="checkbox" checked={retirees} onChange={(e) => setRetirees(e.target.checked)} />
              Afficher les habilitations retirées
            </label>
            <button type="button" onClick={() => setNouvelle(true)}>
              Nouvelle habilitation
            </button>
          </Toolbar>
          {!nomsDisponibles && (
            <p role="status" className="hint">
              Le service des comptes ne répond pas : les personnes sont désignées par leur identifiant de compte.
            </p>
          )}
          <DataTable
            caption="Habilitations sur les sociétés du groupe"
            columns={colonnesHabilitations}
            rows={visibles}
            rowId={(h) => h.id}
            rowLabel={(h) => `${h.personneNom ?? h.personneId} ${porteeLisible(h)}`}
            empty="Aucune habilitation : chaque personne de la Finance travaille sur Investally."
          />
        </Card>
      )}
      {creation && societes && (
        <NouvelleSocieteDialog
          societes={societes}
          onClose={() => setCreation(false)}
          onCree={(texte) => {
            setCreation(false);
            annoncer(texte);
          }}
        />
      )}
      {fiche && (
        <FicheDialog
          societe={fiche}
          onClose={() => setFiche(null)}
          onEnregistre={(s) => {
            setFiche(null);
            annoncer(`Fiche de ${s.raisonSociale} enregistrée.`);
          }}
        />
      )}
      {nouvelle && societes && (
        <NouvelleHabilitationDialog
          societes={societes}
          onClose={() => setNouvelle(false)}
          onAccordee={(texte) => {
            setNouvelle(false);
            annoncer(texte);
          }}
        />
      )}
      {aRetirer && (
        <RetraitDialog
          habilitation={aRetirer}
          onClose={() => setARetirer(null)}
          onRetiree={(texte) => {
            setARetirer(null);
            annoncer(texte);
          }}
        />
      )}
    </>
  );
}

function Erreurs({ erreurs }: { erreurs: string[] }) {
  if (erreurs.length === 0) return null;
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

function ChampsIdentite({ fiche, onChange }: { fiche: Identite; onChange: (fiche: Identite) => void }) {
  return (
    <>
      {CHAMPS_IDENTITE.map((c) => (
        <div key={c.cle}>
          <label>
            {c.libelle}
            {'obligatoire' in c && c.obligatoire ? ' (obligatoire)' : ''}
            <input
              name={c.cle}
              maxLength={c.max}
              required={'obligatoire' in c && c.obligatoire}
              autoComplete="off"
              value={fiche[c.cle]}
              aria-describedby={'aide' in c ? `aide-${c.cle}` : undefined}
              onChange={(e) => onChange({ ...fiche, [c.cle]: e.target.value })}
            />
          </label>
          {/* Aide hors du libellé : annoncée comme description du champ, pas dans son nom. */}
          {'aide' in c && (
            <p id={`aide-${c.cle}`} className="hint m-0">
              {c.aide}
            </p>
          )}
        </div>
      ))}
    </>
  );
}

function NouvelleSocieteDialog({ societes, onClose, onCree }: { societes: Societe[]; onClose: () => void; onCree: (annonce: string) => void }) {
  const tetes = societes.filter((s) => s.societeMereId === null);
  const [fiche, setFiche] = useState<Identite>(ficheDe());
  const [mereId, setMereId] = useState(tetes[0]?.id ?? '');
  const [sourceId, setSourceId] = useState('');
  const [debut, setDebut] = useState('');
  const [fin, setFin] = useState('');
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const r = controlerIdentite(fiche);
    const erreurDates = controlerExercice(debut, fin);
    const liste = [...(r.ok ? [] : r.erreurs), ...(erreurDates ? [erreurDates] : [])];
    if (!r.ok || liste.length) {
      setErreurs(liste);
      return;
    }
    setBusy(true);
    setErreurs([]);
    try {
      const creee = await creerSociete({ ...r.corps, societeMereId: mereId, ...(sourceId ? { sourceId } : {}), ...(debut ? { debut, fin } : {}) });
      onCree(`Société ${creee.raisonSociale} créée et rattachée à ${creee.societeMere ?? ''} : ${resumeCopie(creee.copie)}, premier exercice ouvert.`);
    } catch (error) {
      setErreurs([refus(error, 'La société n’a pas pu être créée. Réessayez dans un instant.')]);
      setBusy(false);
    }
  }

  return (
    <Modal title="Nouvelle société du groupe" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="hint">
          La société reçoit une copie du plan de comptes, des journaux et des codes de taxe de la société choisie, puis évolue seule. Son premier exercice est
          ouvert à la création. La création est enregistrée dans le journal d’audit et ne peut pas être annulée.
        </p>
        <Erreurs erreurs={erreurs} />
        <ChampsIdentite fiche={fiche} onChange={setFiche} />
        {tetes.length > 1 && (
          <label>
            Société mère
            <select value={mereId} onChange={(e) => setMereId(e.target.value)}>
              {tetes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.raisonSociale}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Paramétrage copié depuis
          <select value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
            <option value="">La société mère</option>
            {societes
              .filter((s) => s.id !== mereId)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.raisonSociale}
                </option>
              ))}
          </select>
        </label>
        <fieldset>
          <legend>Premier exercice</legend>
          <p className="hint" id="aide-exercice">
            Laissez vide pour reprendre les dates de l’exercice en cours de la société copiée.
          </p>
          <div className="row">
            <label>
              Début
              <input type="date" value={debut} aria-describedby="aide-exercice" onChange={(e) => setDebut(e.target.value)} />
            </label>
            <label>
              Fin
              <input type="date" value={fin} aria-describedby="aide-exercice" onChange={(e) => setFin(e.target.value)} />
            </label>
          </div>
        </fieldset>
        <div className="row end">
          <button type="button" className="secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={busy}>
            {busy ? 'Création…' : 'Créer la société'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function FicheDialog({ societe, onClose, onEnregistre }: { societe: Societe; onClose: () => void; onEnregistre: (societe: Societe) => void }) {
  const [fiche, setFiche] = useState<Identite>(ficheDe(societe));
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const r = controlerIdentite(fiche);
    if (!r.ok) {
      setErreurs(r.erreurs);
      return;
    }
    setBusy(true);
    setErreurs([]);
    try {
      onEnregistre(await modifierIdentite(societe.id, r.corps));
    } catch (error) {
      setErreurs([refus(error, 'La fiche n’a pas pu être enregistrée. Réessayez dans un instant.')]);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Fiche d’identité : ${societe.raisonSociale}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="hint">
          {rattachement(societe)} · devise {societe.devise}. Chaque modification est enregistrée dans le journal d’audit, avec l’ancienne et la nouvelle valeur.
        </p>
        <Erreurs erreurs={erreurs} />
        <ChampsIdentite fiche={fiche} onChange={setFiche} />
        <div className="row end">
          <button type="button" className="secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={busy}>
            {busy ? 'Enregistrement…' : 'Enregistrer la fiche'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function NouvelleHabilitationDialog({ societes, onClose, onAccordee }: { societes: Societe[]; onClose: () => void; onAccordee: (annonce: string) => void }) {
  const [texte, setTexte] = useState('');
  const [trouves, setTrouves] = useState<Personne[] | null>(null);
  const [personneId, setPersonneId] = useState('');
  const [portee, setPortee] = useState<Portee>('SOCIETE');
  const [dossierId, setDossierId] = useState(societes[0]?.id ?? '');
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function chercher() {
    if (texte.trim().length < 2) {
      setErreurs(['Saisissez au moins deux caractères du nom ou de l’e-mail.']);
      return;
    }
    setErreurs([]);
    try {
      const liste = await rechercherPersonnes(texte.trim());
      setTrouves(liste);
      setPersonneId(liste.length === 1 ? liste[0].id : '');
    } catch (error) {
      setErreurs([refus(error, 'La recherche n’a pas abouti. Réessayez dans un instant.')]);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const personne = trouves?.find((p) => p.id === personneId);
    if (!personne) {
      setErreurs(['Choisissez une personne.']);
      return;
    }
    setBusy(true);
    setErreurs([]);
    try {
      await accorderHabilitation({ personneId, portee, ...(portee === 'SOCIETE' ? { dossierId } : {}) });
      const cible = portee === 'GROUPE' ? 'tout le groupe' : (societes.find((s) => s.id === dossierId)?.raisonSociale ?? '');
      onAccordee(`Habilitation accordée à ${personne.nom} sur ${cible}.`);
    } catch (error) {
      setErreurs([refus(error, 'L’habilitation n’a pas pu être accordée. Réessayez dans un instant.')]);
      setBusy(false);
    }
  }

  return (
    <Modal title="Nouvelle habilitation" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="hint">
          L’habilitation ne donne aucun rôle : elle dit sur quelle société s’exercent les rôles Finance de la personne. Une habilitation sur une société retire
          l’accès à Investally, sauf habilitation sur Investally aussi. Vous ne pouvez pas vous habiliter vous-même.
        </p>
        <Erreurs erreurs={erreurs} />
        <div className="row">
          <label className="grow">
            Personne (nom ou e-mail)
            <input
              value={texte}
              autoComplete="off"
              onChange={(e) => setTexte(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void chercher();
                }
              }}
            />
          </label>
          <button type="button" className="secondary mb-[.9rem] self-end" onClick={() => void chercher()}>
            Rechercher
          </button>
        </div>
        {trouves && (
          <fieldset>
            <legend>{trouves.length === 0 ? 'Aucune personne trouvée' : 'Choisissez la personne'}</legend>
            {trouves.map((p) => (
              <label key={p.id} className="mb-2 flex items-center gap-2 font-normal">
                <input type="radio" name="personne" value={p.id} checked={personneId === p.id} onChange={() => setPersonneId(p.id)} style={RADIO} />
                {p.nom} · {p.email}
                {p.statut !== 'ACTIVE' ? ` (compte ${p.statut === 'PENDING' ? 'en attente' : 'désactivé'})` : ''}
              </label>
            ))}
          </fieldset>
        )}
        <fieldset>
          <legend>Portée</legend>
          <label className="mb-2 flex items-center gap-2 font-normal">
            <input type="radio" name="portee" checked={portee === 'SOCIETE'} onChange={() => setPortee('SOCIETE')} style={RADIO} />
            Une société
          </label>
          <label className="mb-2 flex items-center gap-2 font-normal">
            <input type="radio" name="portee" checked={portee === 'GROUPE'} onChange={() => setPortee('GROUPE')} style={RADIO} />
            Tout le groupe, y compris les sociétés créées plus tard
          </label>
        </fieldset>
        {portee === 'SOCIETE' && (
          <label>
            Société
            <select value={dossierId} onChange={(e) => setDossierId(e.target.value)}>
              {societes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.raisonSociale}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="row end">
          <button type="button" className="secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={busy}>
            {busy ? 'Enregistrement…' : 'Accorder l’habilitation'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function RetraitDialog({ habilitation, onClose, onRetiree }: { habilitation: Habilitation; onClose: () => void; onRetiree: (annonce: string) => void }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const qui = habilitation.personneNom ?? habilitation.personneId;

  async function retirer() {
    setBusy(true);
    try {
      await retirerHabilitation(habilitation.id);
      onRetiree(`Habilitation de ${qui} sur ${porteeLisible(habilitation)} retirée.`);
    } catch (error) {
      setErreur(refus(error, 'L’habilitation n’a pas pu être retirée. Réessayez dans un instant.'));
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog title="Retirer l’habilitation" confirmLabel={busy ? 'Retrait…' : 'Retirer'} busy={busy} onConfirm={() => void retirer()} onCancel={onClose}>
      <p className="m-0">
        Retirer l’habilitation de <strong>{qui}</strong> sur <strong>{porteeLisible(habilitation)}</strong> ? Le retrait vaut dès sa prochaine action et ne
        s’annule pas : il faudra accorder une nouvelle habilitation.
      </p>
      {erreur && (
        <p role="alert" className="error">
          {erreur}
        </p>
      )}
    </ConfirmDialog>
  );
}
