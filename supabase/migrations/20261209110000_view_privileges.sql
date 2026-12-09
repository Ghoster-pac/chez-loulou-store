-- ============================================================================
-- Chez LouLou — 11. Privilèges des vues publiques et filtrées
-- ============================================================================
-- Supabase accorde par défaut tous les privilèges sur les nouveaux objets aux
-- rôles Data API. Les vues créées après le « revoke all » de la migration RLS
-- ont donc hérité de INSERT/UPDATE/DELETE/TRUNCATE pour anon/authenticated.
--
-- On ne conserve que le SELECT strictement nécessaire :
--   * vues publiques  -> anon + authenticated ;
--   * vues commandes  -> authenticated uniquement (le filtre interne applique
--     auth.uid() / private.is_admin()).
-- ============================================================================

begin;

revoke all on
  public.reviews_public,
  public.product_availability,
  public.current_exchange_rates,
  public.my_orders,
  public.admin_orders
from anon, authenticated;

grant select on public.reviews_public to anon, authenticated;
grant select on public.product_availability to anon, authenticated;
grant select on public.current_exchange_rates to anon, authenticated;
grant select on public.my_orders to authenticated;
grant select on public.admin_orders to authenticated;

-- Le rôle serveur conserve tous les privilèges sur les vues.
grant all privileges on
  public.reviews_public,
  public.product_availability,
  public.current_exchange_rates,
  public.my_orders,
  public.admin_orders
to service_role;

notify pgrst, 'reload schema';

commit;
