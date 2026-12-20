'use client';

import { KeyboardEvent, useId, useState } from 'react';
import { type CompteChoisissable, compteDesigne, filtrerComptes, libelleDuCompte } from '../lib/saisie-rapide';

/**
 * Compte d'une ligne cherché par numéro ou libellé (R1f-1, D114) : champ « combobox » avec sa liste de propositions (motif ARIA 1.2).
 * Flèches haut et bas pour parcourir, Entrée ou clic pour choisir, Échap pour refermer ; en quittant le champ, un numéro exact ou une
 * proposition unique est retenu, sinon le compte choisi avant est gardé.
 */
export function ChoixCompte({
  comptes,
  affichage,
  valeur,
  onChange,
  label,
  disabled,
  onEntree,
}: {
  /** Comptes proposés : ouverts à la saisie. */
  comptes: readonly CompteChoisissable[];
  /** Comptes où retrouver le compte déjà choisi (il peut avoir été désactivé depuis) ; par défaut, les comptes proposés. */
  affichage?: readonly CompteChoisissable[];
  valeur: string;
  onChange: (compteId: string) => void;
  label: string;
  disabled?: boolean;
  /** Entrée sans liste ouverte : l'écran passe au champ suivant. */
  onEntree?: () => void;
}) {
  const id = useId();
  const choisi = (affichage ?? comptes).find((c) => c.id === valeur) ?? null;
  const [texte, setTexte] = useState<string | null>(null);
  const [actif, setActif] = useState(0);
  const ouvert = texte !== null;
  const propositions = ouvert ? filtrerComptes(comptes, texte) : [];

  const choisir = (c: CompteChoisissable) => {
    onChange(c.id);
    setTexte(null);
  };
  const quitter = () => {
    if (texte === null) return;
    const c = compteDesigne(comptes, texte);
    if (c) onChange(c.id);
    else if (!texte.trim()) onChange('');
    setTexte(null);
  };

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!ouvert) {
        setTexte('');
        setActif(0);
        return;
      }
      const n = propositions.length;
      if (n) setActif((a) => (e.key === 'ArrowDown' ? (a + 1) % n : (a - 1 + n) % n));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (ouvert && propositions[actif]) choisir(propositions[actif]);
      else if (ouvert) quitter();
      else onEntree?.();
    } else if (e.key === 'Escape' && ouvert) {
      // referme la liste sans fermer la fenêtre de saisie
      e.preventDefault();
      e.stopPropagation();
      setTexte(null);
    }
  }

  const listeId = `${id}-liste`;
  return (
    <div className="relative">
      <input
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={ouvert && propositions.length > 0}
        aria-controls={listeId}
        aria-activedescendant={ouvert && propositions[actif] ? `${id}-${propositions[actif].id}` : undefined}
        autoComplete="off"
        placeholder="Numéro ou libellé"
        disabled={disabled}
        value={texte ?? (choisi ? libelleDuCompte(choisi) : '')}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setTexte(e.target.value);
          setActif(0);
        }}
        onBlur={quitter}
        onKeyDown={onKeyDown}
      />
      <ul
        id={listeId}
        role="listbox"
        aria-label={`Comptes proposés : ${label.toLowerCase()}`}
        hidden={!ouvert || propositions.length === 0}
        className="absolute left-0 right-0 z-20 m-0 mt-1 max-h-64 list-none overflow-y-auto rounded-control border border-line bg-surface p-1 shadow-[var(--shadow-2)]"
      >
        {propositions.map((c, k) => (
          <li
            key={c.id}
            id={`${id}-${c.id}`}
            role="option"
            aria-selected={k === actif}
            className={`cursor-pointer rounded-control px-2 py-1 text-[length:var(--text-sm)] ${k === actif ? 'bg-selected font-semibold' : ''}`}
            // mousedown : choisir avant que le champ ne perde le focus
            onMouseDown={(e) => {
              e.preventDefault();
              choisir(c);
            }}
          >
            {libelleDuCompte(c)}
          </li>
        ))}
      </ul>
      {ouvert && texte.trim() !== '' && propositions.length === 0 && (
        <p className="hint m-0 mt-1" role="status">
          Aucun compte ouvert à la saisie ne correspond.
        </p>
      )}
    </div>
  );
}
