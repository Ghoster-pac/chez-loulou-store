-- Migration initiale : extensions PostgreSQL de base pour Chez LouLou.
-- Les tables métier (catalogue, commandes, utilisateurs) seront ajoutées dans les étapes suivantes.

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";
