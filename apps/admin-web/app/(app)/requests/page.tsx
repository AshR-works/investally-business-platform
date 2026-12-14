'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@investally/ui/components/data/badge';
import { Card } from '@investally/ui/components/data/card';
import { DataTable, type Column } from '@investally/ui/components/data/data-table';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { Modal } from '@investally/ui/components/modal';
import { PageHeading } from '@investally/ui/components/page-heading';
import { api, ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { can } from '@investally/ui/lib/permissions';
import { type AdminRequestListItem, availableDecisions, describeRequest, KIND_LABELS, STATUS_LABELS } from '../../../lib/requests';

type Decision = 'approve' | 'reject' | 'cancel';

const DECISION_TEXT: Record<Decision, { title: string; body: string; button: string; done: string; danger: boolean }> = {
  approve: {
    title: 'Approuver la demande',
    body: 'L’opération s’applique dès votre approbation et elle est tracée à votre nom. Un code récent du second facteur peut vous être demandé.',
    button: 'Approuver et appliquer',
    done: 'Demande approuvée : l’opération est appliquée.',
    danger: false,
  },
  reject: {
    title: 'Refuser la demande',
    body: 'Rien n’est appliqué. La demande est close et tracée à votre nom.',
    button: 'Refuser',
    done: 'Demande refusée.',
    danger: true,
  },
  cancel: {
    title: 'Annuler ma demande',
    body: 'Rien n’est appliqué. Vous pourrez en déposer une nouvelle.',
    button: 'Annuler la demande',
    done: 'Demande annulée.',
    danger: false,
  },
};

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString('fr-FR') : '—');

/**
 * Demandes de validation à deux (D93, CPT4-2) : un administrateur dépose une opération sensible sur un compte
 * d'administration, un SECOND administrateur l'approuve (elle s'applique alors) ou la refuse ; l'auteur peut l'annuler.
 * Une demande non tranchée expire au bout de 72 h. Le serveur revérifie chaque décision.
 */
export default function RequestsPage() {
  const { profile } = useAuth();
  const [items, setItems] = useState<AdminRequestListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ request: AdminRequestListItem; decision: Decision } | null>(null);
  const [busy, setBusy] = useState(false);
  const canRead = can(profile, 'iam.user.read');

  const load = useCallback(async () => {
    if (!canRead) return;
    try {
      setItems(await api<AdminRequestListItem[]>('/admin/requests'));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Chargement impossible');
    }
  }, [canRead]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canRead) {
    return (
      <>
        <PageHeading>Demandes</PageHeading>
        <p role="alert">Accès refusé : votre profil ne permet pas de consulter les demandes.</p>
      </>
    );
  }

  async function decide(request: AdminRequestListItem, decision: Decision) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api(`/admin/requests/${request.id}/${decision}`, { method: 'POST' });
      setNotice(DECISION_TEXT[decision].done);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Action impossible');
    } finally {
      setBusy(false);
      setDialog(null);
      await load();
    }
  }

  const pending = items.filter((r) => r.status === 'PENDING');
  const columns: Column<AdminRequestListItem>[] = [
    {
      id: 'kind',
      weight: 2.4,
      header: 'Demande',
      cell: (r) => (
        <>
          <strong>{KIND_LABELS[r.kind] ?? r.kind}</strong>
          <span className="block text-sm text-ink-2">{describeRequest(r)}</span>
        </>
      ),
    },
    {
      id: 'by',
      weight: 2,
      header: 'Demandée par',
      cell: (r) => (
        <>
          {r.requester?.displayName ?? 'Compte inconnu'}
          <span className="block text-sm text-ink-2">{when(r.requestedAt)}</span>
        </>
      ),
    },
    {
      id: 'status',
      weight: 1.6,
      header: 'Statut',
      cell: (r) => {
        const st = STATUS_LABELS[r.status] ?? { label: r.status, tone: 'neutral' as const };
        return <Badge tone={st.tone}>{st.label}</Badge>;
      },
    },
    {
      id: 'decision',
      weight: 2,
      header: 'Décision',
      cell: (r) =>
        r.status === 'PENDING' ? (
          <span className="text-sm">Expire le {when(r.expiresAt)}</span>
        ) : (
          <>
            {r.decider?.displayName ?? '—'}
            <span className="block text-sm text-ink-2">{when(r.decidedAt)}</span>
          </>
        ),
    },
    {
      id: 'actions',
      weight: 2.4,
      header: 'Actions',
      srOnlyHeader: true,
      align: 'right',
      cell: (r) => {
        const can = availableDecisions(r, profile?.userId);
        const label = `${KIND_LABELS[r.kind] ?? r.kind} : ${describeRequest(r)}`;
        return (
          <div className="flex flex-wrap justify-end gap-2">
            {can.approve && (
              <button type="button" className="small" aria-label={`Approuver : ${label}`} onClick={() => setDialog({ request: r, decision: 'approve' })}>
                Approuver
              </button>
            )}
            {can.reject && (
              <button type="button" className="small danger" aria-label={`Refuser : ${label}`} onClick={() => setDialog({ request: r, decision: 'reject' })}>
                Refuser
              </button>
            )}
            {can.cancel && (
              <button type="button" className="small secondary" aria-label={`Annuler : ${label}`} onClick={() => setDialog({ request: r, decision: 'cancel' })}>
                Annuler
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Gouvernance"
        title="Demandes"
        description="Les opérations sensibles sur un compte d’administration attendent l’approbation d’un second administrateur. Vous ne pouvez ni approuver votre propre demande ni une demande qui vous concerne."
      />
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
      <p role="status" className="m-0 mb-3 font-semibold">
        {pending.length === 0 ? 'Aucune demande en attente.' : `${pending.length} demande${pending.length > 1 ? 's' : ''} en attente.`}
      </p>
      <Card>
        <DataTable
          caption="Demandes de validation à deux (les 100 plus récentes)"
          columns={columns}
          rows={items}
          rowId={(r) => r.id}
          rowLabel={(r) => KIND_LABELS[r.kind] ?? r.kind}
          empty="Aucune demande pour le moment."
        />
      </Card>

      {dialog && (
        <Modal title={DECISION_TEXT[dialog.decision].title} onClose={() => setDialog(null)}>
          <p>
            <strong>{KIND_LABELS[dialog.request.kind] ?? dialog.request.kind}</strong> : {describeRequest(dialog.request)}
          </p>
          <p>
            Demandée par {dialog.request.requester?.displayName ?? 'un compte inconnu'} le {when(dialog.request.requestedAt)}.
          </p>
          <p>{DECISION_TEXT[dialog.decision].body}</p>
          <div className="row end">
            <button type="button" className="secondary" onClick={() => setDialog(null)}>
              Retour
            </button>
            <button
              type="button"
              disabled={busy}
              className={DECISION_TEXT[dialog.decision].danger ? 'danger' : ''}
              onClick={() => void decide(dialog.request, dialog.decision)}
            >
              {DECISION_TEXT[dialog.decision].button}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
