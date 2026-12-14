'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { usePlatform } from '../../lib/platform';
import { PageHeading } from '../page-heading';

/**
 * En-tête de page du design : fil d'Ariane (retour à l'accueil de la plateforme, absent sur l'accueil lui-même), domaine, titre (qui renseigne aussi le titre du
 * document), description et actions principales à droite.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  stacked = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  stacked?: boolean;
}) {
  const { homeLabel } = usePlatform();
  const atHome = usePathname() === '/';
  return (
    <header className="mb-6">
      <nav aria-label="Fil d’Ariane">
        <ol className="m-0 flex list-none items-center gap-3 p-0 text-xs text-ink-2">
          {!atHome && (
            <li>
              <Link href="/" className="border-r border-line-strong pr-3 font-semibold text-brand-strong no-underline hover:underline">
                ← {homeLabel}
              </Link>
            </li>
          )}
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      {eyebrow && <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">{eyebrow}</p>}
      {/* Pages de liste : actions à droite du titre. Fiches (`stacked`) : un bloc horizontal pleine largeur, puis la rangée d'actions en dessous (cinq boutons ne tiennent pas à côté d'un titre). */}
      <div className={`flex gap-x-6 gap-y-4 ${stacked ? 'flex-col' : 'flex-wrap items-end'} ${eyebrow ? '' : 'mt-4'}`}>
        <div className="min-w-0 flex-1">
          <PageHeading className="m-0 text-[length:var(--text-2xl)]">{title}</PageHeading>
          {description && <p className={`m-0 mt-1 text-ink-2 ${stacked ? 'max-w-none' : 'max-w-prose'}`}>{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
