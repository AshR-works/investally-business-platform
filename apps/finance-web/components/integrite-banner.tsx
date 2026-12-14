'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { canAll } from '@investally/ui/lib/permissions';
import { AlerteIntegrite, conduiteATenir, DROIT_ALERTES, ligneAlerte, titreAlertes } from '../lib/integrite';

/** Relecture toutes les cinq minutes : un contrôle lancé pendant la journée apparaît sans recharger la page. */
const REFRESH_MS = 5 * 60_000;

/**
 * Bandeau rouge d'intégrité des écritures (D223, D104), sur toutes les pages de la Finance, pour ceux qui consultent les contrôles. Il reste
 * affiché tant que le dernier contrôle d'un dossier est en défaut, ou qu'aucun contrôle n'a eu lieu depuis 48 h ; personne ne peut le
 * masquer ni l'acquitter : seul un contrôle conforme le lève.
 */
export function IntegriteBanner() {
  const { profile } = useAuth();
  const allowed = canAll(profile, DROIT_ALERTES);
  const [alertes, setAlertes] = useState<AlerteIntegrite[]>([]);

  const load = useCallback(async () => {
    try {
      setAlertes(await api<AlerteIntegrite[]>('/controles-chaine/alertes'));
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

  if (!allowed || alertes.length === 0) return null;

  return (
    <section
      role="alert"
      aria-labelledby="alerte-integrite"
      className="mx-6 mt-4 rounded-panel border-2 border-bad bg-bad-bg px-5 py-4 text-ink max-[900px]:mx-4"
    >
      <h2 id="alerte-integrite" className="m-0 text-[length:var(--text-md)] text-bad">
        {titreAlertes(alertes)}
      </h2>
      <p className="m-0 mt-1">{conduiteATenir(alertes)}</p>
      <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
        {alertes.map((a) => (
          <li key={a.dossierId} className="rounded-control bg-surface px-3 py-2">
            {ligneAlerte(a)}
          </li>
        ))}
      </ul>
    </section>
  );
}
