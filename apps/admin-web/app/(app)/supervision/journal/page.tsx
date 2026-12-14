'use client';

import type { Column } from '@investally/ui/components/data/data-table';
import { EventList } from '../../../../components/supervision/event-list';
import { SupervisionFrame } from '../../../../components/supervision/supervision-frame';
import { describeJournal, personLabel, type SupervisionEvent, when } from '../../../../lib/supervision';

/** Journal des actions sur les comptes (D93, CPT4-4 option C) : invitations, rôles, coupures, réinitialisations, demandes à deux. */
export default function JournalPage() {
  const columns: Column<SupervisionEvent>[] = [
    { id: 'at', weight: 1.8, header: 'Date', cell: (e) => when(e.at) },
    { id: 'by', weight: 2.6, header: 'Auteur', cell: (e) => personLabel(e.user) },
    {
      id: 'action',
      weight: 3.4,
      header: 'Action',
      cell: (e) => {
        const d = describeJournal(e);
        return (
          <>
            <strong>{d.action}</strong>
            <span className="block text-sm text-ink-2">{d.detail}</span>
          </>
        );
      },
    },
    { id: 'origin', weight: 1.8, header: 'Provenance', cell: (e) => e.ipAddress },
  ];
  return (
    <SupervisionFrame
      view="journal"
      description="Toutes les actions sur les comptes, sur les 90 derniers jours : invitations, rôles, désactivations, réinitialisations, coupures de sessions, exports, demandes à deux et alertes de secours. Aucune donnée métier."
    >
      <EventList
        stream="journal"
        caption="Journal des comptes, les actions les plus récentes d’abord"
        columns={columns}
        empty="Aucune action sur la période."
      />
    </SupervisionFrame>
  );
}
