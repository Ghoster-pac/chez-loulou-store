-- ============================================================================
-- Chez LouLou — 10. Durcissement final des privilèges
-- ============================================================================
-- Objectifs :
--   * service_role (serveur uniquement) dispose de tous les privilèges ;
--   * anon/authenticated n'obtiennent que les privilèges explicitement accordés
--     par la migration RLS, jamais de CREATE sur les schémas ;
--   * les objets futurs ne sont pas exposés par défaut.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Aucun rôle Data API ne peut créer d'objets dans public/private.
-- ----------------------------------------------------------------------------
revoke create on schema public from public, anon, authenticated;
revoke create on schema private from public, anon, authenticated;
revoke usage on schema private from anon;

-- ----------------------------------------------------------------------------
-- service_role : rôle serveur de confiance (jamais exposé au navigateur).
-- Il contourne RLS mais doit tout de même posséder les privilèges objets.
-- ----------------------------------------------------------------------------
grant usage on schema public to service_role;
grant usage on schema private to service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant execute on all functions in schema private to service_role;

-- Réaffirmation : l'expiration planifiée n'est jamais callable par un client.
revoke all on function public.expire_unpaid_orders() from public, anon, authenticated;
grant execute on function public.expire_unpaid_orders() to service_role;

-- ----------------------------------------------------------------------------
-- Objets futurs : aucun héritage implicite pour les rôles Data API.
-- (Les migrations suivantes doivent accorder explicitement leurs privilèges.)
-- ----------------------------------------------------------------------------
alter default privileges in schema public
  revoke all on tables from anon, authenticated;
alter default privileges in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges in schema public
  revoke execute on functions from anon, authenticated;

alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant all on sequences to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;

alter default privileges in schema private
  grant execute on functions to service_role;

-- ----------------------------------------------------------------------------
-- Documentation de sécurité
-- ----------------------------------------------------------------------------
comment on schema public is
  'Schéma exposé par la Data API. Chaque table a RLS + politiques + grants explicites.';
comment on schema private is
  'Helpers RLS et séquences internes. Jamais exposé par PostgREST.';

-- Recharge le cache de schéma PostgREST après les migrations.
notify pgrst, 'reload schema';

commit;
