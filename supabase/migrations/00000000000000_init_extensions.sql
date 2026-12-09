-- ============================================================================
-- Migration initiale : extensions PostgreSQL de base pour Chez LouLou.
-- ============================================================================
-- pgcrypto   : gen_random_uuid() (fonction cœur depuis PostgreSQL 13, extension
--              conservée pour compatibilité et fonctions cryptographiques).
-- pg_trgm    : recherche floue sur les noms de produits.
--
-- Les extensions sont installées dans le schéma « extensions » (convention
-- Supabase). Si l'extension existe déjà ailleurs, CREATE EXTENSION est un no-op.
-- ============================================================================

create schema if not exists extensions;

do $$
begin
  begin
    create extension if not exists "pgcrypto" with schema extensions;
  exception
    when others then
      -- Sur PostgreSQL >= 13, gen_random_uuid() est natif : l'absence de
      -- pgcrypto ne bloque pas le schéma.
      raise notice 'pgcrypto non installé (%): gen_random_uuid() natif utilisé.', sqlerrm;
  end;

  begin
    create extension if not exists "pg_trgm" with schema extensions;
  exception
    when others then
      raise notice 'pg_trgm non installé (%): recherche floue désactivée.', sqlerrm;
  end;
end;
$$;
