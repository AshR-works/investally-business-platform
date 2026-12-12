#!/bin/sh
# Lancé une seule fois par l'image postgres, à la création de la base (/docker-entrypoint-initdb.d), avec le propriétaire de la base
# (POSTGRES_USER). Crée le rôle d'exécution de l'API (dette D220) : voir role-api.sql, monté dans /investally.
# Variables du conteneur : API_DB_USER, API_DB_PASSWORD. Le mot de passe passe par une variable psql, jamais par la ligne de commande.
set -eu
: "${API_DB_USER:?API_DB_USER manquant}"
: "${API_DB_PASSWORD:?API_DB_PASSWORD manquant}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v role_api="$API_DB_USER" -v role_api_password="$API_DB_PASSWORD" <<'SQL'
SET investally.role_api = :'role_api';
SET investally.role_api_password = :'role_api_password';
\i /investally/role-api.sql
SQL
