import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AuthProvider } from '@investally/ui/lib/auth-context';
import { PlatformProvider } from '@investally/ui/lib/platform';
import { FINANCE_IDLE_MINUTES } from '../lib/espace';
import './globals.css';

export const metadata: Metadata = {
  title: 'Investally Finance',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

/** Structure HTML commune (langue française) et fournisseur d'authentification de l'application Finance (même compte, même écran de connexion que les autres plateformes, session propre). */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        {/* Une heure sans geste : déconnexion, avec avertissement deux minutes avant (IW-3), comme la session Finance du service des comptes. */}
        <PlatformProvider name="Investally Finance" homeLabel="Accueil" idleMinutes={FINANCE_IDLE_MINUTES}>
          <AuthProvider>{children}</AuthProvider>
        </PlatformProvider>
      </body>
    </html>
  );
}
