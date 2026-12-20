'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { Icon, type IconName } from '@investally/ui/components/icon';
import { useAuth } from '@investally/ui/lib/auth-context';
import { ACCOUNT_PATH } from '@investally/ui/lib/mon-compte';
import { can, roleLabel } from '@investally/ui/lib/permissions';
import { applyTheme, effectiveTheme, readTheme } from '@investally/ui/lib/theme';
import { DROIT_SAISIR } from '../lib/ecritures';
import { activeNav, navParRubrique, rolePrincipal, visibleNav } from '../lib/nav';
import { EVENEMENT_NOUVELLE_PIECE } from '../lib/saisie-rapide';
import { demandeUneSociete, LIBELLE_GROUPE, optionsDuChoix } from '../lib/societe';
import { IntegriteBanner } from './integrite-banner';
import { useSociete } from './societe-context';

/**
 * Coque de l'application Finance (D100, R1a-1), reprise de celle de l'Administration (D86) : menu propre à la Finance à gauche (tiroir sur
 * téléphone), barre supérieure avec le nom de la plateforme, le thème clair ou sombre, la personne connectée et la déconnexion. Aucune autre
 * plateforme n'est listée : chaque plateforme a sa propre application et sa propre session. G-c (D124 G-9, D125) : menu par rubriques,
 * choix de la société dans l'en-tête (avec « Groupe Investally » pour la portée groupe), rôle principal seul dans l'en-tête.
 */
export function FinanceShell({ children }: { children: ReactNode }) {
  const { profile, logout } = useAuth();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const items = visibleNav(profile);
  const active = activeNav(items, pathname);
  const accueilNav = items.find((item) => !item.rubrique);
  const { choix } = useSociete();
  const roles = rolePrincipal(profile?.roles ?? []);
  const initials = (profile?.displayName ?? '?')
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  useEffect(() => setDrawer(false), [pathname]);
  /** F2 : nouvelle pièce depuis n'importe quel écran de la Finance, pour qui peut saisir (R1f-1, D114). */
  const router = useRouter();
  const peutSaisir = can(profile, DROIT_SAISIR);
  useEffect(() => {
    if (!peutSaisir) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'F2' || event.ctrlKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      if (pathname === '/ecritures') window.dispatchEvent(new Event(EVENEMENT_NOUVELLE_PIECE));
      else router.push('/ecritures?nouvelle=1');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [peutSaisir, pathname, router]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setDrawer(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  return (
    <div className="grid min-h-screen bg-canvas p-3 text-ink max-[900px]:grid-cols-[minmax(0,1fr)] max-[900px]:p-0 min-[901px]:grid-cols-[272px_minmax(0,1fr)] min-[901px]:gap-3">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:shadow-[var(--shadow-2)]"
      >
        Aller au contenu
      </a>

      {drawer && <div className="fixed inset-0 z-30 bg-black/50 min-[901px]:hidden" aria-hidden="true" onClick={() => setDrawer(false)} />}

      <aside
        id="navigation"
        aria-label="Barre latérale"
        className={`flex flex-col gap-1 overflow-y-auto px-4 py-4 min-[901px]:sticky min-[901px]:top-3 min-[901px]:h-[calc(100vh-24px)] max-[900px]:fixed max-[900px]:inset-y-0 max-[900px]:left-0 max-[900px]:z-40 max-[900px]:w-72 max-[900px]:bg-surface max-[900px]:shadow-[var(--shadow-3)] max-[900px]:transition-transform ${drawer ? '' : 'max-[900px]:invisible max-[900px]:-translate-x-full'}`}
      >
        <Link href="/" aria-label="Investally Finance — accueil" className="mb-1 block rounded-control px-3 py-1">
          <img src="/brand/logo-investally-rectangle.png" alt="" width={1000} height={299} className="logo-img h-auto w-[150px]" />
        </Link>
        <p className="m-0 mb-4 px-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">Finance</p>

        <nav aria-label="Navigation principale" className="flex w-full flex-1 flex-col gap-0.5">
          {accueilNav && <NavLink href={accueilNav.href} icon={accueilNav.icon} label={accueilNav.label} current={active?.id === accueilNav.id} />}
          {navParRubrique(items).map(({ rubrique, items: liens }) => (
            <div key={rubrique} role="group" aria-labelledby={`rubrique-${rubrique}`} className="mt-3 flex flex-col gap-0.5">
              <p id={`rubrique-${rubrique}`} className="m-0 mb-1 px-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">
                {rubrique}
              </p>
              {liens.map((item) => (
                <NavLink key={item.id} href={item.href} icon={item.icon} label={item.label} current={active?.id === item.id} />
              ))}
            </div>
          ))}
        </nav>

        <div className="mt-3 flex flex-col gap-0.5 border-t border-line pt-3">
          <NavLink href={ACCOUNT_PATH} icon="user" label="Mon compte" current={pathname === ACCOUNT_PATH} />
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full cursor-pointer items-center gap-3 rounded-control border-0 bg-transparent px-3 py-2.5 text-left font-medium text-ink-2 hover:bg-surface hover:text-ink"
          >
            <Icon name="logout" />
            <span>Se déconnecter</span>
          </button>
        </div>
      </aside>

      <div className="min-w-0 overflow-clip rounded-card border border-line bg-bg shadow-[var(--shadow-panel)] max-[900px]:rounded-none max-[900px]:border-0">
        <header className="flex items-center gap-3 border-b border-line px-6 py-3 max-[900px]:px-4">
          <button
            type="button"
            aria-label="Ouvrir le menu"
            aria-expanded={drawer}
            aria-controls="navigation"
            onClick={() => setDrawer(true)}
            className="grid size-11 cursor-pointer place-items-center rounded-control border border-line-strong bg-transparent p-0 text-ink-2 hover:bg-surface min-[901px]:hidden"
          >
            <Icon name="menu" />
          </button>
          <p className="m-0 font-semibold text-ink-2 max-[600px]:hidden">Investally Finance</p>
          <ChoixSociete />
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <div className="flex items-center gap-3 border-l border-line py-1 pl-4 pr-2">
              <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-brand-ink">
                {initials}
              </span>
              <div className="leading-tight max-[900px]:hidden">
                <strong className="block text-sm">{profile?.displayName}</strong>
                <span className="text-xs text-ink-2" title={profile?.roles.map(roleLabel).join(', ')}>
                  {roles.principal ? roleLabel(roles.principal) : ''}
                  {roles.autres > 0 && ` (+${roles.autres})`}
                </span>
              </div>
            </div>
          </div>
        </header>
        <IntegriteBanner />
        <main id="contenu" tabIndex={-1} className="mx-auto max-w-[1440px] p-8 text-[length:var(--text-base)] outline-none max-[900px]:p-4">
          {demandeUneSociete(choix, pathname) ? <ChoixSocieteRequis /> : children}
        </main>
      </div>
    </div>
  );
}

/**
 * Choix de la société dans l'en-tête (D124 G-9) : absent pour qui n'a qu'une société ; « Groupe Investally » en tête pour la portée
 * groupe. Le choix est gardé pendant la session de l'onglet ; le serveur re-contrôle le périmètre à chaque requête.
 */
function ChoixSociete() {
  const { accueil, choix, choisir } = useSociete();
  const options = accueil ? optionsDuChoix(accueil) : [];
  if (options.length === 0) return null;
  return (
    <label className="m-0 flex items-center gap-2 border-l border-line pl-3 text-[length:var(--text-sm)] font-semibold">
      Société
      <select value={choix} onChange={(e) => choisir(e.target.value)} style={{ width: 'auto', marginTop: 0 }}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Vue groupe sur un écran d'une société : on demande de choisir la société, pour ne jamais lire ni saisir dans la mauvaise. */
function ChoixSocieteRequis() {
  const { accueil, choisir } = useSociete();
  return (
    <section aria-labelledby="choix-societe-requis" className="max-w-prose">
      <h1 id="choix-societe-requis" className="text-[length:var(--text-2xl)]">
        Choisissez une société
      </h1>
      <p className="text-ink-2">Vous êtes sur la vue « {LIBELLE_GROUPE} ». Cet écran porte sur une seule société : choisissez-la ici ou dans l’en-tête.</p>
      <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
        {accueil?.societes.map((s) => (
          <li key={s.id}>
            <button type="button" className="secondary" onClick={() => choisir(s.id)}>
              {s.raisonSociale}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Lien du menu : pictogramme et libellé. */
function NavLink({ href, icon, label, current }: { href: string; icon: IconName; label: string; current: boolean }) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-control px-3 py-2.5 font-medium no-underline hover:bg-surface hover:text-ink ${current ? 'bg-surface text-ink shadow-[var(--shadow-1)]' : 'text-ink-2'}`}
    >
      <Icon name={icon} />
      <span>{label}</span>
    </Link>
  );
}

/** Bascule clair / sombre (même mémorisation que le CRM ; sans choix, l'application suit le réglage de l'appareil). */
function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const choice = readTheme();
    applyTheme(choice);
    setDark(effectiveTheme(choice) === 'dark');
  }, []);
  const toggle = () => {
    applyTheme(dark ? 'light' : 'dark');
    setDark(!dark);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Passer au thème clair' : 'Passer au thème sombre'}
      className="grid size-11 cursor-pointer place-items-center rounded-control border border-transparent bg-transparent p-0 text-ink-2 hover:bg-surface hover:text-ink"
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
