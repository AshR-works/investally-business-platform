'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { DataTable, type Column } from '@investally/ui/components/data/data-table';
import { api, ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { canAll } from '@investally/ui/lib/permissions';
import { SupervisionFrame } from '../../../../components/supervision/supervision-frame';
import { serviceLabel, servicesSummary, type ServiceStatus, when } from '../../../../lib/supervision';

/** État des services (D93, CPT4-4) : chaque service répond-il, et en combien de temps ? Vérifié à l'ouverture et à la demande. */
export default function ServicesPage() {
  const { profile } = useAuth();
  const allowed = canAll(profile, 'audit.log.read');
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api<{ checkedAt: string; services: ServiceStatus[] }>('/admin/supervision/services');
      setServices(res.services);
      setCheckedAt(res.checkedAt);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Vérification impossible');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) void check();
  }, [allowed, check]);

  const columns: Column<ServiceStatus>[] = [
    { id: 'service', weight: 3, header: 'Service', cell: (s) => <strong>{serviceLabel(s.service)}</strong> },
    { id: 'status', weight: 2, header: 'État', cell: (s) => (s.status === 'UP' ? <Badge tone="ok">En marche</Badge> : <Badge tone="bad">En panne</Badge>) },
    { id: 'latency', weight: 2, header: 'Temps de réponse', cell: (s) => (s.latencyMs === null ? '—' : `${s.latencyMs} ms`) },
  ];

  return (
    <SupervisionFrame
      view="services"
      description="Le service des comptes (et sa base) et chaque service déclaré sur le serveur. Un service qui ne répond pas en 2 secondes est réputé en panne."
    >
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <p role="status" className="m-0 font-semibold">
          {busy ? 'Vérification…' : checkedAt ? `${servicesSummary(services)} Vérifié le ${when(checkedAt)}.` : ''}
        </p>
        <button type="button" className="secondary ml-auto" disabled={busy} onClick={() => void check()}>
          Vérifier de nouveau
        </button>
      </div>
      <Card>
        <DataTable
          caption="État des services"
          columns={columns}
          rows={services}
          rowId={(s) => s.service}
          rowLabel={(s) => serviceLabel(s.service)}
          empty={busy ? 'Vérification…' : 'Aucun service.'}
        />
      </Card>
    </SupervisionFrame>
  );
}
