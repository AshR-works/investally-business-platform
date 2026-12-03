'use client';

import { ReactNode } from 'react';
import { Gate } from '@investally/ui/components/gate';
import { HrShell } from '../../components/hr-shell';

/** Cadre des pages connectées de l'application RH : rien n'est affiché avant la connexion avec second facteur, puis la page est placée dans la coque RH. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Gate allow={['ready']}>
      <HrShell>{children}</HrShell>
    </Gate>
  );
}
