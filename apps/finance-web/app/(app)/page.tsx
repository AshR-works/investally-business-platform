'use client';

import { useEffect, useState } from 'react';
import { Card } from '@investally/ui/components/data/card';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { ApiError } from '@investally/ui/lib/api';
import { useAuth } from '@investally/ui/lib/auth-context';
import { roleLabel } from '@investally/ui/lib/permissions';
import { droitLisible, ETAPES, type Espace, lireEspace } from '../../lib/espace';

type Etat = { kind: 'chargement' } | { kind: 'pret'; espace: Espace } | { kind: 'erreur'; message: string };

/**
 * Accueil de la plateforme Finance (D100, R1a-1). L'API Finance confirme l'entrée (jeton Finance, session active, second facteur,
 * droit `finance.workspace.read`) ; la page dit qui est connecté, avec quels rôles et droits, et ce qui arrivera, étape par étape.
 * Aucun écran comptable n'existe encore.
 */
export default function AccueilFinance() {
  const { profile } = useAuth();
  const [etat, setEtat] = useState<Etat>({ kind: 'chargement' });

  useEffect(() => {
    let actif = true;
    lireEspace()
      .then((espace) => actif && setEtat({ kind: 'pret', espace }))
      .catch((error: unknown) => {
        if (!actif) return;
        const message =
          error instanceof ApiError && error.status === 403
            ? 'Votre compte n’a pas de droit sur la plateforme Finance. Demandez un rôle Finance à l’administrateur des comptes.'
            : 'La plateforme Finance ne répond pas. Réessayez dans un instant.';
        setEtat({ kind: 'erreur', message });
      });
    return () => {
      actif = false;
    };
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Accueil"
        description="La plateforme Finance est en construction : la connexion, les rôles et le journal d’audit sont en place, les écrans comptables arrivent étape par étape."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="px-4 py-3">
            <h2>Votre accès</h2>
            {etat.kind === 'chargement' && (
              <p role="status" className="hint">
                Vérification de votre accès…
              </p>
            )}
            {etat.kind === 'erreur' && (
              <p role="alert" className="error">
                {etat.message}
              </p>
            )}
            {etat.kind === 'pret' && (
              <>
                <p role="status" className="notice">
                  Accès confirmé par la plateforme Finance.
                </p>
                <dl className="m-0 grid gap-3">
                  <div>
                    <dt className="font-semibold">Personne connectée</dt>
                    <dd className="m-0">{profile?.displayName}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Rôles</dt>
                    <dd className="m-0">{profile?.roles.map(roleLabel).join(', ') || 'Aucun'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Droits sur cette plateforme</dt>
                    <dd className="m-0">
                      <ul className="m-0 pl-5">
                        {etat.espace.droits.map((droit) => (
                          <li key={droit}>{droitLisible(droit)}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>
                <p className="hint">Sans geste pendant une heure, vous êtes déconnecté (un avertissement s’affiche deux minutes avant).</p>
              </>
            )}
          </div>
        </Card>

        <Card>
          <div className="px-4 py-3">
            <h2>Ce qui arrive</h2>
            <ol className="m-0 grid gap-3 pl-5">
              {ETAPES.map((etape) => (
                <li key={etape.code}>
                  <strong>
                    {etape.code} — {etape.titre}
                  </strong>
                  <span className="block text-ink-2">{etape.contenu}</span>
                </li>
              ))}
            </ol>
          </div>
        </Card>
      </div>
    </>
  );
}
