'use client';

import { Badge } from '@investally/ui/components/data/badge';
import type { Column } from '@investally/ui/components/data/data-table';
import { EventList } from '../../../../components/supervision/event-list';
import { SupervisionFrame } from '../../../../components/supervision/supervision-frame';
import { describeLogin, personLabel, type SupervisionEvent, when } from '../../../../lib/supervision';

/** Connexions réussies et échouées de tous les comptes (D93, CPT4-4) : qui, quand, d'où, sur quelle plateforme. */
export default function LoginsPage() {
  const columns: Column<SupervisionEvent>[] = [
    { id: 'at', weight: 1.8, header: 'Date', cell: (e) => when(e.at) },
    { id: 'user', weight: 2.6, header: 'Compte', cell: (e) => personLabel(e.user) },
    {
      id: 'result',
      weight: 2.4,
      header: 'Résultat',
      cell: (e) => {
        const d = describeLogin(e);
        return (
          <>
            <Badge tone={d.tone}>{d.result}</Badge>
            <span className="block text-sm text-ink-2">{d.detail}</span>
          </>
        );
      },
    },
    {
      id: 'origin',
      weight: 2.4,
      header: 'Provenance',
      cell: (e) => (
        <>
          {e.ipAddress}
          <span className="block text-sm text-ink-2">{e.device}</span>
        </>
      ),
    },
  ];
  return (
    <SupervisionFrame
      view="logins"
      description="Connexions réussies et échouées de tous les comptes, sur toutes les plateformes, sur les 90 derniers jours. Une adresse inconnue apparaît sans compte."
    >
      <EventList stream="logins" caption="Connexions, les plus récentes d’abord" columns={columns} empty="Aucune connexion sur la période." />
    </SupervisionFrame>
  );
}
