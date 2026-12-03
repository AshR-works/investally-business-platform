'use client';

import { createContext, type ReactNode, useContext } from 'react';

/** Ce qui distingue une plateforme dans les composants communs : son nom (titre du document) et le libellé de son accueil (fil d'Ariane). */
export interface Platform {
  /** Affiché dans le titre du document : « Connexion — Investally RH ». */
  name: string;
  /** Libellé du lien de retour à l'accueil (`/`) dans le fil d'Ariane. */
  homeLabel: string;
}

/** Par défaut : le CRM, première plateforme (son comportement ne change pas). */
const PlatformContext = createContext<Platform>({ name: 'Investally CRM', homeLabel: 'Vue d’ensemble' });

/** Déclare la plateforme pour toute l'application (une application web par plateforme, D82). */
export function PlatformProvider({ name, homeLabel, children }: Platform & { children: ReactNode }) {
  return <PlatformContext.Provider value={{ name, homeLabel }}>{children}</PlatformContext.Provider>;
}

/** Plateforme courante. */
export const usePlatform = (): Platform => useContext(PlatformContext);
