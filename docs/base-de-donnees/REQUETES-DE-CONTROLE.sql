-- =====================================================================================================================
-- Requêtes de contrôle de la base Investally (LECTURE SEULE)
-- =====================================================================================================================
-- Usage : à ouvrir dans pgAdmin (Query Tool) connecté à une base LOCALE de la pile (jamais à une base de production).
--   Pile des tests d'API : hôte 127.0.0.1, port 54340, base investally_local, utilisateur investally_local
--   (le mot de passe est la valeur « dbPassword » du fichier secrets.json de la pile ; ne le copiez ni ici ni dans le dépôt).
-- Dans pgAdmin : SÉLECTIONNEZ une requête puis appuyez sur F5. Sans sélection, tout le fichier s'exécute.
-- Noms de tables et de colonnes : voir DICTIONNAIRE.md (même dossier).
-- Aucune requête ne modifie de donnée. Aucune n'affiche de hash de mot de passe ni de secret MFA.
-- Les adresses e-mail affichées sont celles des comptes de test de la pile locale.
-- =====================================================================================================================

-- Garde-fou : refuse toute écriture pendant cette session (levez-le avec SET default_transaction_read_only = off;).
SET default_transaction_read_only = on;


-- 1. Comptes actifs et leurs rôles
SELECT u.email, u.display_name, u.status, r.code AS role, u.mfa_enabled, u.last_login_at
FROM iam.users u
LEFT JOIN iam.user_roles ur ON ur.user_id = u.id
LEFT JOIN iam.roles r ON r.id = ur.role_id
WHERE u.deleted_at IS NULL
ORDER BY r.code, u.email;


-- 2. État de sécurité des comptes (échecs de connexion, verrouillage, second facteur)
SELECT email, status, failed_login_count, locked_until, mfa_enabled, password_changed_at
FROM iam.users
WHERE deleted_at IS NULL
ORDER BY failed_login_count DESC, email;


-- 3. Comptes actuellement verrouillés
SELECT email, failed_login_count, locked_until
FROM iam.users
WHERE locked_until > now();


-- 4. Dernières tentatives de connexion (succès et échecs)
SELECT created_at, email_key, outcome, ip_address
FROM iam.login_attempts
ORDER BY created_at DESC
LIMIT 20;


-- 5. Sessions ouvertes et non révoquées
SELECT u.email, s.ip_address, s.mfa_verified, s.logged_in_at, s.last_seen_at, s.expires_at
FROM iam.user_sessions s
JOIN iam.users u ON u.id = s.user_id
WHERE s.logged_out_at IS NULL AND s.revoked_at IS NULL AND s.expires_at > now()
ORDER BY s.last_seen_at DESC;


-- 6. Les 20 dernières actions du journal d'audit
SELECT created_at, module, entity_type, action, user_id, ip_address
FROM audit.audit_logs
ORDER BY created_at DESC
LIMIT 20;


-- 7. Actions d'audit par type, sur les dernières 24 heures
SELECT action, count(*) AS nombre
FROM audit.audit_logs
WHERE created_at > now() - interval '24 hours'
GROUP BY action
ORDER BY nombre DESC;


-- 8. Accès refusés récents (vérification des droits par rôle)
SELECT created_at, module, entity_type, user_id, ip_address
FROM audit.audit_logs
WHERE action = 'ACCESS_DENIED'
ORDER BY created_at DESC
LIMIT 20;


-- 9. Nombre de lignes exact de chaque table (peut prendre quelques secondes).
--    À lancer avant puis après un parcours d'API : les tables dont le nombre change sont celles que l'appel a touchées.
SELECT table_schema, table_name,
       (xpath('/row/c/text()', query_to_xml(format('SELECT count(*) AS c FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text::int AS lignes
FROM information_schema.tables
WHERE table_schema IN ('iam', 'hr', 'training', 'bd', 'docs', 'audit') AND table_type = 'BASE TABLE'
ORDER BY table_schema, table_name;


-- 10. Employés rattachés à un compte, ou non
SELECT count(*) FILTER (WHERE user_id IS NOT NULL) AS avec_compte,
       count(*) FILTER (WHERE user_id IS NULL)     AS sans_compte,
       count(*)                                    AS total
FROM hr.employees;
