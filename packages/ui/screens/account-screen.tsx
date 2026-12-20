'use client';

import { FormEvent, type ReactNode, useCallback, useEffect, useState } from 'react';
import { PasswordField } from '../components/auth/password-field';
import { SecretCodesPanel } from '../components/auth/secret-codes-panel';
import { ConfirmDialog } from '../components/confirm-dialog';
import { Badge } from '../components/data/badge';
import { Card } from '../components/data/card';
import { DataTable, type Column } from '../components/data/data-table';
import { PageHeading } from '../components/page-heading';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { deviceLabel } from '../lib/device';
import { describeLoginEvent, formatDateTime } from '../lib/login-events';
import { AVERTISSEMENT_MOT_DE_PASSE, confirmationAutres, messageRevocation, ordonnerSessions, type MaSession } from '../lib/mon-compte';
import { passwordHints } from '../lib/password';
import { roleLabel } from '../lib/permissions';
import { plateformeLabel } from '../lib/plateformes';
import { SESSION_RISK, statusStyle } from '../lib/status';
import type { LoginEvent, LoginHistoryPage } from '../lib/types';

/**
 * « Mon compte » des plateformes séparées (D107) : profil, changement de mot de passe, nouveaux codes de secours, sessions actives
 * de toutes les plateformes (MC-3) et historique des connexions. Même contenu que la page du CRM (MC-2), qui garde la sienne
 * jusqu'au lot CRM (identité distincte, D88). `complement` : bloc propre à la plateforme, sous le profil (la Finance y montre ses droits,
 * D125). Toutes les données sont les MIENNES : le service des comptes prend l'identité dans
 * le jeton, jamais dans la requête.
 */
export function AccountScreen({ complement }: { complement?: ReactNode } = {}) {
  const { profile } = useAuth();
  return (
    <>
      <PageHeading>Mon compte</PageHeading>
      <section className="panel">
        <h2>Profil</h2>
        <p>
          <strong>{profile?.displayName}</strong>
          <br />
          {profile?.email}
        </p>
        <p>
          {profile?.roles.map((r) => (
            <span key={r} className="badge">
              {roleLabel(r)}
            </span>
          ))}
        </p>
      </section>
      {complement}
      <PasswordForm email={profile?.email ?? ''} />
      <RecoveryCodes />
      <Sessions />
    </>
  );
}

/** Changement de mot de passe : indications en direct, confirmation obligatoire, avertissement sur la fermeture des autres sessions. */
function PasswordForm({ email }: { email: string }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hints = passwordHints(next, email);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api('/auth/change-password', { method: 'POST', body: { currentPassword: current, newPassword: next } });
      setCurrent('');
      setNext('');
      setConfirmation('');
      setNotice('Mot de passe modifié. Vos autres sessions ont été fermées.');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Modification impossible');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={(e) => void submit(e)}>
      <h2>Changer le mot de passe</h2>
      <PasswordField label="Mot de passe actuel" value={current} onChange={setCurrent} autoComplete="current-password" />
      <PasswordField label="Nouveau mot de passe" value={next} onChange={setNext} autoComplete="new-password" />
      {next.length > 0 &&
        hints.map((h) => (
          <p key={h} className="hint bad">
            {h}
          </p>
        ))}
      <PasswordField
        label="Confirmation"
        value={confirmation}
        onChange={setConfirmation}
        autoComplete="new-password"
        invalid={confirmation.length > 0 && confirmation !== next}
      />
      {confirmation.length > 0 && confirmation !== next && <p className="hint bad">Les deux mots de passe sont différents</p>}
      <p className="hint">{AVERTISSEMENT_MOT_DE_PASSE}</p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <button type="submit" disabled={busy || hints.length > 0 || next !== confirmation || next.length === 0}>
        Modifier
      </button>
    </form>
  );
}

/**
 * Nouveaux codes de secours : confirmation explicite (action irréversible), code du second facteur récent si nécessaire, puis
 * affichage UNIQUE des nouveaux codes (copie, fichier, impression).
 */
function RecoveryCodes() {
  const [codes, setCodes] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function regenerate() {
    setConfirming(false);
    setError(null);
    setBusy(true);
    try {
      const result = await api<{ recoveryCodes: string[] }>('/auth/mfa/recovery-codes/regenerate', { method: 'POST' });
      setSaved(false);
      setCodes(result.recoveryCodes);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Régénération impossible');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2>Codes de secours</h2>
      <p>Les codes de secours vous permettent de vous connecter si vous perdez votre application d’authentification. Chacun ne sert qu’une fois.</p>
      {!codes && (
        <button type="button" className="secondary" disabled={busy} onClick={() => setConfirming(true)}>
          Générer de nouveaux codes
        </button>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {codes && (
        <>
          <p className="hint">
            <strong>Affichés une seule fois</strong> : copiez-les, téléchargez-les ou imprimez-les avant de quitter cette page.
          </p>
          <SecretCodesPanel codes={codes} saved={saved} onSavedChange={setSaved} />
          <button
            type="button"
            disabled={!saved}
            onClick={() => {
              setCodes(null);
              setSaved(false);
            }}
          >
            Terminer
          </button>
        </>
      )}
      {confirming && (
        <ConfirmDialog
          title="Remplacer vos codes de secours ?"
          confirmLabel="Remplacer mes codes"
          onCancel={() => setConfirming(false)}
          onConfirm={() => void regenerate()}
        >
          <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
            <li>
              Vos codes actuels seront <strong>invalidés immédiatement</strong> et ne fonctionneront plus, sur toutes les plateformes.
            </li>
            <li>
              Cette action est <strong>irréversible</strong>.
            </li>
            <li>
              Les nouveaux codes ne seront affichés <strong>qu’une seule fois</strong> : enregistrez-les avant de quitter la page.
            </li>
          </ul>
          <p className="hint mb-0">Un code de votre application d’authentification peut vous être demandé.</p>
        </ConfirmDialog>
      )}
    </section>
  );
}

/** Ce que la fenêtre de confirmation s'apprête à faire. */
type Pending = { kind: 'one'; session: MaSession } | { kind: 'others'; count: number };

/** Sessions actives de toutes les plateformes (MC-3), avec révocation confirmée, et historique des connexions sur 90 jours. */
function Sessions() {
  const [sessions, setSessions] = useState<MaSession[]>([]);
  const [history, setHistory] = useState<LoginEvent[]>([]);
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [windowDays, setWindowDays] = useState(90);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    try {
      setSessions(ordonnerSessions(await api<MaSession[]>('/auth/sessions')));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Chargement des sessions impossible');
    }
  }, []);

  const loadHistory = useCallback(async (before?: string) => {
    const params = new URLSearchParams({ limit: '25' });
    if (before) params.set('before', before);
    try {
      const page = await api<LoginHistoryPage>(`/auth/sessions/history?${params}`);
      setHistory((current) => (before ? [...current, ...page.items] : page.items));
      setNextBefore(page.nextBefore);
      setWindowDays(page.windowDays);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Chargement de l'historique impossible");
    }
  }, []);

  useEffect(() => {
    void loadSessions();
    void loadHistory();
  }, [loadSessions, loadHistory]);

  async function confirm() {
    if (!pending) return;
    const action = pending;
    setPending(null);
    setError(null);
    setNotice(null);
    try {
      if (action.kind === 'one') {
        await api(`/auth/sessions/${action.session.id}`, { method: 'DELETE' });
        setNotice(`Session « ${deviceLabel(action.session.device)} » (${plateformeLabel(action.session.plateforme)}) révoquée.`);
      } else {
        const result = await api<{ revoked: number }>('/auth/sessions/revoke-others', { method: 'POST' });
        setNotice(messageRevocation(result.revoked));
      }
      await Promise.all([loadSessions(), loadHistory()]);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Révocation impossible');
    }
  }

  const others = sessions.filter((s) => !s.current);

  const sessionColumns: Column<MaSession>[] = [
    {
      id: 'device',
      weight: 3.4,
      header: 'Appareil',
      cell: (s) => (
        <span title={s.device} className="flex flex-wrap items-center gap-2">
          <strong>{deviceLabel(s.device)}</strong>
          {s.current && <Badge tone="ok">Cette session</Badge>}
        </span>
      ),
    },
    { id: 'plateforme', weight: 2.2, header: 'Plateforme', cell: (s) => plateformeLabel(s.plateforme) },
    { id: 'ip', weight: 1.8, header: 'Adresse IP', cell: (s) => s.ipAddress },
    {
      id: 'risk',
      weight: 1.4,
      header: 'Risque',
      cell: (s) => {
        const risk = statusStyle(SESSION_RISK, s.riskLevel);
        return <Badge tone={risk.tone}>{risk.label}</Badge>;
      },
    },
    { id: 'in', weight: 2.2, header: 'Connexion', cell: (s) => formatDateTime(s.loggedInAt) },
    { id: 'seen', weight: 2.2, header: 'Dernière activité', cell: (s) => formatDateTime(s.lastSeenAt) },
    {
      id: 'actions',
      weight: 1.4,
      // « Révoquer » tient sur une ligne
      min: 8,
      header: 'Actions',
      srOnlyHeader: true,
      align: 'right',
      cell: (s) =>
        !s.current ? (
          <button type="button" className="secondary small" onClick={() => setPending({ kind: 'one', session: s })}>
            Révoquer
          </button>
        ) : null,
    },
  ];

  const historyColumns: Column<LoginEvent>[] = [
    { id: 'at', weight: 2.4, header: 'Date', cell: (e) => formatDateTime(e.at) },
    {
      id: 'result',
      weight: 3,
      header: 'Résultat',
      cell: (e) => {
        const d = describeLoginEvent(e);
        return (
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={d.tone}>{d.label}</Badge>
            {d.detail && <span className="text-xs text-ink-2">{d.detail}</span>}
          </span>
        );
      },
    },
    { id: 'ip', weight: 2, header: 'Adresse IP', cell: (e) => e.ipAddress },
    { id: 'device', weight: 3, header: 'Appareil', cell: (e) => <span title={e.device}>{deviceLabel(e.device)}</span> },
  ];

  return (
    <>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <p role="status" className="min-h-5 text-ok">
        {notice}
      </p>

      <section aria-labelledby="sessions-actives" className="mb-8">
        <div className="mb-1 flex flex-wrap items-end justify-between gap-3">
          <h2 id="sessions-actives" className="m-0">
            Sessions actives
          </h2>
          <button type="button" className="secondary" disabled={others.length === 0} onClick={() => setPending({ kind: 'others', count: others.length })}>
            Déconnecter tous mes autres appareils
          </button>
        </div>
        <p className="mb-3 mt-0 text-ink-2">
          Toutes vos sessions, sur toutes les plateformes. Si vous n’en reconnaissez pas une, révoquez-la puis changez votre mot de passe.
        </p>
        <Card>
          <DataTable
            caption="Mes sessions actives"
            columns={sessionColumns}
            rows={sessions}
            rowId={(s) => s.id}
            rowLabel={(s) => `${deviceLabel(s.device)}, ${plateformeLabel(s.plateforme)}`}
            empty="Aucune session."
          />
        </Card>
      </section>

      <section aria-labelledby="historique">
        <h2 id="historique" className="mb-1">
          Historique des connexions
        </h2>
        <p className="mb-3 mt-0 text-ink-2">Les {windowDays} derniers jours, réussies et échouées. Visible par vous seul.</p>
        <Card>
          <DataTable
            caption="Historique de mes connexions"
            columns={historyColumns}
            rows={history}
            rowId={(e) => e.id}
            rowLabel={(e) => formatDateTime(e.at)}
            empty="Aucune connexion sur la période."
          />
          {nextBefore && (
            <div className="border-t border-line px-4 py-3 text-center">
              <button
                type="button"
                className="secondary small"
                disabled={loadingMore}
                onClick={() => {
                  setLoadingMore(true);
                  void loadHistory(nextBefore).finally(() => setLoadingMore(false));
                }}
              >
                Voir les connexions plus anciennes
              </button>
            </div>
          )}
        </Card>
      </section>

      {pending && (
        <ConfirmDialog
          title={pending.kind === 'one' ? 'Révoquer cette session' : 'Déconnecter tous mes autres appareils'}
          confirmLabel={pending.kind === 'one' ? 'Révoquer' : 'Tout déconnecter'}
          onCancel={() => setPending(null)}
          onConfirm={() => void confirm()}
        >
          {pending.kind === 'one' ? (
            <p className="m-0">
              <strong>{deviceLabel(pending.session.device)}</strong> ({pending.session.ipAddress}, {plateformeLabel(pending.session.plateforme)}) sera
              déconnecté immédiatement.
            </p>
          ) : (
            <p className="m-0">{confirmationAutres(pending.count)}</p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}
