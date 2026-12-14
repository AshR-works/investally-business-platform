'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { DataTable, type Column } from '@investally/ui/components/data/data-table';
import { api, ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { canAll } from '@investally/ui/lib/permissions';
import { SupervisionFrame } from '../../../components/supervision/supervision-frame';
import { type ActiveSession, plateformeLabel, RISK, when } from '../../../lib/supervision';

/** Sessions ouvertes de tous les comptes, sur toutes les plateformes (D93, CPT4-4) : qui, depuis quand, d'où. Lecture seule. */
export default function ActiveSessionsPage() {
  const { profile } = useAuth();
  const allowed = canAll(profile, 'iam.session.read');
  const [items, setItems] = useState<ActiveSession[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!allowed) return;
    api<{ items: ActiveSession[]; truncated: boolean }>('/admin/supervision/sessions')
      .then((res) => {
        setItems(res.items);
        setTruncated(res.truncated);
        setError(null);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Chargement impossible'))
      .finally(() => setLoaded(true));
  }, [allowed]);

  const columns: Column<ActiveSession>[] = [
    {
      id: 'user',
      weight: 2.6,
      header: 'Compte',
      cell: (s) => (
        <>
          <strong>{s.user.displayName}</strong>
          <span className="block text-sm text-ink-2">{s.user.email}</span>
        </>
      ),
    },
    { id: 'plateforme', weight: 1.4, header: 'Plateforme', cell: (s) => plateformeLabel(s.plateforme) },
    {
      id: 'since',
      weight: 2,
      header: 'Ouverte le',
      cell: (s) => (
        <>
          {when(s.loggedInAt)}
          <span className="block text-sm text-ink-2">Activité : {when(s.lastSeenAt)}</span>
        </>
      ),
    },
    {
      id: 'origin',
      weight: 2.4,
      header: 'Provenance',
      cell: (s) => (
        <>
          {s.ipAddress}
          <span className="block text-sm text-ink-2">{s.device}</span>
        </>
      ),
    },
    {
      id: 'risk',
      weight: 1.6,
      header: 'Risque',
      cell: (s) => {
        const risk = RISK[s.riskLevel] ?? { label: s.riskLevel, tone: 'neutral' as const };
        return (
          <>
            <Badge tone={risk.tone}>{risk.label}</Badge>
            {!s.mfaVerified && <span className="block text-sm text-ink-2">Second facteur non vérifié</span>}
          </>
        );
      },
    },
  ];

  return (
    <SupervisionFrame
      view="sessions"
      description="Toutes les sessions ouvertes, sur toutes les plateformes : qui, depuis quand et d’où. Lecture seule : pour couper une session, un administrateur des comptes passe par la page Utilisateurs."
    >
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <p role="status" className="m-0 mb-3 font-semibold">
        {!loaded
          ? 'Chargement…'
          : `${items.length} session${items.length > 1 ? 's' : ''} ouverte${items.length > 1 ? 's' : ''}${truncated ? ' (les 500 plus récentes seulement)' : ''}.`}
      </p>
      <Card>
        <DataTable
          caption="Sessions ouvertes, les plus actives d’abord"
          columns={columns}
          rows={items}
          rowId={(s) => s.id}
          rowLabel={(s) => s.user.displayName}
          empty={loaded ? 'Aucune session ouverte.' : 'Chargement…'}
        />
      </Card>
    </SupervisionFrame>
  );
}
