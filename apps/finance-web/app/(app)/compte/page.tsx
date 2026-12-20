'use client';

import { useEffect, useState } from 'react';
import { AccountScreen } from '@investally/ui/screens/account-screen';
import { droitLisible, lireEspace } from '../../../lib/espace';

/** « Mon compte » (D107) : écran commun aux plateformes séparées, servi par le service des comptes, avec les droits Finance (D125). */
export default function AccountPage() {
  return <AccountScreen complement={<DroitsFinance />} />;
}

/** Droits de la personne sur la plateforme Finance, confirmés par l'API Finance (auparavant sur l'accueil, D125). */
function DroitsFinance() {
  const [droits, setDroits] = useState<string[] | null>(null);
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    lireEspace()
      .then((espace) => setDroits(espace.droits))
      .catch(() => setErreur(true));
  }, []);
  return (
    <section className="panel" aria-labelledby="droits-finance">
      <h2 id="droits-finance">Droits sur la plateforme Finance</h2>
      {erreur && <p className="hint">Les droits ne peuvent pas être chargés pour le moment.</p>}
      {!droits && !erreur && (
        <p role="status" className="hint">
          Chargement…
        </p>
      )}
      {droits && (
        <ul className="m-0 pl-5">
          {droits.map((droit) => (
            <li key={droit}>{droitLisible(droit)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
