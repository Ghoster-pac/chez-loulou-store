-- ============================================================================
-- Chez LouLou — 08. Row Level Security : politiques et privilèges minimaux
-- ============================================================================
-- Principe : un GRANT ouvre l'objet, une POLICY filtre les lignes.
-- Les deux sont nécessaires. Aucune table privée n'est lisible par anon.
-- ============================================================================

begin;

-- Les rôles Data API ont besoin d'USAGE sur le schéma public (en plus des
-- privilèges par table). Le schéma private n'est utilisé que par les helpers
-- RLS, jamais exposé par PostgREST.
grant usage on schema public to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Activation RLS (les 25 tables exposées)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.admin_settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.inventory enable row level security;
alter table public.stock_movements enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.payment_proofs enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.shipping_rules enable row level security;
alter table public.shipments enable row level security;
alter table public.coupons enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.audit_logs enable row level security;
alter table public.exchange_rates enable row level security;

-- ----------------------------------------------------------------------------
-- Retrait des grants par défaut (le RLS ne suffit pas)
-- ----------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- ----------------------------------------------------------------------------
-- Vue publique des avis (sans user_id ni email)
-- ----------------------------------------------------------------------------
create view public.reviews_public
with (security_barrier = true) as
select
  r.id,
  r.product_id,
  r.rating,
  r.title,
  r.body,
  r.is_verified_purchase,
  r.created_at
from public.reviews r
where r.status = 'approved';

comment on view public.reviews_public is
  'Avis approuvés, sans identité du client. Vue SECURITY DEFINER volontairement restreinte en colonnes.';

grant select on public.reviews_public to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Profils
-- ----------------------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (full_name, phone, avatar_path, marketing_opt_in, last_seen_at)
  on public.profiles to authenticated;

create policy profiles_select_own_or_admin
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select private.is_admin()));

create policy profiles_update_own
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy profiles_update_admin
on public.profiles for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

-- Aucune policy INSERT/DELETE : le profil est créé/supprimé via auth.users.

-- ----------------------------------------------------------------------------
-- Réglages
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.admin_settings to authenticated;
grant select on public.admin_settings to anon;

create policy admin_settings_select_public
on public.admin_settings for select to anon, authenticated
using (is_public);

create policy admin_settings_select_admin
on public.admin_settings for select to authenticated
using ((select private.is_admin()));

create policy admin_settings_insert_admin
on public.admin_settings for insert to authenticated
with check ((select private.is_admin()));

create policy admin_settings_update_admin
on public.admin_settings for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy admin_settings_delete_admin
on public.admin_settings for delete to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Catalogue public
-- ----------------------------------------------------------------------------
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

create policy categories_select_public
on public.categories for select to anon, authenticated
using (is_active);

create policy categories_select_admin
on public.categories for select to authenticated
using ((select private.is_admin()));

create policy categories_write_admin
on public.categories for insert to authenticated
with check ((select private.is_admin()));

create policy categories_update_admin
on public.categories for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy categories_delete_admin
on public.categories for delete to authenticated
using ((select private.is_admin()));

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

create policy products_select_public
on public.products for select to anon, authenticated
using (status = 'active');

create policy products_select_admin
on public.products for select to authenticated
using ((select private.is_admin()));

create policy products_insert_admin
on public.products for insert to authenticated
with check ((select private.is_admin()));

create policy products_update_admin
on public.products for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy products_delete_admin
on public.products for delete to authenticated
using ((select private.is_admin()));

grant select on public.product_variants to anon, authenticated;
grant insert, update, delete on public.product_variants to authenticated;

create policy product_variants_select_public
on public.product_variants for select to anon, authenticated
using (
  is_active
  and exists (
    select 1 from public.products p
     where p.id = product_id and p.status = 'active'
  )
);

create policy product_variants_select_admin
on public.product_variants for select to authenticated
using ((select private.is_admin()));

create policy product_variants_insert_admin
on public.product_variants for insert to authenticated
with check ((select private.is_admin()));

create policy product_variants_update_admin
on public.product_variants for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy product_variants_delete_admin
on public.product_variants for delete to authenticated
using ((select private.is_admin()));

grant select on public.product_images to anon, authenticated;
grant insert, update, delete on public.product_images to authenticated;

create policy product_images_select_public
on public.product_images for select to anon, authenticated
using (
  exists (
    select 1 from public.products p
     where p.id = product_id and p.status = 'active'
  )
);

create policy product_images_select_admin
on public.product_images for select to authenticated
using ((select private.is_admin()));

create policy product_images_insert_admin
on public.product_images for insert to authenticated
with check ((select private.is_admin()));

create policy product_images_update_admin
on public.product_images for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy product_images_delete_admin
on public.product_images for delete to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Stocks : lecture admin uniquement, écriture via RPC/triggers
-- ----------------------------------------------------------------------------
grant select on public.inventory to authenticated;
grant select on public.stock_movements to authenticated;

create policy inventory_select_admin
on public.inventory for select to authenticated
using ((select private.is_admin()));

create policy stock_movements_select_admin
on public.stock_movements for select to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Adresses
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.addresses to authenticated;

create policy addresses_select_own
on public.addresses for select to authenticated
using (user_id = (select auth.uid()));

create policy addresses_select_admin
on public.addresses for select to authenticated
using ((select private.is_admin()));

create policy addresses_insert_own
on public.addresses for insert to authenticated
with check (user_id = (select auth.uid()));

create policy addresses_update_own
on public.addresses for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy addresses_delete_own
on public.addresses for delete to authenticated
using (user_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- Paniers (jamais visibles par l'admin : donnée strictement privée)
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.carts to authenticated;

create policy carts_select_own
on public.carts for select to authenticated
using (user_id = (select auth.uid()));

create policy carts_insert_own
on public.carts for insert to authenticated
with check (user_id = (select auth.uid()));

create policy carts_update_own
on public.carts for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy carts_delete_own
on public.carts for delete to authenticated
using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.cart_items to authenticated;

create policy cart_items_select_own
on public.cart_items for select to authenticated
using ((select private.owns_cart(cart_id)));

create policy cart_items_insert_own
on public.cart_items for insert to authenticated
with check ((select private.owns_cart(cart_id)));

create policy cart_items_update_own
on public.cart_items for update to authenticated
using ((select private.owns_cart(cart_id)))
with check ((select private.owns_cart(cart_id)));

create policy cart_items_delete_own
on public.cart_items for delete to authenticated
using ((select private.owns_cart(cart_id)));

-- ----------------------------------------------------------------------------
-- Commandes (création via public.checkout, lecture via vues filtrées)
-- ----------------------------------------------------------------------------
-- Aucun GRANT direct sur public.orders : les colonnes internes (note privée,
-- drapeaux de stock) ne doivent jamais parvenir au navigateur. Les clients
-- lisent public.my_orders, les admins public.admin_orders (voir plus bas).
-- Les écritures passent par les RPC checkout / cancel_my_order /
-- admin_update_order_status / admin_set_order_note.

create policy orders_select_own
on public.orders for select to authenticated
using (user_id = (select auth.uid()));

create policy orders_select_admin
on public.orders for select to authenticated
using ((select private.is_admin()));

create policy orders_update_admin
on public.orders for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

grant select on public.order_items to authenticated;

create policy order_items_select_own
on public.order_items for select to authenticated
using ((select private.owns_order(order_id)));

create policy order_items_select_admin
on public.order_items for select to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Paiements
-- ----------------------------------------------------------------------------
-- Création via public.create_payment, vérification via public.admin_review_payment.
grant select on public.payments to authenticated;

create policy payments_select_own
on public.payments for select to authenticated
using ((select private.owns_payment(id)));

create policy payments_select_admin
on public.payments for select to authenticated
using ((select private.is_admin()));

create policy payments_update_admin
on public.payments for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Justificatifs de paiement (bucket privé)
-- ----------------------------------------------------------------------------
-- Dépôt par le client, revue via public.admin_review_payment.
grant select, insert on public.payment_proofs to authenticated;

create policy payment_proofs_select_own
on public.payment_proofs for select to authenticated
using ((select private.owns_payment(payment_id)));

create policy payment_proofs_select_admin
on public.payment_proofs for select to authenticated
using ((select private.is_admin()));

create policy payment_proofs_insert_own
on public.payment_proofs for insert to authenticated
with check (
  (select private.owns_payment(payment_id))
  and uploaded_by = (select auth.uid())
  and storage_path like (select auth.uid())::text || '/%'
);

create policy payment_proofs_update_admin
on public.payment_proofs for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

-- Aucune policy DELETE : un justificatif ne se supprime pas côté client.

-- ----------------------------------------------------------------------------
-- Livraison
-- ----------------------------------------------------------------------------
grant select on public.delivery_zones to anon, authenticated;
grant insert, update, delete on public.delivery_zones to authenticated;

create policy delivery_zones_select_public
on public.delivery_zones for select to anon, authenticated
using (is_active);

create policy delivery_zones_select_admin
on public.delivery_zones for select to authenticated
using ((select private.is_admin()));

create policy delivery_zones_insert_admin
on public.delivery_zones for insert to authenticated
with check ((select private.is_admin()));

create policy delivery_zones_update_admin
on public.delivery_zones for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy delivery_zones_delete_admin
on public.delivery_zones for delete to authenticated
using ((select private.is_admin()));

grant select on public.shipping_rules to anon, authenticated;
grant insert, update, delete on public.shipping_rules to authenticated;

create policy shipping_rules_select_public
on public.shipping_rules for select to anon, authenticated
using (
  is_active
  and exists (
    select 1 from public.delivery_zones z
     where z.id = zone_id and z.is_active
  )
);

create policy shipping_rules_select_admin
on public.shipping_rules for select to authenticated
using ((select private.is_admin()));

create policy shipping_rules_insert_admin
on public.shipping_rules for insert to authenticated
with check ((select private.is_admin()));

create policy shipping_rules_update_admin
on public.shipping_rules for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy shipping_rules_delete_admin
on public.shipping_rules for delete to authenticated
using ((select private.is_admin()));

grant select, insert, update, delete on public.shipments to authenticated;

create policy shipments_select_own
on public.shipments for select to authenticated
using ((select private.owns_order(order_id)));

create policy shipments_select_admin
on public.shipments for select to authenticated
using ((select private.is_admin()));

create policy shipments_insert_admin
on public.shipments for insert to authenticated
with check ((select private.is_admin()));

create policy shipments_update_admin
on public.shipments for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy shipments_delete_admin
on public.shipments for delete to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Coupons : jamais listés publiquement
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.coupons to authenticated;

create policy coupons_select_admin
on public.coupons for select to authenticated
using ((select private.is_admin()));

create policy coupons_insert_admin
on public.coupons for insert to authenticated
with check ((select private.is_admin()));

create policy coupons_update_admin
on public.coupons for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy coupons_delete_admin
on public.coupons for delete to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Avis
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.reviews to authenticated;

create policy reviews_select_own
on public.reviews for select to authenticated
using (user_id = (select auth.uid()));

create policy reviews_select_admin
on public.reviews for select to authenticated
using ((select private.is_admin()));

create policy reviews_insert_own
on public.reviews for insert to authenticated
with check (user_id = (select auth.uid()) or (select private.is_admin()));

create policy reviews_update_own
on public.reviews for update to authenticated
using (user_id = (select auth.uid()) and status = 'pending')
with check (user_id = (select auth.uid()) and status = 'pending');

create policy reviews_update_admin
on public.reviews for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy reviews_delete_own
on public.reviews for delete to authenticated
using (user_id = (select auth.uid()) and status = 'pending');

create policy reviews_delete_admin
on public.reviews for delete to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Notifications
-- ----------------------------------------------------------------------------
grant select, insert, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy notifications_select_own
on public.notifications for select to authenticated
using (user_id = (select auth.uid()));

create policy notifications_select_admin
on public.notifications for select to authenticated
using ((select private.is_admin()));

create policy notifications_insert_admin
on public.notifications for insert to authenticated
with check ((select private.is_admin()));

create policy notifications_update_own
on public.notifications for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy notifications_update_admin
on public.notifications for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy notifications_delete_own
on public.notifications for delete to authenticated
using (user_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- Conversations IA
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.ai_conversations to authenticated;

create policy ai_conversations_select_own
on public.ai_conversations for select to authenticated
using (user_id = (select auth.uid()));

create policy ai_conversations_select_admin
on public.ai_conversations for select to authenticated
using ((select private.is_admin()));

create policy ai_conversations_insert_own
on public.ai_conversations for insert to authenticated
with check (user_id = (select auth.uid()));

create policy ai_conversations_update_own
on public.ai_conversations for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy ai_conversations_delete_own
on public.ai_conversations for delete to authenticated
using (user_id = (select auth.uid()));

grant select, insert on public.ai_messages to authenticated;

create policy ai_messages_select_own
on public.ai_messages for select to authenticated
using ((select private.owns_conversation(conversation_id)));

create policy ai_messages_select_admin
on public.ai_messages for select to authenticated
using ((select private.is_admin()));

create policy ai_messages_insert_own
on public.ai_messages for insert to authenticated
with check (
  (select private.owns_conversation(conversation_id))
  and role = 'user'
);

create policy ai_messages_insert_admin
on public.ai_messages for insert to authenticated
with check ((select private.is_admin()));

-- Aucune policy UPDATE/DELETE : un message IA est immuable côté client.

-- ----------------------------------------------------------------------------
-- Audit : lecture admin, aucune écriture client
-- ----------------------------------------------------------------------------
grant select on public.audit_logs to authenticated;

create policy audit_logs_select_admin
on public.audit_logs for select to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Taux de change
-- ----------------------------------------------------------------------------
grant select (base_currency, quote_currency, rate, source, effective_at, is_active)
  on public.exchange_rates to anon;
grant select on public.exchange_rates to authenticated;
grant insert, update, delete on public.exchange_rates to authenticated;

create policy exchange_rates_select_public
on public.exchange_rates for select to anon, authenticated
using (is_active);

create policy exchange_rates_select_admin
on public.exchange_rates for select to authenticated
using ((select private.is_admin()));

create policy exchange_rates_insert_admin
on public.exchange_rates for insert to authenticated
with check ((select private.is_admin()));

create policy exchange_rates_update_admin
on public.exchange_rates for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy exchange_rates_delete_admin
on public.exchange_rates for delete to authenticated
using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- Vues publiques
-- ----------------------------------------------------------------------------
grant select on public.product_availability to anon, authenticated;
grant select on public.current_exchange_rates to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Vues filtrées des commandes
-- ----------------------------------------------------------------------------
-- SECURITY DEFINER volontaire : la vue est propriétaire des données et applique
-- elle-même le filtre d'identité. Aucune colonne interne n'est exposée au client.
create view public.my_orders
with (security_barrier = true) as
select
  o.id,
  o.order_number,
  o.status,
  o.payment_status,
  o.fulfillment_type,
  o.currency,
  o.exchange_rate,
  o.subtotal_xof,
  o.discount_xof,
  o.shipping_xof,
  o.tax_xof,
  o.total_xof,
  o.total_display,
  o.coupon_code,
  o.delivery_zone_id,
  o.shipping_address,
  o.billing_address,
  o.customer_email,
  o.customer_phone,
  o.customer_note,
  o.payment_due_at,
  o.confirmed_at,
  o.cancelled_at,
  o.delivered_at,
  o.cancellation_reason,
  o.placed_at,
  o.created_at,
  o.updated_at
from public.orders o
where o.user_id = (select auth.uid());

comment on view public.my_orders is
  'Commandes du client connecté, sans note interne ni drapeaux de stock.';

create view public.admin_orders
with (security_barrier = true) as
select o.*
from public.orders o
where (select private.is_admin());

comment on view public.admin_orders is
  'Vue complète des commandes réservée aux administrateurs.';

grant select on public.my_orders to authenticated;
grant select on public.admin_orders to authenticated;

commit;
