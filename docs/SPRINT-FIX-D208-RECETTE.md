# Correction D208 — zones défilantes atteignables au clavier : recette

*Branche `fix/d208-defilement-clavier` · 2026-12-14 · dette [D208](TECH-DEBT.md) soldée · WCAG 2.2 critère 2.1.1 (clavier), règle axe-core `scrollable-region-focusable`.*

Une zone qui défile sans rien d'atteignable au clavier à l'intérieur ne peut pas être parcourue sans souris. Les audits de la RH et de l'Administration (CPT-3) l'avaient relevé et corrigé dans les nouvelles applications ; le même code restait dans le CRM.

## Ce qui change
Chaque zone reçoit `tabIndex={0}`, le rôle `region` et un nom (« …, défilement horizontal »), comme dans la RH et l'Administration.

| Zone | Application | Origine |
|---|---|---|
| Calendrier d'équipe des absences | CRM | D208 |
| Matrice des droits (Administration du CRM) | CRM | D208 |
| Grille des présences | CRM **et application RH** | trouvée en cherchant le même défaut |
| Versions d'un document (fenêtre) | CRM | idem : sans droit de téléchargement, aucune action dans le tableau |
| Rendez-vous d'une entreprise (fiche) | CRM | idem : tableau sans lien ni bouton |

Les autres zones défilantes du CRM (agenda, tableau des opportunités, listes de contacts, offres, opportunités et agréments, feuilles de présence, d'évaluation et de certification) contiennent toujours des liens, boutons ou champs : le navigateur les fait défiler en y amenant le focus, et axe ne les signale pas. Elles sont listées, avec leur raison, dans le test.

## Preuves (dossier de travail, 2026-12-14)
| Contrôle | Résultat |
|---|---|
| Types, architecture, mise en forme, ESLint | sans erreur ni écart |
| Tests | CRM web **864** (dont 7 nouveaux : `apps/web/test/d208-defilement-clavier.test.ts`), RH web **47** |
| Garde | Toute nouvelle zone `overflow-x-auto` ou `table-wrap` du CRM sans `tabIndex` fait échouer le test, sauf si elle est ajoutée à la liste justifiée |
| **Mutants** (`scripts/mutants/d208-defilement-clavier.py`) | **7 sur 7 tués** : accès clavier retiré de chacune des six zones, nouvelle zone sans accès clavier |

## Limites
- L'audit axe-core du CRM (`scripts/a11y-audit.mjs`) n'a pas été relancé : il demande la pile de l'application d'origine.
- Écoute au lecteur d'écran non faite.
