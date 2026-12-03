-- =====================================================================================================================
-- Requêtes de jointure de la base Investally (LECTURE SEULE)
-- =====================================================================================================================
-- Usage : à ouvrir dans pgAdmin (Query Tool) connecté à une base LOCALE de la pile (jamais à une base de production).
--   Pile des tests d'API : hôte 127.0.0.1, port 54340, base investally_local, utilisateur investally_local.
-- Dans pgAdmin : SÉLECTIONNEZ une requête puis appuyez sur F5. Sans sélection, tout le fichier s'exécute.
-- Noms de tables et de colonnes : voir DICTIONNAIRE.md (même dossier). Compagnon de REQUETES-DE-CONTROLE.sql.
--
-- À SAVOIR sur les liens entre tables :
--   * Les liens ENTRE contextes (iam, hr, bd, training, docs, audit) n'ont PAS de clé étrangère : ils se font sur la valeur
--     (hr.employees.user_id -> iam.users.id, bd.companies.owner_user_id -> iam.users.id, training.enrollments.company_id ->
--     bd.companies.id, etc.). Les jointures ci-dessous les suivent quand même ; une valeur orpheline donnera une ligne vide (LEFT JOIN).
--   * Presque rien n'est supprimé : on filtre sur deleted_at / status / archived_at pour ne voir que les lignes courantes.
-- Aucune requête ne modifie de donnée. Aucune n'affiche de hash de mot de passe ni de secret MFA.
-- Je n'ai pas pu exécuter ces requêtes : si l'une répond « column ... does not exist », comparez avec DICTIONNAIRE.md.
-- =====================================================================================================================

-- Garde-fou : refuse toute écriture pendant cette session (levez-le avec SET default_transaction_read_only = off;).
SET default_transaction_read_only = on;


-- #####################################################################################################################
-- IDENTITÉ ET ACCÈS (iam)
-- #####################################################################################################################

-- J1. Comptes, leurs rôles et l'employé auquel ils sont rattachés (hr.employees.user_id -> iam.users.id)
SELECT u.email, u.status,
       string_agg(r.code, ', ' ORDER BY r.code) AS roles,
       e.last_name || ' ' || e.first_name       AS employe
FROM iam.users u
LEFT JOIN iam.user_roles ur ON ur.user_id = u.id
LEFT JOIN iam.roles r       ON r.id = ur.role_id
LEFT JOIN hr.employees e    ON e.user_id = u.id
WHERE u.deleted_at IS NULL
GROUP BY u.email, u.status, e.last_name, e.first_name
ORDER BY u.email;


-- J2. Nombre de droits par rôle et par portée (la matrice des droits, résumée)
SELECT r.code AS role, rp.scope, count(*) AS droits
FROM iam.roles r
JOIN iam.role_permissions rp ON rp.role_id = r.id
GROUP BY r.code, rp.scope
ORDER BY r.code, rp.scope;


-- J3. Détail des droits d'UN rôle : remplacez CODE_DU_ROLE par un code vu dans J2
SELECT p.code AS droit, rp.scope, p.description
FROM iam.roles r
JOIN iam.role_permissions rp ON rp.role_id = r.id
JOIN iam.permissions p       ON p.id = rp.permission_id
WHERE r.code = 'CODE_DU_ROLE'
ORDER BY p.code;


-- J4. Dernières tentatives de connexion, avec le nom du compte quand il existe
SELECT a.created_at, a.email_key, u.display_name, a.outcome, a.ip_address
FROM iam.login_attempts a
LEFT JOIN iam.users u ON u.id = a.user_id
ORDER BY a.created_at DESC
LIMIT 30;


-- #####################################################################################################################
-- RESSOURCES HUMAINES (hr)
-- #####################################################################################################################

-- J5. Employés actifs : responsable, compte et contrat en cours
SELECT e.last_name, e.first_name, e.job_title, e.department,
       m.last_name || ' ' || m.first_name AS responsable,
       u.email                            AS compte,
       ct.label                           AS contrat,
       c.start_date, c.end_date
FROM hr.employees e
LEFT JOIN hr.employees m       ON m.id = e.manager_employee_id
LEFT JOIN iam.users u          ON u.id = e.user_id
LEFT JOIN hr.contracts c       ON c.employee_id = e.id AND c.status = 'ACTIVE'
LEFT JOIN hr.contract_types ct ON ct.id = c.contract_type_id
WHERE e.status = 'ACTIVE'
ORDER BY e.department, e.last_name;


-- J6. Contrôle : employés actifs SANS contrat en cours (la base garantit au plus un contrat en cours, pas qu'il y en ait un)
SELECT e.last_name, e.first_name, e.department, e.hired_on
FROM hr.employees e
LEFT JOIN hr.contracts c ON c.employee_id = e.id AND c.status = 'ACTIVE'
WHERE e.status = 'ACTIVE' AND c.id IS NULL
ORDER BY e.last_name;


-- J7. Demandes d'absence avec l'employé et le type
SELECT e.last_name || ' ' || e.first_name AS employe,
       t.label AS type, r.start_date, r.end_date, r.days, r.status, r.decided_at
FROM hr.leave_requests r
JOIN hr.employees e   ON e.id = r.employee_id
JOIN hr.leave_types t ON t.id = r.leave_type_id
ORDER BY r.start_date DESC;


-- J8. Jours pris (approuvés, décomptés du solde) et ajustements, par employé et par année.
--     Les jours ACQUIS sont calculés par l'application (règle de cumul mensuel) : ils ne sont pas dans une table.
WITH annees AS (
  SELECT employee_id, leave_year AS annee FROM hr.leave_requests
  UNION
  SELECT employee_id, year       AS annee FROM hr.leave_adjustments
)
SELECT e.last_name, e.first_name, a.annee,
       coalesce((SELECT sum(r.days)
                 FROM hr.leave_requests r
                 JOIN hr.leave_types t ON t.id = r.leave_type_id
                 WHERE r.employee_id = e.id AND r.leave_year = a.annee
                   AND r.status = 'APPROVED' AND t.deducts_balance), 0) AS jours_pris_decomptes,
       coalesce((SELECT sum(j.days)
                 FROM hr.leave_adjustments j
                 WHERE j.employee_id = e.id AND j.year = a.annee), 0)   AS ajustements
FROM annees a
JOIN hr.employees e ON e.id = a.employee_id
ORDER BY e.last_name, a.annee;


-- J9. Jours fériés qui tombent DANS une demande d'absence.
--     Utile pour vos essais de jours fériés : `days` est figé à la demande, donc un jour férié ajouté APRÈS la demande
--     ne la raccourcit pas ; cette requête montre les demandes concernées.
SELECT h.day, h.label,
       e.last_name || ' ' || e.first_name AS employe,
       r.start_date, r.end_date, r.days, r.status
FROM hr.public_holidays h
JOIN hr.leave_requests r ON h.day BETWEEN r.start_date AND r.end_date
JOIN hr.employees e      ON e.id = r.employee_id
ORDER BY h.day, employe;


-- J10. Parcours (arrivée, départ) : avancement des tâches
SELECT e.last_name || ' ' || e.first_name AS employe,
       j.kind, j.status, j.reference_date,
       count(t.id)      AS taches,
       count(t.done_at) AS terminees,
       min(t.due_on) FILTER (WHERE t.done_at IS NULL) AS prochaine_echeance
FROM hr.journeys j
JOIN hr.employees e         ON e.id = j.employee_id
LEFT JOIN hr.journey_tasks t ON t.journey_id = j.id
GROUP BY j.id, e.last_name, e.first_name
ORDER BY j.reference_date DESC;


-- J11. Présences déclarées par jour
SELECT p.day, e.last_name || ' ' || e.first_name AS employe, p.mode
FROM hr.presence_declarations p
JOIN hr.employees e ON e.id = p.employee_id
ORDER BY p.day DESC, employe;


-- #####################################################################################################################
-- COMMERCIAL (bd)
-- #####################################################################################################################

-- J12. Vue d'ensemble de chaque entreprise (compteurs en sous-requêtes : pas de lignes multipliées par les jointures)
SELECT c.name, c.status,
       (SELECT count(*) FROM bd.contacts k      WHERE k.company_id = c.id AND k.deleted_at IS NULL) AS contacts,
       (SELECT count(*) FROM bd.opportunities o WHERE o.company_id = c.id AND o.status = 'OPEN')    AS opportunites_ouvertes,
       (SELECT count(*) FROM bd.offers f        WHERE f.company_id = c.id)                          AS offres,
       (SELECT count(*) FROM bd.approvals a     WHERE a.company_id = c.id AND a.status IN ('RECEIVED', 'HONORED')) AS agrements
FROM bd.companies c
WHERE c.deleted_at IS NULL
ORDER BY c.name;


-- J13. Entreprises par propriétaire (bd.companies.owner_user_id -> iam.users.id)
SELECT u.email AS proprietaire, count(*) AS entreprises
FROM bd.companies c
LEFT JOIN iam.users u ON u.id = c.owner_user_id
WHERE c.deleted_at IS NULL
GROUP BY u.email
ORDER BY entreprises DESC;


-- J14. Offres avec leur entreprise et leur décharge VALIDE
SELECT f.reference, c.name AS entreprise, f.subject, f.amount, f.currency, f.status,
       r.received_on, r.received_by
FROM bd.offers f
JOIN bd.companies c   ON c.id = f.company_id
LEFT JOIN bd.receipts r ON r.offer_id = f.id AND r.status = 'VALID'
ORDER BY f.reference;


-- J15. Contrôle : offres au statut « décharge reçue » sans décharge valide (devrait renvoyer 0 ligne ; à interpréter avec les règles métier)
SELECT f.reference, f.status, c.name AS entreprise
FROM bd.offers f
JOIN bd.companies c   ON c.id = f.company_id
LEFT JOIN bd.receipts r ON r.offer_id = f.id AND r.status = 'VALID'
WHERE f.status = 'RECEIPT_RECEIVED' AND r.id IS NULL;


-- J16. Opportunité -> agrément -> commission -> facilitateur
SELECT c.name AS entreprise, o.title, o.status AS opportunite,
       a.status AS agrement, a.amount AS agrement_montant, a.places,
       p.status AS commission, p.amount AS commission_montant, p.currency,
       fa.last_name || ' ' || fa.first_name AS facilitateur
FROM bd.opportunities o
JOIN bd.companies c                  ON c.id = o.company_id
LEFT JOIN bd.approvals a             ON a.opportunity_id = o.id
LEFT JOIN bd.commission_payouts p    ON p.approval_id = a.id
LEFT JOIN bd.facilitators fa         ON fa.id = p.facilitator_id
ORDER BY c.name, o.title;


-- J17. Entreprise <-> facilitateur : méthode de contact et commission convenue
SELECT c.name AS entreprise, fa.last_name || ' ' || fa.first_name AS facilitateur,
       cf.contact_method, cf.is_company_employee,
       cf.commission_type, cf.commission_value, cf.commission_currency
FROM bd.company_facilitations cf
JOIN bd.companies c    ON c.id = cf.company_id
JOIN bd.facilitators fa ON fa.id = cf.facilitator_id
ORDER BY c.name;


-- J18. Relances à faire, de la plus proche à la plus lointaine
SELECT fu.due_on, fu.channel, f.reference, c.name AS entreprise, fu.note
FROM bd.followups fu
JOIN bd.offers f     ON f.id = fu.offer_id
JOIN bd.companies c  ON c.id = f.company_id
WHERE fu.status = 'PLANNED'
ORDER BY fu.due_on;


-- J19. Rendez-vous récents : entreprise, contact et organisateur (bd.appointments.organizer_user_id -> iam.users.id)
SELECT a.starts_at, a.type, a.duration_minutes, a.status,
       c.name AS entreprise,
       k.last_name || ' ' || k.first_name AS contact,
       u.email AS organisateur
FROM bd.appointments a
JOIN bd.companies c      ON c.id = a.company_id
LEFT JOIN bd.contacts k  ON k.id = a.contact_id
LEFT JOIN iam.users u    ON u.id = a.organizer_user_id
ORDER BY a.starts_at DESC
LIMIT 50;


-- #####################################################################################################################
-- FORMATIONS (training)
-- #####################################################################################################################

-- J20. Sessions : programme, certificat, salle, formateur, et places occupées (inscriptions en attente ou confirmées)
SELECT s.start_date, s.end_date, p.name AS programme, t.title AS certificat, s.rhythm,
       r.name AS salle, tr.last_name || ' ' || tr.first_name AS formateur,
       s.capacity,
       count(en.id) FILTER (WHERE en.status IN ('PENDING', 'CONFIRMED')) AS places_occupees,
       s.status
FROM training.sessions s
JOIN training.trainings t   ON t.id = s.training_id
JOIN training.programs p    ON p.id = t.program_id
JOIN training.rooms r       ON r.id = s.room_id
JOIN training.trainers tr   ON tr.id = s.trainer_id
LEFT JOIN training.enrollments en ON en.session_id = s.id
GROUP BY s.id, p.name, t.title, r.name, tr.last_name, tr.first_name
ORDER BY s.start_date;


-- J21. Contrôle : sessions dont les places occupées dépassent la capacité (devrait renvoyer 0 ligne)
SELECT s.id, t.title AS certificat, s.start_date, s.capacity,
       count(en.id) FILTER (WHERE en.status IN ('PENDING', 'CONFIRMED')) AS places_occupees
FROM training.sessions s
JOIN training.trainings t ON t.id = s.training_id
LEFT JOIN training.enrollments en ON en.session_id = s.id
GROUP BY s.id, t.title, s.start_date, s.capacity
HAVING count(en.id) FILTER (WHERE en.status IN ('PENDING', 'CONFIRMED')) > s.capacity;


-- J22. Inscriptions : apprenant, session, entreprise, agrément ou payeur
SELECT s.start_date, t.title AS certificat,
       l.last_name || ' ' || l.first_name AS apprenant, l.kind,
       c.name AS entreprise,
       en.status, en.charged_amount,
       a.status AS agrement,
       en.payer_kind, en.payer_name
FROM training.enrollments en
JOIN training.sessions s   ON s.id = en.session_id
JOIN training.trainings t  ON t.id = s.training_id
JOIN training.learners l   ON l.id = en.learner_id
LEFT JOIN bd.companies c   ON c.id = en.company_id
LEFT JOIN bd.approvals a   ON a.id = en.approval_id
ORDER BY s.start_date, apprenant;


-- J23. Catalogue : programme -> certificat -> modules, dans l'ordre
SELECT p.name AS programme, t.title AS certificat, tm."position", m.title AS module
FROM training.trainings t
JOIN training.programs p         ON p.id = t.program_id
JOIN training.training_modules tm ON tm.training_id = t.id
JOIN training.modules m          ON m.id = tm.module_id
ORDER BY p.name, t.title, tm."position";


-- J24. Formateurs internes et leur compte (training.trainers.user_id -> iam.users.id)
SELECT tr.last_name || ' ' || tr.first_name AS formateur, tr.status, u.email AS compte
FROM training.trainers tr
LEFT JOIN iam.users u ON u.id = tr.user_id
ORDER BY formateur;


-- #####################################################################################################################
-- DOCUMENTS ET AUDIT (docs, audit)
-- #####################################################################################################################

-- J25. Documents avec leur version courante (propriétaire = type + identifiant, sans clé étrangère)
SELECT d.owner_type, d.owner_id, d.title, d.category, d.status,
       v.version_number, v.file_name, v.mime_type, v.size_bytes, v.scan_status
FROM docs.documents d
LEFT JOIN docs.document_versions v
       ON v.document_id = d.id AND v.version_number = d.current_version_number
WHERE d.deleted_at IS NULL
ORDER BY d.created_at DESC;


-- J26. Journal d'audit avec l'adresse e-mail de l'auteur
SELECT l.created_at, u.email AS auteur, l.module, l.entity_type, l.action, l.ip_address
FROM audit.audit_logs l
LEFT JOIN iam.users u ON u.id = l.user_id
ORDER BY l.created_at DESC
LIMIT 30;


-- J27. Que contient l'audit ? (modules, types d'objets et actions présents : sert à choisir un filtre pour J28)
SELECT module, entity_type, action, count(*) AS nombre
FROM audit.audit_logs
GROUP BY module, entity_type, action
ORDER BY module, entity_type, action;


-- J28. Trace d'audit des jours fériés (si l'audit référence l'identifiant de la ligne) : qui les a ajoutés, quand, avec quelles valeurs
SELECT l.created_at, l.action, u.email AS auteur, l.new_value
FROM audit.audit_logs l
LEFT JOIN iam.users u ON u.id = l.user_id
WHERE l.entity_id IN (SELECT id::text FROM hr.public_holidays)
ORDER BY l.created_at DESC;
