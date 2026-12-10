'use client';

import { ReactNode } from 'react';
import { Gate } from '@investally/ui/components/gate';
import { AdminShell } from '../../components/admin-shell';

/** Cadre des pages connectées de l'application Administration : rien n'est affiché avant la connexion avec second facteur, puis la page est placée dans la coque Administration. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Gate allow={['ready']}>
      <AdminShell>{children}</AdminShell>
    </Gate>
  );
}
