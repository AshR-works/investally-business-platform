'use client';

import { useCallback, useEffect, useState } from 'react';
import { Modal } from '@investally/ui/components/modal';
import { api, ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { canAll } from '@investally/ui/lib/permissions';
import { canAcknowledge, type EmergencyAlertView, personLabel, plateformeLabel, when } from '../lib/supervision';

/** Relecture toutes les minutes : une connexion du compte de secours apparaît sans recharger la page. */
const REFRESH_MS = 60_000;

/**
 * Bandeau rouge des connexions du compte de secours (D93, CPT4-5) : affiché à tous les administrateurs et au superviseur
 * tant qu'une alerte n'est pas acquittée. Un administrateur des comptes l'acquitte, jamais le compte de secours pour
 * sa propre connexion (le serveur le refuse aussi). Un e-mail est en outre parti à chaque compte d'administration.
 */
export function EmergencyBanner() {
  const { profile } = useAuth();
  const allowed = canAll(profile, 'audit.log.read');
  const canUpdate = canAll(profile, 'iam.user.update');
  const [alerts, setAlerts] = useState<EmergencyAlertView[]>([]);
  const [confirm, setConfirm] = useState<EmergencyAlertView | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setAlerts((await api<{ items: EmergencyAlertView[] }>('/admin/alerts')).items);
    } catch {
      // Le bandeau ne bloque jamais la page ; la prochaine relecture réessaie.
    }
  }, []);

  useEffect(() => {
    if (!allowed) return;
    void load();
    const timer = window.setInterval(() => void load(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [allowed, load]);

  if (!allowed || (alerts.length === 0 && !notice)) return null;

  async function acknowledge(alert: EmergencyAlertView) {
    setBusy(true);
    setError(null);
    try {
      await api(`/admin/alerts/${alert.id}/acknowledge`, { method: 'POST' });
      setNotice('Alerte acquittée. L’acquittement est tracé à votre nom.');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Acquittement impossible');
    } finally {
      setBusy(false);
      setConfirm(null);
      await load();
    }
  }

  return (
    <>
      {notice && alerts.length === 0 && (
        <p role="status" className="notice mx-6 mt-4 max-[900px]:mx-4">
          {notice}
        </p>
      )}
      {alerts.length > 0 && (
        <section
          role="alert"
          aria-labelledby="alerte-secours"
          className="mx-6 mt-4 rounded-panel border-2 border-bad bg-bad-bg px-5 py-4 text-ink max-[900px]:mx-4"
        >
          <h2 id="alerte-secours" className="m-0 text-[length:var(--text-md)] text-bad">
            {alerts.length === 1 ? 'Le compte de secours s’est connecté' : `Le compte de secours s’est connecté ${alerts.length} fois`}
          </h2>
          <p className="m-0 mt-1">Si ces connexions n’étaient pas prévues, désactivez le compte de secours (page Utilisateurs) et prévenez la Direction.</p>
          {notice && (
            <p role="status" className="m-0 mt-2">
              {notice}
            </p>
          )}
          {error && <p className="m-0 mt-2 font-semibold text-bad">{error}</p>}
          <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
            {alerts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-control bg-surface px-3 py-2">
                <span className="min-w-0 flex-1">
                  <strong>{when(a.occurredAt)}</strong> · {plateformeLabel(a.plateforme)} · {a.ipAddress} · {a.device}
                  <span className="block text-sm text-ink-2">{personLabel(a.user)}</span>
                </span>
                {canAcknowledge(a, profile?.userId, canUpdate) && (
                  <button type="button" className="small" aria-label={`Acquitter l’alerte du ${when(a.occurredAt)}`} onClick={() => setConfirm(a)}>
                    Acquitter
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {confirm && (
        <Modal title="Acquitter l’alerte" onClose={() => setConfirm(null)}>
          <p>
            Connexion du compte de secours le <strong>{when(confirm.occurredAt)}</strong>, depuis {confirm.ipAddress} ({confirm.device}).
          </p>
          <p>
            Acquitter, c’est déclarer que cette connexion est connue et traitée. L’alerte disparaît du bandeau de tous ; l’acquittement est tracé à votre nom.
          </p>
          <div className="row end">
            <button type="button" className="secondary" onClick={() => setConfirm(null)}>
              Retour
            </button>
            <button type="button" disabled={busy} onClick={() => void acknowledge(confirm)}>
              Acquitter l’alerte
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
