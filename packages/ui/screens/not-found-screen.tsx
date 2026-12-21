'use client';

import Link from 'next/link';
import { AuthLayout } from '../components/auth/auth-layout';
import { usePlatform } from '../lib/platform';

/**
 * Page introuvable, commune à toutes les plateformes : en français, au gabarit des écrans d'accès (EXD-06), à la place de la page
 * anglaise par défaut de Next.js. Ne dit rien de l'adresse demandée ni de la session : la même page s'affiche connecté ou non, et le
 * retour à l'accueil (`/`) renvoie à la connexion si besoin. Le statut HTTP 404 est posé par Next.js.
 */
export function NotFoundScreen() {
  const { name } = usePlatform();
  return (
    <AuthLayout title="Page introuvable" description={<p className="m-0">Cette adresse ne correspond à aucune page d’{name}.</p>}>
      <p className="mb-6 text-ink-2">Elle a peut-être été mal saisie, ou la page a changé d’adresse. Repartez de l’accueil pour retrouver votre chemin.</p>
      <Link href="/" className="inline-block rounded-control bg-brand px-4 py-2 font-semibold text-brand-ink no-underline hover:bg-brand-hover">
        Retour à l’accueil
      </Link>
    </AuthLayout>
  );
}
