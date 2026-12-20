'use client';

import { useEffect, useRef } from 'react';
import { AFaire, AVenir, EnteteAccueil, ModulesParRubrique } from '@investally/ui/components/accueil';
import { Card } from '@investally/ui/components/data/card';
import { useAuth } from '@investally/ui/lib/auth-context';
import { useSociete } from '../../components/societe-context';
import { cartesAFaire, contexteAccueil, MODULES_A_VENIR, phraseIntegrite, prenomDe, rubriquesDeLAccueil } from '../../lib/accueil';
import { visibleNav } from '../../lib/nav';
import { CHOIX_GROUPE, LIBELLE_GROUPE } from '../../lib/societe';

/**
 * Accueil de la plateforme Finance (G-c, D125, patron d'accueil commun ; D124 G-9) : salutation, société choisie et exercice en cours,
 * « À faire » à chiffres réels (mes brouillons, pièces à valider, intégrité), modules par rubrique selon les droits, « À venir » grisé.
 * En vue « Groupe Investally », une carte par société. Les compteurs viennent d'un seul appel ; sans eux, l'accueil reste utilisable.
 */
export default function AccueilFinance() {
  const { profile } = useAuth();
  const { accueil, erreur, choix, societe, choisir, recharger } = useSociete();
  const groupe = choix === CHOIX_GROUPE;

  // Chiffres frais en revenant sur l'accueil (après une saisie ou une validation ailleurs) ; au premier chargement, la coque les lit déjà.
  const dejaCharge = useRef(accueil !== null);
  useEffect(() => {
    if (dejaCharge.current) void recharger();
  }, [recharger]);

  return (
    <>
      <EnteteAccueil domaine="Finance" prenom={prenomDe(profile?.displayName)} contexte={contexteAccueil(accueil, choix, societe)} />

      {erreur && (
        <p role="alert" className="error">
          Les chiffres de l’accueil ne peuvent pas être chargés. Les modules restent accessibles ci-dessous.
        </p>
      )}
      {!accueil && !erreur && (
        <p role="status" className="hint">
          Chargement des chiffres…
        </p>
      )}
      {accueil && accueil.societes.length === 0 && (
        <p className="hint">Aucune société ne vous est ouverte. Demandez une habilitation à l’administrateur des comptes.</p>
      )}

      {accueil && !groupe && societe && <AFaire cartes={cartesAFaire(societe)} vide="Rien à faire pour cette société." />}

      {accueil && groupe && (
        <section aria-labelledby="accueil-groupe" className="mt-2">
          <h2 id="accueil-groupe" className="mb-3 text-lg">
            {LIBELLE_GROUPE} : {accueil.societes.length} sociétés
          </h2>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-4 p-0">
            {accueil.societes.map((s) => (
              <li key={s.id}>
                <Card className="h-full">
                  <div className="flex h-full flex-col gap-2 px-5 py-4">
                    <h3 className="m-0 text-base">{s.raisonSociale}</h3>
                    <p className="m-0 text-xs text-ink-2">{s.teteDeGroupe ? 'Tête de groupe' : 'Société rattachée'}</p>
                    <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
                      {s.mesBrouillons !== null && (
                        <>
                          <dt>Mes brouillons</dt>
                          <dd className="m-0 text-right font-semibold">{s.mesBrouillons}</dd>
                        </>
                      )}
                      {s.aValider !== null && (
                        <>
                          <dt>Pièces à valider</dt>
                          <dd className="m-0 text-right font-semibold">{s.aValider}</dd>
                        </>
                      )}
                      {s.integrite && (
                        <>
                          <dt>Intégrité</dt>
                          <dd className="m-0 text-right font-semibold">{phraseIntegrite(s.integrite.etat)}</dd>
                        </>
                      )}
                    </dl>
                    <div className="mt-auto pt-2">
                      <button type="button" className="secondary" onClick={() => choisir(s.id)} aria-label={`Ouvrir ${s.raisonSociale}`}>
                        Ouvrir
                      </button>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ModulesParRubrique rubriques={rubriquesDeLAccueil(visibleNav(profile))} />
      <AVenir modules={MODULES_A_VENIR} />
    </>
  );
}
