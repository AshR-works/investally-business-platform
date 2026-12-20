'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './icon';
import { PageHeading } from './page-heading';

/**
 * Patron d'accueil commun aux plateformes séparées (D125, option C ; EXD-05, CAD-H1-3), repris de la vue d'ensemble du CRM :
 * salutation et contexte, zone « À faire » à chiffres réels, modules en tuiles par rubrique, « À venir » grisé. Générique : chaque
 * plateforme fournit ses rubriques, ses tuiles et ses compteurs (aucun écran métier ici, règle testée par l'architecture).
 */

/** En-tête de l'accueil : domaine, « Bonjour … » (titre de la page), contexte (société, exercice…) et choix éventuel. */
export function EnteteAccueil({ domaine, prenom, contexte, actions }: { domaine: string; prenom: string; contexte?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1">
        <p className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">{domaine}</p>
        <PageHeading title="Accueil" className="m-0 mt-2 text-[length:var(--text-2xl)]">
          {`Bonjour ${prenom}`.trim()}
        </PageHeading>
        {contexte && <div className="m-0 mt-1 text-ink-2">{contexte}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export type TonCarte = 'neutre' | 'attention' | 'alerte' | 'ok';

export interface CarteAFaire {
  id: string;
  libelle: string;
  /** Valeur principale (un nombre ou un état court). */
  valeur: string;
  /** Phrase sous la valeur. */
  detail?: string;
  /** Lien vers la liste concernée ; sans lien, la carte n'est pas cliquable. */
  href?: string;
  ton?: TonCarte;
}

const TONS: Record<TonCarte, string> = {
  neutre: 'text-ink',
  attention: 'text-[color:var(--warn)]',
  alerte: 'text-[color:var(--bad)]',
  ok: 'text-[color:var(--ok)]',
};

/** Zone « À faire » : une carte par chiffre réel, chacune menant à la liste concernée. Rien n'est affiché sans carte. */
export function AFaire({ titre = 'À faire', cartes, vide }: { titre?: string; cartes: readonly CarteAFaire[]; vide?: string }) {
  return (
    <section aria-labelledby="accueil-a-faire" className="mt-2">
      <h2 id="accueil-a-faire" className="mb-3 text-lg">
        {titre}
      </h2>
      {cartes.length === 0 ? (
        <p className="text-ink-2">{vide ?? 'Rien à signaler.'}</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4 p-0">
          {cartes.map((c) => {
            const contenu = (
              <>
                <span className="block text-sm font-semibold text-ink-2">{c.libelle}</span>
                <span className={`mt-1 block text-[length:var(--text-2xl)] font-bold leading-tight ${TONS[c.ton ?? 'neutre']}`}>{c.valeur}</span>
                {c.detail && <span className="mt-1 block text-xs text-ink-2">{c.detail}</span>}
              </>
            );
            const classe = 'block h-full rounded-panel border border-line-strong bg-surface p-5 text-ink no-underline shadow-[var(--shadow-1)]';
            return (
              <li key={c.id}>
                {c.href ? (
                  <Link href={c.href} className={`${classe} hover:bg-surface-2`}>
                    {contenu}
                  </Link>
                ) : (
                  <div className={classe}>{contenu}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export interface TuileModule {
  id: string;
  libelle: string;
  description: string;
  href: string;
  icone: IconName;
}

/** Modules en tuiles regroupées par rubrique (une rubrique sans tuile n'est pas affichée). */
export function ModulesParRubrique({
  titre = 'Vos modules',
  rubriques,
}: {
  titre?: string;
  rubriques: readonly { rubrique: string; tuiles: readonly TuileModule[] }[];
}) {
  const pleines = rubriques.filter((r) => r.tuiles.length > 0);
  return (
    <section aria-labelledby="accueil-modules" className="mt-10">
      <h2 id="accueil-modules" className="mb-3 text-lg">
        {titre}
      </h2>
      {pleines.length === 0 ? (
        <p className="text-ink-2">Votre profil n’a accès à aucun module pour le moment.</p>
      ) : (
        <div className="flex flex-col gap-8">
          {pleines.map(({ rubrique, tuiles }, i) => (
            <section key={rubrique} aria-labelledby={`accueil-rubrique-${i}`}>
              <h3 id={`accueil-rubrique-${i}`} className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-ink-2">
                {rubrique}
              </h3>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4 p-0">
                {tuiles.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={m.href}
                      className="flex h-full items-start gap-4 rounded-panel border border-line-strong bg-surface p-5 text-ink no-underline shadow-[var(--shadow-1)] hover:bg-surface-2"
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-control bg-brand-soft text-brand-strong">
                        <Icon name={m.icone} />
                      </span>
                      <span>
                        <span className="block font-semibold">{m.libelle}</span>
                        <span className="block text-xs text-ink-2">{m.description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

/** Modules à venir, grisés, sans lien ni date promise. */
export function AVenir({ modules }: { modules: readonly { id: string; libelle: string; description: string; icone: IconName }[] }) {
  if (modules.length === 0) return null;
  return (
    <section aria-labelledby="accueil-a-venir" className="mt-10">
      <h2 id="accueil-a-venir" className="mb-3 text-lg">
        À venir
      </h2>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4 p-0">
        {modules.map((m) => (
          <li key={m.id} className="flex items-start gap-4 rounded-panel border border-dashed border-line-strong bg-transparent p-5 text-ink-2">
            <span className="grid size-11 shrink-0 place-items-center rounded-control bg-surface-2 text-ink-2">
              <Icon name={m.icone} />
            </span>
            <span>
              <span className="block font-semibold">{m.libelle}</span>
              <span className="block text-xs">{m.description}</span>
              <span className="mt-2 inline-block rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink-2">Bientôt disponible</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
