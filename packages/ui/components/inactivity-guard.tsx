'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { refreshAccessToken } from '../lib/api';
import {
  ACTIVITY_WRITE_MS,
  activityKey,
  effectiveLimitMs,
  formatRemaining,
  idleState,
  isRealGesture,
  LOGOUT_REASON_KEY,
  needsKeepAlive,
  readStamp,
  refreshKey,
  remainingSeconds,
  shouldAnnounce,
  TRIAL_MINUTES_KEY,
} from '../lib/inactivity';

const GESTURES = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove', 'scroll'] as const;

function store(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* stockage indisponible (navigation privée stricte) : chaque onglet mesure alors seul */
  }
}
function load(key: string, fallback: number): number {
  try {
    return readStamp(localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

/**
 * Surveille l'inactivité d'une session prête (IW-3) : avertit deux minutes avant l'échéance dans une fenêtre « Rester connecté »
 * (focus sur ce bouton, Échap le déclenche aussi, compte à rebours annoncé à l'ouverture puis à 60, 30 et 10 s), entretient la
 * session tant que l'utilisateur agit, et déconnecte à l'échéance. Le geste qui ferme la fenêtre compte comme une activité.
 */
export function InactivityGuard({ platform, limitMs: platformLimitMs, onExpire }: { platform: string; limitMs: number; onExpire: () => Promise<void> }) {
  const [limitMs] = useState(() => {
    try {
      return effectiveLimitMs(platformLimitMs, window.location.hostname, localStorage.getItem(TRIAL_MINUTES_KEY));
    } catch {
      return platformLimitMs;
    }
  });
  const activity = activityKey(platform);
  const refreshed = refreshKey(platform);
  const memory = useRef({ activity: Date.now(), refresh: Date.now(), written: 0 });
  const [remaining, setRemaining] = useState<number | null>(null);
  const enAvertissement = remaining !== null;
  const [announcement, setAnnouncement] = useState('');
  const announced = useRef<number | null>(null);
  // Drapeau synchrone : l'avertissement est ouvert dès que l'horloge le décide, sans attendre que React ait réarmé les écouteurs.
  const warning = useRef(false);
  const expiring = useRef(false);
  const stayButton = useRef<HTMLButtonElement>(null);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  const markActivity = useCallback(
    (now = Date.now()) => {
      memory.current.activity = now;
      if (now - memory.current.written >= ACTIVITY_WRITE_MS) {
        memory.current.written = now;
        store(activity, now);
      }
    },
    [activity],
  );

  const keepAlive = useCallback(
    async (now = Date.now()) => {
      memory.current.refresh = now;
      store(refreshed, now);
      await refreshAccessToken();
    },
    [refreshed],
  );

  const stay = useCallback(() => {
    const now = Date.now();
    memory.current.written = 0;
    warning.current = false;
    markActivity(now);
    setRemaining(null);
    announced.current = null;
    setAnnouncement('Session prolongée.');
    void keepAlive(now);
  }, [keepAlive, markActivity]);

  // Point de départ : la connexion vaut activité et rafraîchissement.
  useEffect(() => {
    const now = Date.now();
    memory.current = { activity: now, refresh: now, written: now };
    store(activity, now);
    store(refreshed, now);
  }, [activity, refreshed]);

  // Gestes de cet onglet. Pendant l'avertissement, seul un choix explicite prolonge (un mouvement de souris fortuit ne cache pas la fenêtre).
  // Les `mousemove` artificiels du navigateur (contenu qui bouge sous un curseur immobile) ne comptent pas.
  useEffect(() => {
    const onGesture = (event: Event) => {
      if (!warning.current && isRealGesture(event as MouseEvent)) markActivity();
    };
    for (const name of GESTURES) window.addEventListener(name, onGesture, { passive: true, capture: true });
    return () => {
      for (const name of GESTURES) window.removeEventListener(name, onGesture, { capture: true });
    };
  }, [markActivity]);

  // Horloge : une seconde pendant l'avertissement, quinze sinon. Les autres onglets sont lus dans le stockage partagé.
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const shared = Math.max(memory.current.activity, load(activity, memory.current.activity));
      memory.current.refresh = Math.max(memory.current.refresh, load(refreshed, memory.current.refresh));
      const state = idleState(now, shared, limitMs);
      if (state.kind === 'expired') {
        if (expiring.current) return;
        expiring.current = true;
        try {
          sessionStorage.setItem(LOGOUT_REASON_KEY, 'inactivite');
        } catch {
          /* message facultatif */
        }
        void expire.current();
        return;
      }
      if (state.kind === 'warning') {
        const seconds = remainingSeconds(state.remainingMs);
        if (shouldAnnounce(announced.current, seconds)) setAnnouncement(`Vous serez déconnecté dans ${formatRemaining(state.remainingMs)} faute d'activité.`);
        announced.current = seconds;
        warning.current = true;
        setRemaining(state.remainingMs);
        return;
      }
      if (announced.current !== null) {
        announced.current = null;
        warning.current = false;
        setRemaining(null);
      }
      if (needsKeepAlive(now, shared, memory.current.refresh)) void keepAlive(now);
    };
    tick();
    const id = window.setInterval(tick, remaining === null ? 15_000 : 1_000);
    const onStorage = (event: StorageEvent) => {
      if (event.key === activity || event.key === refreshed) tick();
    };
    // Un onglet en arrière-plan voit ses minuteries ralenties par le navigateur (jusqu'à une par minute) : au retour, l'échéance est
    // réévaluée aussitôt, pour ne jamais montrer une page dont la session aurait déjà dû être fermée.
    const onReturn = () => {
      if (document.visibilityState === 'visible') tick();
    };
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
    };
    // Voulu : la minuterie ne se recrée qu'au passage en avertissement (une seconde) ou au retour à la normale (quinze secondes),
    // pas à chaque seconde décomptée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity, refreshed, limitMs, keepAlive, enAvertissement]);

  useEffect(() => {
    if (enAvertissement) stayButton.current?.focus();
  }, [enAvertissement]);

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      {remaining !== null && (
        <div className="overlay" role="presentation">
          <div
            className="dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="inactivite-titre"
            aria-describedby="inactivite-texte"
            onKeyDown={(event) => {
              if (event.key === 'Escape') stay();
              if (event.key === 'Tab') {
                // Deux boutons : le focus reste dans la fenêtre.
                const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
                const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
                event.preventDefault();
                buttons[(index + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length]?.focus();
              }
            }}
          >
            <div className="dialog-head">
              <h2 id="inactivite-titre">Toujours là ?</h2>
            </div>
            <div className="dialog-body">
              <p id="inactivite-texte">
                Sans activité de votre part, vous serez déconnecté dans <strong>{formatRemaining(remaining)}</strong>. Vos saisies non enregistrées seraient
                perdues.
              </p>
              <div className="row end mb-4">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    expiring.current = true;
                    void expire.current();
                  }}
                >
                  Se déconnecter
                </button>
                <button type="button" ref={stayButton} onClick={stay}>
                  Rester connecté
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
