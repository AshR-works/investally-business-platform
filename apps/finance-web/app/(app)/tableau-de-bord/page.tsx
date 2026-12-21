'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Card } from '@investally/ui/components/data/card';
import { PageHeader } from '@investally/ui/components/data/page-header';
import { ApiError } from '@investally/ui/lib/api';
import { montant } from '../../../lib/ecritures';
import { periodeParDefaut, soldeSigne } from '../../../lib/editions';
import { dateCourte, type Exercice, lireExercices } from '../../../lib/exercices';
import { lireTableauDeBord, phraseAlerte, phraseTva, type MoisEtCumul, type TableauDeBord } from '../../../lib/tableau-de-bord';
import { useSociete } from '../../../components/societe-context';

const message = (error: unknown, defaut: string): string => (error instanceof ApiError && error.status !== 500 && error.message ? error.message : defaut);
const aujourdhui = (): string => new Date().toISOString().slice(0, 10);

/**
 * Tableau de bord de la Finance (R1h, défauts D134) : à une date, la trésorerie, les produits, les charges et le résultat du mois et
 * cumulés, la TVA du mois et les points d'attention, sur les seules pièces validées. Les échéances viendront avec les tiers et les
 * factures (étape 2).
 */
export default function TableauDeBordPage() {
  const { dossierId } = useSociete();
  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [exercice, setExercice] = useState('');
  const [au, setAu] = useState('');
  const [tableau, setTableau] = useState<TableauDeBord | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function charger(exerciceId: string, date: string) {
    if (!dossierId || !exerciceId || !date) return;
    setBusy(true);
    try {
      setTableau(await lireTableauDeBord(dossierId, exerciceId, date));
      setErreur(null);
    } catch (error) {
      setTableau(null);
      setErreur(message(error, 'Le tableau de bord ne peut pas être calculé.'));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!dossierId) return;
    lireExercices(dossierId)
      .then((liste) => {
        setExercices(liste);
        const courant = liste.find((x) => x.statut === 'OUVERT' && x.debut <= aujourdhui() && aujourdhui() <= x.fin) ?? liste[liste.length - 1];
        if (!courant) return;
        const date = periodeParDefaut(courant, aujourdhui()).au;
        setExercice(courant.id);
        setAu(date);
        void charger(courant.id, date);
      })
      .catch((error: unknown) => setErreur(message(error, 'Les exercices ne peuvent pas être chargés.')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dossierId]);

  function afficher(event: FormEvent) {
    event.preventDefault();
    void charger(exercice, au);
  }

  const choisi = exercices.find((e) => e.id === exercice);

  return (
    <>
      <PageHeader
        eyebrow="Plateforme Finance"
        title="Tableau de bord"
        description="Les chiffres clés de la société à une date, sur les pièces validées. Les échéances des clients et des fournisseurs viendront avec les tiers et les factures."
      />
      {erreur && (
        <p role="alert" className="error">
          {erreur}
        </p>
      )}
      {exercices.length === 0 && !erreur && <p className="hint">Aucun exercice n’est ouvert pour cette société.</p>}
      {exercices.length > 0 && (
        <Card>
          <form onSubmit={afficher} className="flex flex-wrap items-end gap-3 px-4 py-3">
            <label>
              Exercice
              <select
                value={exercice}
                onChange={(e) => {
                  const x = exercices.find((y) => y.id === e.target.value);
                  if (!x) return;
                  setExercice(x.id);
                  setAu(periodeParDefaut(x, aujourdhui()).au);
                }}
              >
                {exercices.map((e) => (
                  <option key={e.id} value={e.id}>
                    {dateCourte(e.debut)} au {dateCourte(e.fin)}
                    {e.statut === 'CLOS' ? ' (clos)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label>
              À la date du
              <input type="date" value={au} min={choisi?.debut} max={choisi?.fin} required onChange={(e) => setAu(e.target.value)} />
            </label>
            <button type="submit" disabled={busy}>
              {busy ? 'Calcul…' : 'Afficher'}
            </button>
          </form>
        </Card>
      )}
      {tableau && <Contenu t={tableau} />}
    </>
  );
}

function Contenu({ t }: { t: TableauDeBord }) {
  const f = (n: number) => `${montant(n)} ${t.devise}`;
  return (
    <div className="mt-4 grid gap-4" aria-live="polite">
      <p className="hint">
        Du {dateCourte(t.du)} au {dateCourte(t.au)} pour le mois ; depuis le début de l’exercice pour le cumul. Pièces validées seulement.
        {t.brouillons > 0 && ` ${t.brouillons} brouillon${t.brouillons > 1 ? 's' : ''} de l’exercice ${t.brouillons > 1 ? 'ne sont' : 'n’est'} pas compris.`}
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] gap-4">
        <Indicateur titre="Trésorerie à la date" valeur={soldeSigne(t.tresorerie.total, f)} />
        <Indicateur titre="Résultat du mois" valeur={f(t.resultat.mois)} detail={`Cumul de l’exercice : ${f(t.resultat.cumul)}`} />
        <Indicateur titre="TVA du mois" valeur={phraseTva(t.tva.solde, f)} detail={`Collectée ${f(t.tva.collectee)}, déductible ${f(t.tva.deductible)}`} />
      </div>
      <Card>
        <table className="w-full text-[length:var(--text-sm)]">
          <caption className="sr-only">Produits, charges et résultat des activités ordinaires</caption>
          <thead>
            <tr>
              <th scope="col">Activités ordinaires</th>
              <th scope="col" className="text-right">
                Mois
              </th>
              <th scope="col" className="text-right">
                Cumul de l’exercice
              </th>
            </tr>
          </thead>
          <tbody>
            <Ligne libelle="Produits (classe 7)" m={t.produits} f={f} />
            <Ligne libelle="Charges (classe 6)" m={t.charges} f={f} />
            <Ligne libelle="Résultat" m={t.resultat} f={f} gras />
          </tbody>
        </table>
      </Card>
      <Card>
        <table className="w-full text-[length:var(--text-sm)]">
          <caption className="px-4 py-2 text-left font-semibold">Trésorerie par compte (classe 5)</caption>
          <thead>
            <tr>
              <th scope="col">Compte</th>
              <th scope="col">Libellé</th>
              <th scope="col" className="text-right">
                Solde
              </th>
            </tr>
          </thead>
          <tbody>
            {t.tresorerie.comptes.length === 0 && (
              <tr>
                <td colSpan={3}>Aucun compte de trésorerie mouvementé.</td>
              </tr>
            )}
            {t.tresorerie.comptes.map((c) => (
              <tr key={c.numero}>
                <td>{c.numero}</td>
                <td>{c.libelle}</td>
                <td className="text-right">{soldeSigne(c.solde, f)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card>
        <h2 className="px-4 pt-3 font-semibold">Points d’attention</h2>
        {t.pointsAttention.length === 0 ? (
          <p className="px-4 py-3">Aucun point d’attention à cette date.</p>
        ) : (
          <ul className="grid gap-2 px-4 py-3">
            {t.pointsAttention.map((p) => (
              <li key={`${p.genre}-${p.compte.numero}`}>
                <strong>
                  {p.compte.numero} {p.compte.libelle} : {soldeSigne(p.compte.solde, f)}.
                </strong>{' '}
                {phraseAlerte(p.genre)}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Indicateur({ titre, valeur, detail }: { titre: string; valeur: string; detail?: string }) {
  return (
    <Card className="px-4 py-3">
      <h2 className="text-sm text-ink-2">{titre}</h2>
      <p className="text-2xl font-semibold">{valeur}</p>
      {detail && <p className="text-sm text-ink-2">{detail}</p>}
    </Card>
  );
}

function Ligne({ libelle, m, f, gras = false }: { libelle: string; m: MoisEtCumul; f: (n: number) => string; gras?: boolean }) {
  return (
    <tr className={gras ? 'font-semibold' : undefined}>
      <th scope="row">{libelle}</th>
      <td className="text-right">{f(m.mois)}</td>
      <td className="text-right">{f(m.cumul)}</td>
    </tr>
  );
}
