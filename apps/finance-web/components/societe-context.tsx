'use client';

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { type Accueil, CHOIX_GROUPE, choixInitial, CLE_CHOIX, lireAccueil, type SocieteAccueil } from '../lib/societe';

interface SocieteContexte {
  /** Accueil lu à l'ouverture (null pendant le chargement ou en cas d'erreur). */
  accueil: Accueil | null;
  erreur: boolean;
  /** Choix courant : identifiant d'une société, CHOIX_GROUPE, ou « » avant le chargement. */
  choix: string;
  /** Société choisie ; null en vue groupe ou avant le chargement. */
  societe: SocieteAccueil | null;
  /** Identifiant de la société choisie, « » en vue groupe ou avant le chargement : ce que les écrans d'une société utilisent. */
  dossierId: string;
  choisir: (choix: string) => void;
  /** Relit les compteurs (après une saisie, une validation…). */
  recharger: () => Promise<void>;
}

const Contexte = createContext<SocieteContexte | null>(null);

/** Fournit la société choisie à toutes les pages connectées de la Finance (G-c). */
export function SocieteProvider({ children }: { children: ReactNode }) {
  const [accueil, setAccueil] = useState<Accueil | null>(null);
  const [erreur, setErreur] = useState(false);
  const [choix, setChoix] = useState('');

  const recharger = useCallback(async () => {
    try {
      const lu = await lireAccueil();
      setAccueil(lu);
      setErreur(false);
      setChoix((courant) => choixInitial(lu, courant || window.sessionStorage.getItem(CLE_CHOIX)));
    } catch {
      setErreur(true);
    }
  }, []);

  useEffect(() => {
    void recharger();
  }, [recharger]);

  const choisir = useCallback((valeur: string) => {
    setChoix(valeur);
    window.sessionStorage.setItem(CLE_CHOIX, valeur);
  }, []);

  const valeur = useMemo<SocieteContexte>(() => {
    const societe = choix && choix !== CHOIX_GROUPE ? (accueil?.societes.find((s) => s.id === choix) ?? null) : null;
    return { accueil, erreur, choix, societe, dossierId: societe?.id ?? '', choisir, recharger };
  }, [accueil, erreur, choix, choisir, recharger]);

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useSociete(): SocieteContexte {
  const contexte = useContext(Contexte);
  if (!contexte) throw new Error('useSociete hors de SocieteProvider');
  return contexte;
}
