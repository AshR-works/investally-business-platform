import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AuthProvider } from '@investally/ui/lib/auth-context';
import { PlatformProvider } from '@investally/ui/lib/platform';
import './globals.css';

export const metadata: Metadata = {
  title: 'Investally RH',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

/** Structure HTML commune (langue française) et fournisseur d'authentification de l'application RH (même compte, même écran de connexion que les autres plateformes). */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        {/* 3 h sans geste : déconnexion, avec avertissement deux minutes avant (IW-3), comme la session RH du service des comptes. */}
        <PlatformProvider name="Investally RH" homeLabel="Annuaire" idleMinutes={180}>
          <AuthProvider>{children}</AuthProvider>
        </PlatformProvider>
      </body>
    </html>
  );
}
