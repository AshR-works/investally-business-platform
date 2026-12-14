'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card } from '@investally/ui/components/data/card';
import { DataTable, type Column } from '@investally/ui/components/data/data-table';
import { api, ApiError } from '@investally/ui/lib/api';
import type { EventPage, SupervisionEvent } from '../../lib/supervision';

const PAGE_SIZE = 50;

/**
 * Liste d'un flux du journal (connexions, refus ou journal des comptes) : 50 lignes, puis « Afficher les suivantes »
 * avec le curseur du serveur. Fenêtre de 90 jours, du plus récent au plus ancien.
 */
export function EventList({
  stream,
  caption,
  columns,
  empty,
}: {
  stream: 'logins' | 'denials' | 'journal';
  caption: string;
  columns: Column<SupervisionEvent>[];
  empty: string;
}) {
  const [items, setItems] = useState<SupervisionEvent[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [windowDays, setWindowDays] = useState(90);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (before: string | null) => {
      setBusy(true);
      try {
        const query = new URLSearchParams({ limit: String(PAGE_SIZE), ...(before ? { before } : {}) });
        const page = await api<EventPage>(`/admin/supervision/${stream}?${query}`);
        setItems((current) => (before ? [...current, ...page.items] : page.items));
        setNext(page.nextBefore);
        setWindowDays(page.windowDays);
        setError(null);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Chargement impossible');
      } finally {
        setBusy(false);
      }
    },
    [stream],
  );

  useEffect(() => {
    void load(null);
  }, [load]);

  return (
    <>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <p role="status" className="m-0 mb-3 text-ink-2">
        {busy && items.length === 0
          ? 'Chargement…'
          : `${items.length} ligne${items.length > 1 ? 's' : ''} affichée${items.length > 1 ? 's' : ''} (${windowDays} derniers jours).`}
      </p>
      <Card>
        <DataTable caption={caption} columns={columns} rows={items} rowId={(r) => r.id} rowLabel={(r) => r.at} empty={busy ? 'Chargement…' : empty} />
      </Card>
      {next && (
        <div className="row end mt-3">
          <button type="button" className="secondary" disabled={busy} onClick={() => void load(next)}>
            Afficher les suivantes
          </button>
        </div>
      )}
    </>
  );
}
