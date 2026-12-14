'use client';

import type { Column } from '@investally/ui/components/data/data-table';
import { EventList } from '../../../../components/supervision/event-list';
import { SupervisionFrame } from '../../../../components/supervision/supervision-frame';
import { describeDenial, personLabel, type SupervisionEvent, when } from '../../../../lib/supervision';

/** Refus d'accès (D93, CPT4-4) : un compte a tenté une action sans le droit, la portée ou la plateforme voulus. */
export default function DenialsPage() {
  const columns: Column<SupervisionEvent>[] = [
    { id: 'at', weight: 1.8, header: 'Date', cell: (e) => when(e.at) },
    { id: 'user', weight: 2.6, header: 'Compte', cell: (e) => personLabel(e.user) },
    { id: 'what', weight: 3.2, header: 'Droit refusé', cell: (e) => describeDenial(e) },
    {
      id: 'origin',
      weight: 2,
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
      view="denials"
      description="Chaque refus d’accès du service des comptes, sur les 90 derniers jours : droit absent, portée insuffisante ou mauvaise plateforme. Des refus répétés d’un même compte méritent d’être signalés."
    >
      <EventList stream="denials" caption="Refus d’accès, les plus récents d’abord" columns={columns} empty="Aucun refus sur la période." />
    </SupervisionFrame>
  );
}
