-- ============================================================================
-- Chez LouLou — 12. Révocation des EXECUTE implicites pour anon
-- ============================================================================
-- Les privilèges par défaut Supabase accordent EXECUTE aux rôles Data API sur
-- les nouvelles fonctions. `revoke ... from public` ne suffit donc pas : anon
-- héritait de toutes les RPC métier (checkout, admin_*, etc.).
--
-- Les fonctions vérifient déjà auth.uid()/is_admin(), mais un rôle anonyme ne
-- doit même pas pouvoir les appeler. On révoque explicitement anon, sans
-- toucher aux grants légitimes de authenticated/service_role.
-- ============================================================================

begin;

revoke execute on all functions in schema public from anon;
revoke execute on all functions in schema private from anon;

-- Ceinture et bretelles : PUBLIC ne doit plus rien exécuter implicitement.
revoke execute on all functions in schema public from public;
revoke execute on all functions in schema private from public;

notify pgrst, 'reload schema';

commit;
