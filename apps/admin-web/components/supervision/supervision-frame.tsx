'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { PageHeading } from '@investally/ui/components/page-heading';
import { useAuth } from '@investally/ui/lib/auth-context';
import { canAll } from '@investally/ui/lib/permissions';
import { SUPERVISION_VIEWS } from '../../lib/supervision';

/**
 * Cadre commun des écrans de supervision (D93, CPT4-4) : titre, sous-menu des cinq vues (liens, la vue courante est
 * annoncée) et refus net si le profil n'a pas le droit de la vue. Lecture seule : aucun bouton d'action ici.
 */
export function SupervisionFrame({
  view,
  description,
  children,
}: {
  view: (typeof SUPERVISION_VIEWS)[number]['id'];
  description: string;
  children: ReactNode;
}) {
  const { profile } = useAuth();
  const pathname = usePathname();
  const current = SUPERVISION_VIEWS.find((v) => v.id === view)!;
  const views = SUPERVISION_VIEWS.filter((v) => canAll(profile, v.permission));

  if (!canAll(profile, current.permission)) {
    return (
      <>
        <PageHeading>{current.label}</PageHeading>
        <p role="alert">Accès refusé : la supervision est réservée au superviseur et aux administrateurs des comptes.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Supervision" title={current.label} description={description} />
      <nav aria-label="Vues de la supervision" className="mb-5 flex flex-wrap gap-2">
        {views.map((v) => (
          <Link
            key={v.id}
            href={v.href}
            aria-current={pathname === v.href ? 'page' : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-[length:var(--text-sm)] font-medium no-underline ${pathname === v.href ? 'border-brand bg-brand text-brand-ink' : 'border-line-strong text-ink-2 hover:bg-surface hover:text-ink'}`}
          >
            {v.label}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
