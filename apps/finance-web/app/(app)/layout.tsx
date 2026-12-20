'use client';

import { ReactNode } from 'react';
import { Gate } from '@investally/ui/components/gate';
import { FinanceShell } from '../../components/finance-shell';
import { SocieteProvider } from '../../components/societe-context';

/** Cadre des pages connectées de l'application Finance : rien n'est affiché avant la connexion avec second facteur, puis la page est placée dans la coque Finance, avec la société choisie (G-c). */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Gate allow={['ready']}>
      <SocieteProvider>
        <FinanceShell>{children}</FinanceShell>
      </SocieteProvider>
    </Gate>
  );
}
