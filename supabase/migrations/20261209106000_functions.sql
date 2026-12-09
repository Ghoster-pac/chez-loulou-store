-- ============================================================================
-- Chez LouLou — 07. Fonctions métier : checkout, paiements, stocks, admin
-- ============================================================================
-- Toutes les fonctions SECURITY DEFINER :
--   * ont un search_path vide et des noms qualifiés ;
--   * vérifient auth.uid() / private.is_admin() ;
--   * sont révoquées de PUBLIC puis accordées explicitement.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Helpers de propriété (utilisés par les politiques RLS / Storage)
-- ----------------------------------------------------------------------------
create or replace function private.owns_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.orders o
     where o.id = p_order_id
       and o.user_id = (select auth.uid())
  );
$$;

create or replace function private.owns_payment(p_payment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.payments p
      join public.orders o on o.id = p.order_id
     where p.id = p_payment_id
       and o.user_id = (select auth.uid())
  );
$$;

create or replace function private.owns_cart(p_cart_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.carts c
     where c.id = p_cart_id
       and c.user_id = (select auth.uid())
  );
$$;

create or replace function private.owns_conversation(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.ai_conversations c
     where c.id = p_conversation_id
       and c.user_id = (select auth.uid())
  );
$$;

revoke all on function private.owns_order(uuid) from public;
revoke all on function private.owns_payment(uuid) from public;
revoke all on function private.owns_cart(uuid) from public;
revoke all on function private.owns_conversation(uuid) from public;

grant execute on function private.owns_order(uuid) to authenticated;
grant execute on function private.owns_payment(uuid) to authenticated;
grant execute on function private.owns_cart(uuid) to authenticated;
grant execute on function private.owns_conversation(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- Stock : réservation / vente / libération
-- ----------------------------------------------------------------------------
create or replace function private.commit_order_stock(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order
    from public.orders
   where id = p_order_id
     for update;

  if not found then
    raise exception 'Commande introuvable.' using errcode = 'P0002';
  end if;

  if v_order.stock_committed_at is not null or v_order.stock_released_at is not null then
    return;
  end if;

  for v_item in
    select oi.variant_id, oi.quantity
      from public.order_items oi
     where oi.order_id = p_order_id
     order by oi.variant_id
  loop
    insert into public.stock_movements (
      variant_id, movement_type, on_hand_delta, reserved_delta,
      reason, reference_type, reference_id, created_by
    )
    values (
      v_item.variant_id, 'sale', -v_item.quantity, -v_item.quantity,
      'Paiement vérifié — ' || v_order.order_number,
      'order', p_order_id, (select auth.uid())
    );
  end loop;

  update public.orders
     set stock_committed_at = now()
   where id = p_order_id
     and stock_committed_at is null
     and stock_released_at is null;
end;
$$;

revoke all on function private.commit_order_stock(uuid) from public;

create or replace function private.release_order_stock(p_order_id uuid, p_was_committed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order
    from public.orders
   where id = p_order_id
     for update;

  if not found then
    return;
  end if;

  for v_item in
    select oi.variant_id, oi.quantity
      from public.order_items oi
     where oi.order_id = p_order_id
     order by oi.variant_id
  loop
    if p_was_committed then
      -- Déjà vendu : le stock physique revient.
      insert into public.stock_movements (
        variant_id, movement_type, on_hand_delta, reserved_delta,
        reason, reference_type, reference_id, created_by
      )
      values (
        v_item.variant_id, 'return', v_item.quantity, 0,
        'Annulation commande payée — ' || v_order.order_number,
        'order', p_order_id, (select auth.uid())
      );
    else
      -- Seulement réservé : libère la réservation.
      insert into public.stock_movements (
        variant_id, movement_type, on_hand_delta, reserved_delta,
        reason, reference_type, reference_id, created_by
      )
      values (
        v_item.variant_id, 'reservation_release', 0, -v_item.quantity,
        'Annulation commande — ' || v_order.order_number,
        'order', p_order_id, (select auth.uid())
      );
    end if;
  end loop;
end;
$$;

revoke all on function private.release_order_stock(uuid, boolean) from public;

-- ----------------------------------------------------------------------------
-- Invariants de commande + effets de bord d'annulation
-- ----------------------------------------------------------------------------
create or replace function private.prepare_order_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Les drapeaux d'idempotence ne peuvent pas être remis à zéro.
  if old.stock_committed_at is not null and new.stock_committed_at is null then
    raise exception 'stock_committed_at est immuable.' using errcode = '42501';
  end if;

  if old.stock_released_at is not null and new.stock_released_at is null then
    raise exception 'stock_released_at est immuable.' using errcode = '42501';
  end if;

  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'Une commande annulée ne peut pas être réactivée.' using errcode = '23514';
  end if;

  if new.status = 'cancelled' and old.status <> 'cancelled' then
    if old.status in ('delivered', 'refunded') then
      raise exception 'Une commande livrée/remboursée ne peut pas être annulée ainsi.'
        using errcode = '23514';
    end if;

    new.cancelled_at := coalesce(new.cancelled_at, now());
    new.stock_released_at := coalesce(new.stock_released_at, now());
    new.cancellation_reason := coalesce(new.cancellation_reason, 'Annulée');
  end if;

  if new.status = 'delivered' and old.status <> 'delivered' then
    new.delivered_at := coalesce(new.delivered_at, now());
  end if;

  return new;
end;
$$;

revoke all on function private.prepare_order_update() from public;

create trigger orders_prepare_update
before update on public.orders
for each row execute function private.prepare_order_update();

create or replace function private.on_order_cancelled()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.stock_released_at is null and new.stock_released_at is not null then
    perform private.release_order_stock(new.id, new.stock_committed_at is not null);

    -- Annule les tentatives de paiement encore ouvertes.
    update public.payments
       set status = 'cancelled'
     where order_id = new.id
       and status in ('pending', 'proof_submitted');

    -- Rend l'utilisation du coupon.
    if new.coupon_id is not null then
      update public.coupons
         set usage_count = greatest(0, usage_count - 1)
       where id = new.coupon_id;
    end if;
  end if;

  return null;
end;
$$;

revoke all on function private.on_order_cancelled() from public;

-- Déclenché à chaque mise à jour : le BEFORE trigger peut renseigner
-- stock_released_at sans que la colonne figure dans le SET du client.
-- La fonction vérifie elle-même la transition NULL -> NOT NULL.
create trigger orders_on_cancelled
after update on public.orders
for each row execute function private.on_order_cancelled();

-- ----------------------------------------------------------------------------
-- Paiements : validation admin + synchronisation du statut de commande
-- ----------------------------------------------------------------------------
create or replace function private.prepare_payment_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'verified' and new.status <> 'verified' then
    raise exception 'Un paiement vérifié ne peut pas être dé-vérifié.' using errcode = '23514';
  end if;

  if new.order_id is distinct from old.order_id
     or new.amount_xof is distinct from old.amount_xof
     or new.currency is distinct from old.currency
     or new.exchange_rate is distinct from old.exchange_rate then
    raise exception 'Les caractéristiques du paiement sont immuables.' using errcode = '42501';
  end if;

  if (select auth.uid()) is not null and new.verified_by is null and new.status = 'verified' then
    new.verified_by := (select auth.uid());
  end if;

  if new.status = 'verified' then
    new.verified_at := coalesce(new.verified_at, now());
  end if;

  return new;
end;
$$;

revoke all on function private.prepare_payment_update() from public;

create trigger payments_prepare_update
before update on public.payments
for each row execute function private.prepare_payment_update();

create or replace function private.on_payment_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  if new.status is not distinct from old.status then
    return null;
  end if;

  select * into v_order
    from public.orders
   where id = new.order_id
     for update;

  if not found then
    raise exception 'Commande introuvable pour ce paiement.' using errcode = '23503';
  end if;

  if new.status = 'verified' then
    if v_order.status in ('cancelled', 'refunded') then
      raise exception 'Impossible de vérifier un paiement sur une commande annulée/remboursée.'
        using errcode = '23514';
    end if;

    if new.amount_xof <> v_order.total_xof then
      raise exception 'Montant vérifié (%) différent du total de la commande (%).',
        new.amount_xof, v_order.total_xof
        using errcode = '23514';
    end if;

    update public.orders
       set payment_status = 'verified'
     where id = new.order_id;

    perform private.commit_order_stock(new.order_id);

  elsif new.status = 'proof_submitted' then
    update public.orders
       set payment_status = 'proof_submitted'
     where id = new.order_id
       and payment_status in ('pending', 'rejected');

  elsif new.status = 'rejected' then
    update public.orders
       set payment_status = 'rejected'
     where id = new.order_id
       and payment_status <> 'verified';

  elsif new.status in ('cancelled', 'refunded') then
    update public.orders
       set payment_status = case
         when payment_status = 'verified' then 'verified'::public.payment_status
         else new.status
       end
     where id = new.order_id;
  end if;

  return null;
end;
$$;

revoke all on function private.on_payment_status_change() from public;

create trigger payments_on_status_change
after update of status on public.payments
for each row execute function private.on_payment_status_change();

-- ----------------------------------------------------------------------------
-- Justificatifs : propriétaire + chemin Storage forcés
-- ----------------------------------------------------------------------------
create or replace function private.prepare_payment_proof()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.uid()) is not null then
      new.uploaded_by := (select auth.uid());

      if new.storage_path not like new.uploaded_by::text || '/%' then
        raise exception 'Le justificatif doit être stocké sous votre identifiant : <user_id>/<payment_id>/<fichier>.'
          using errcode = '42501';
      end if;
    end if;

    if not exists (
      select 1
        from public.payments p
        join public.orders o on o.id = p.order_id
       where p.id = new.payment_id
         and (new.uploaded_by is null or o.user_id = new.uploaded_by)
         and p.status <> 'verified'
    ) then
      raise exception 'Paiement introuvable ou déjà vérifié.' using errcode = '23503';
    end if;

    new.status := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.rejection_reason := null;
  else
    if (select auth.uid()) is not null and not private.is_admin() then
      raise exception 'Seul un administrateur peut modifier un justificatif.' using errcode = '42501';
    end if;

    if new.payment_id is distinct from old.payment_id
       or new.storage_path is distinct from old.storage_path
       or new.uploaded_by is distinct from old.uploaded_by then
      raise exception 'Les champs du justificatif sont immuables.' using errcode = '42501';
    end if;

    if new.status = 'rejected' and new.rejection_reason is null then
      raise exception 'Un motif de rejet est requis.' using errcode = '23514';
    end if;

    if new.status is distinct from old.status and (select auth.uid()) is not null then
      new.reviewed_by := (select auth.uid());
      new.reviewed_at := now();
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.prepare_payment_proof() from public;

create trigger payment_proofs_prepare
before insert or update on public.payment_proofs
for each row execute function private.prepare_payment_proof();

create or replace function private.on_payment_proof_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.payments
     set status = 'proof_submitted'
   where id = new.payment_id
     and status in ('pending', 'rejected');

  return null;
end;
$$;

revoke all on function private.on_payment_proof_created() from public;

create trigger payment_proofs_notify_payment
after insert on public.payment_proofs
for each row execute function private.on_payment_proof_created();

-- ----------------------------------------------------------------------------
-- Coupons
-- ----------------------------------------------------------------------------
create or replace function private.coupon_discount(
  p_code text,
  p_subtotal bigint,
  p_user_id uuid
)
returns table (coupon_id uuid, coupon_code text, discount_xof bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.coupons%rowtype;
  v_discount numeric(14, 2) := 0;
  v_eligible bigint := 0;
  v_usage integer := 0;
begin
  if p_code is null or btrim(p_code) = '' then
    return;
  end if;

  select * into c
    from public.coupons
   where code = upper(btrim(p_code))
     for update;

  if not found then
    raise exception 'Code promo inconnu.' using errcode = '22023';
  end if;

  if not c.is_active then
    raise exception 'Ce code promo n''est plus actif.' using errcode = '22023';
  end if;

  if c.starts_at is not null and now() < c.starts_at then
    raise exception 'Ce code promo n''est pas encore valable.' using errcode = '22023';
  end if;

  if c.ends_at is not null and now() > c.ends_at then
    raise exception 'Ce code promo a expiré.' using errcode = '22023';
  end if;

  if p_subtotal < c.min_order_xof then
    raise exception 'Montant minimum requis : % XOF.', c.min_order_xof using errcode = '22023';
  end if;

  if c.usage_limit is not null and c.usage_count >= c.usage_limit then
    raise exception 'Ce code promo a atteint sa limite d''utilisation.' using errcode = '22023';
  end if;

  select count(*) into v_usage
    from public.orders o
   where o.user_id = p_user_id
     and o.coupon_id = c.id
     and o.status <> 'cancelled';

  if v_usage >= c.per_user_limit then
    raise exception 'Vous avez déjà utilisé ce code promo.' using errcode = '22023';
  end if;

  if c.category_id is not null then
    select coalesce(sum(ci.quantity * coalesce(v.price_xof, p.base_price_xof)), 0)
      into v_eligible
      from public.carts ca
      join public.cart_items ci on ci.cart_id = ca.id
      join public.product_variants v on v.id = ci.variant_id
      join public.products p on p.id = v.product_id
     where ca.user_id = p_user_id
       and ca.status = 'active'
       and p.category_id = c.category_id;

    if v_eligible <= 0 then
      raise exception 'Ce code promo ne s''applique pas aux articles du panier.' using errcode = '22023';
    end if;
  else
    v_eligible := p_subtotal;
  end if;

  if c.discount_type = 'percentage' then
    v_discount := floor(v_eligible::numeric * c.discount_value / 100.0);
  else
    v_discount := least(c.discount_value, v_eligible::numeric);
  end if;

  if c.max_discount_xof is not null then
    v_discount := least(v_discount, c.max_discount_xof::numeric);
  end if;

  v_discount := greatest(0, least(v_discount, p_subtotal::numeric));

  return query select c.id, c.code, v_discount::bigint;
end;
$$;

revoke all on function private.coupon_discount(text, bigint, uuid) from public;

-- ----------------------------------------------------------------------------
-- Checkout : seule voie d'insertion d'une commande
-- ----------------------------------------------------------------------------
create or replace function public.checkout(
  p_address_id uuid default null,
  p_fulfillment_type public.fulfillment_type default 'delivery',
  p_delivery_zone_id uuid default null,
  p_coupon_code text default null,
  p_payment_method public.payment_method default null,
  p_currency public.currency_code default 'XOF',
  p_customer_note text default null
)
returns table (order_id uuid, order_number text, total_xof bigint, total_display numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cart public.carts%rowtype;
  v_item record;
  v_subtotal bigint := 0;
  v_discount bigint := 0;
  v_shipping bigint := 0;
  v_rate numeric(18, 8) := 1;
  v_zone public.delivery_zones%rowtype;
  v_zone_id uuid;
  v_rule public.shipping_rules%rowtype;
  v_address public.addresses%rowtype;
  v_address_json jsonb;
  v_coupon_id uuid;
  v_coupon_code text;
  v_order public.orders%rowtype;
  v_available integer;
  v_hours integer := 24;
  v_email text;
  v_phone text;
begin
  if v_user is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  if p_customer_note is not null and char_length(p_customer_note) > 1000 then
    raise exception 'Le message est trop long.' using errcode = '22001';
  end if;

  select * into v_cart
    from public.carts
   where user_id = v_user
     and status = 'active'
     for update;

  if not found then
    raise exception 'Panier actif introuvable.' using errcode = 'P0002';
  end if;

  -- Verrouille les lignes d'inventaire dans un ordre stable (anti-deadlock)
  -- et calcule le sous-total à partir des prix serveur.
  for v_item in
    select
      ci.variant_id,
      ci.quantity,
      v.price_xof,
      p.base_price_xof,
      p.name as product_name,
      p.status as product_status,
      v.is_active as variant_active
    from public.cart_items ci
    join public.product_variants v on v.id = ci.variant_id
    join public.products p on p.id = v.product_id
    where ci.cart_id = v_cart.id
    order by ci.variant_id
  loop
    if v_item.product_status <> 'active' or not v_item.variant_active then
      raise exception 'Produit indisponible : %.', v_item.product_name using errcode = '23514';
    end if;

    select i.quantity_on_hand - i.quantity_reserved
      into v_available
      from public.inventory i
     where i.variant_id = v_item.variant_id
       for update;

    v_available := coalesce(v_available, 0);

    if v_available < v_item.quantity then
      raise exception 'Stock insuffisant pour %.', v_item.product_name using errcode = '23514';
    end if;

    v_subtotal := v_subtotal
      + coalesce(v_item.price_xof, v_item.base_price_xof) * v_item.quantity;
  end loop;

  if v_subtotal <= 0 then
    raise exception 'Le panier est vide.' using errcode = '23514';
  end if;

  -- Livraison
  if p_fulfillment_type = 'delivery' then
    if p_address_id is null then
      raise exception 'Adresse de livraison requise.' using errcode = '23514';
    end if;

    select * into v_address
      from public.addresses
     where id = p_address_id
       and user_id = v_user;

    if not found then
      raise exception 'Adresse de livraison invalide.' using errcode = '42501';
    end if;

    if p_delivery_zone_id is null then
      raise exception 'Zone de livraison requise.' using errcode = '23514';
    end if;

    select * into v_zone
      from public.delivery_zones
     where id = p_delivery_zone_id
       and is_active;

    if not found then
      raise exception 'Zone de livraison indisponible.' using errcode = '23514';
    end if;

    v_zone_id := v_zone.id;

    select * into v_rule
      from public.shipping_rules sr
     where sr.zone_id = v_zone.id
       and sr.is_active
       and sr.min_order_xof <= v_subtotal
       and (sr.max_order_xof is null or v_subtotal <= sr.max_order_xof)
     order by sr.min_order_xof desc
     limit 1;

    if not found then
      raise exception 'Aucun tarif de livraison pour ce montant.' using errcode = '23514';
    end if;

    v_shipping := v_rule.fee_xof;
    if v_rule.free_shipping_threshold_xof is not null
       and v_subtotal >= v_rule.free_shipping_threshold_xof then
      v_shipping := 0;
    end if;

    v_address_json := jsonb_build_object(
      'label', v_address.label,
      'recipient_name', v_address.recipient_name,
      'phone', v_address.phone,
      'line1', v_address.line1,
      'line2', v_address.line2,
      'city', v_address.city,
      'region', v_address.region,
      'postal_code', v_address.postal_code,
      'country_code', v_address.country_code
    );
  else
    v_shipping := 0;
    v_address_json := null;
  end if;

  -- Taux de change figé
  if p_currency <> 'XOF' then
    select er.rate
      into v_rate
      from public.exchange_rates er
     where er.base_currency = 'XOF'
       and er.quote_currency = p_currency
       and er.is_active
     order by er.effective_at desc
     limit 1;

    if v_rate is null then
      raise exception 'Aucun taux de change actif pour %.', p_currency using errcode = '23514';
    end if;
  end if;

  -- Coupon
  if p_coupon_code is not null and btrim(p_coupon_code) <> '' then
    select cd.coupon_id, cd.coupon_code, cd.discount_xof
      into v_coupon_id, v_coupon_code, v_discount
      from private.coupon_discount(p_coupon_code, v_subtotal, v_user) as cd;
  end if;

  select email, phone into v_email, v_phone
    from public.profiles
   where id = v_user;

  select coalesce((s.value #>> '{}')::integer, 24)
    into v_hours
    from public.admin_settings s
   where s.key = 'orders.payment_window_hours';

  v_hours := coalesce(v_hours, 24);

  insert into public.orders (
    user_id, status, payment_status, fulfillment_type, currency, exchange_rate,
    subtotal_xof, discount_xof, shipping_xof, coupon_id, coupon_code,
    delivery_zone_id, shipping_address, customer_email, customer_phone,
    customer_note, payment_due_at
  )
  values (
    v_user, 'pending', 'pending', p_fulfillment_type, p_currency, v_rate,
    v_subtotal, v_discount, v_shipping, v_coupon_id, v_coupon_code,
    v_zone_id, v_address_json, v_email, v_phone,
    nullif(btrim(p_customer_note), ''), now() + make_interval(hours => v_hours)
  )
  returning * into v_order;

  -- Instantané des lignes
  insert into public.order_items (
    order_id, product_id, variant_id, product_name, product_slug,
    variant_name, sku, image_path, unit_price_xof, quantity
  )
  select
    v_order.id,
    p.id,
    v.id,
    p.name,
    p.slug,
    v.name,
    v.sku,
    (
      select pi.storage_path
        from public.product_images pi
       where pi.product_id = p.id
         and (pi.variant_id = v.id or pi.variant_id is null)
       order by pi.is_primary desc, pi.position
       limit 1
    ),
    coalesce(v.price_xof, p.base_price_xof),
    ci.quantity
  from public.cart_items ci
  join public.product_variants v on v.id = ci.variant_id
  join public.products p on p.id = v.product_id
  where ci.cart_id = v_cart.id;

  -- Réservation du stock
  for v_item in
    select oi.variant_id, oi.quantity
      from public.order_items oi
     where oi.order_id = v_order.id
     order by oi.variant_id
  loop
    insert into public.stock_movements (
      variant_id, movement_type, on_hand_delta, reserved_delta,
      reason, reference_type, reference_id, created_by
    )
    values (
      v_item.variant_id, 'reservation', 0, v_item.quantity,
      'Réservation commande ' || v_order.order_number,
      'order', v_order.id, v_user
    );
  end loop;

  -- Paiement manuel initial (optionnel : le client peut le créer ensuite)
  if p_payment_method is not null then
    insert into public.payments (
      order_id, amount_xof, currency, exchange_rate, method, status
    )
    values (
      v_order.id, v_order.total_xof, p_currency, v_rate, p_payment_method, 'pending'
    );
  end if;

  if v_coupon_id is not null then
    update public.coupons
       set usage_count = usage_count + 1
     where id = v_coupon_id;
  end if;

  -- Panier converti + nouveau panier actif.
  delete from public.cart_items where cart_id = v_cart.id;
  update public.carts set status = 'converted' where id = v_cart.id;
  insert into public.carts (user_id) values (v_user);

  return query
    select v_order.id, v_order.order_number, v_order.total_xof, v_order.total_display;
end;
$$;

revoke all on function public.checkout(
  uuid, public.fulfillment_type, uuid, text, public.payment_method, public.currency_code, text
) from public;
grant execute on function public.checkout(
  uuid, public.fulfillment_type, uuid, text, public.payment_method, public.currency_code, text
) to authenticated;

-- ----------------------------------------------------------------------------
-- Validation d'un coupon sans dévoiler la table
-- ----------------------------------------------------------------------------
create or replace function public.validate_coupon(p_code text, p_subtotal bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  if p_subtotal is null or p_subtotal <= 0 then
    return jsonb_build_object('valid', false, 'message', 'Montant invalide.');
  end if;

  select * into r from private.coupon_discount(p_code, p_subtotal, (select auth.uid()));

  return jsonb_build_object(
    'valid', true,
    'code', r.coupon_code,
    'discount_xof', r.discount_xof
  );
exception
  when others then
    return jsonb_build_object('valid', false, 'message', sqlerrm);
end;
$$;

revoke all on function public.validate_coupon(text, bigint) from public;
grant execute on function public.validate_coupon(text, bigint) to authenticated;

-- ----------------------------------------------------------------------------
-- Paiement (création côté propriétaire)
-- ----------------------------------------------------------------------------
create or replace function public.create_payment(
  p_order_id uuid,
  p_method public.payment_method,
  p_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_order public.orders%rowtype;
  v_payment_id uuid;
begin
  if v_user is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  select * into v_order
    from public.orders
   where id = p_order_id
     and user_id = v_user
     for update;

  if not found then
    raise exception 'Commande introuvable.' using errcode = '42501';
  end if;

  if v_order.status in ('cancelled', 'refunded') then
    raise exception 'Cette commande ne peut plus être payée.' using errcode = '23514';
  end if;

  if v_order.payment_status = 'verified' then
    raise exception 'Cette commande est déjà payée.' using errcode = '23514';
  end if;

  if exists (
    select 1 from public.payments p
     where p.order_id = p_order_id
       and p.status in ('pending', 'proof_submitted', 'verified')
  ) then
    raise exception 'Un paiement est déjà en cours pour cette commande.' using errcode = '23505';
  end if;

  insert into public.payments (
    order_id, amount_xof, currency, exchange_rate, method, status, reference
  )
  values (
    v_order.id, v_order.total_xof, v_order.currency, v_order.exchange_rate,
    p_method, 'pending', nullif(btrim(p_reference), '')
  )
  returning id into v_payment_id;

  return v_payment_id;
end;
$$;

revoke all on function public.create_payment(uuid, public.payment_method, text) from public;
grant execute on function public.create_payment(uuid, public.payment_method, text) to authenticated;

-- ----------------------------------------------------------------------------
-- Annulation par le client
-- ----------------------------------------------------------------------------
create or replace function public.cancel_my_order(p_order_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  update public.orders
     set status = 'cancelled',
         cancellation_reason = coalesce(nullif(btrim(p_reason), ''), 'Annulée par le client')
   where id = p_order_id
     and user_id = v_user
     and status in ('pending', 'confirmed')
     and payment_status <> 'verified'
  returning id into v_id;

  if v_id is null then
    raise exception 'Commande non annulable.' using errcode = '23514';
  end if;
end;
$$;

revoke all on function public.cancel_my_order(uuid, text) from public;
grant execute on function public.cancel_my_order(uuid, text) to authenticated;

-- ----------------------------------------------------------------------------
-- Opérations administrateur
-- ----------------------------------------------------------------------------
create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;

  update public.orders
     set status = p_status,
         cancellation_reason = coalesce(nullif(btrim(p_reason), ''), cancellation_reason),
         confirmed_at = case
           when p_status = 'confirmed' then coalesce(confirmed_at, now())
           else confirmed_at
         end,
         cancelled_at = case
           when p_status = 'cancelled' then coalesce(cancelled_at, now())
           else cancelled_at
         end,
         delivered_at = case
           when p_status = 'delivered' then coalesce(delivered_at, now())
           else delivered_at
         end
   where id = p_order_id;

  if not found then
    raise exception 'Commande introuvable.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_update_order_status(uuid, public.order_status, text) from public;
grant execute on function public.admin_update_order_status(uuid, public.order_status, text) to authenticated;

-- Note interne : jamais exposée par public.my_orders.
create or replace function public.admin_set_order_note(
  p_order_id uuid,
  p_internal_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;

  if p_internal_note is not null and char_length(p_internal_note) > 2000 then
    raise exception 'La note interne est trop longue.' using errcode = '22001';
  end if;

  update public.orders
     set internal_note = nullif(btrim(p_internal_note), '')
   where id = p_order_id;

  if not found then
    raise exception 'Commande introuvable.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_set_order_note(uuid, text) from public;
grant execute on function public.admin_set_order_note(uuid, text) to authenticated;

create or replace function public.admin_review_payment(
  p_payment_id uuid,
  p_approve boolean,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;

  if not p_approve and nullif(btrim(p_reason), '') is null then
    raise exception 'Un motif de rejet est requis.' using errcode = '23514';
  end if;

  update public.payments
     set status = case when p_approve then 'verified'::public.payment_status
                       else 'rejected'::public.payment_status end,
         rejection_reason = case when p_approve then null else btrim(p_reason) end,
         verified_by = (select auth.uid()),
         verified_at = case when p_approve then now() else verified_at end
   where id = p_payment_id
     and status in ('pending', 'proof_submitted', 'rejected');

  if not found then
    raise exception 'Paiement introuvable ou déjà traité.' using errcode = 'P0002';
  end if;

  update public.payment_proofs
     set status = case when p_approve then 'approved'::public.payment_proof_status
                       else 'rejected'::public.payment_proof_status end,
         rejection_reason = case when p_approve then null else btrim(p_reason) end
   where payment_id = p_payment_id
     and status = 'pending';
end;
$$;

revoke all on function public.admin_review_payment(uuid, boolean, text) from public;
grant execute on function public.admin_review_payment(uuid, boolean, text) to authenticated;

create or replace function public.admin_adjust_stock(
  p_variant_id uuid,
  p_on_hand_delta integer,
  p_reserved_delta integer default 0,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;

  if coalesce(p_on_hand_delta, 0) = 0 and coalesce(p_reserved_delta, 0) = 0 then
    raise exception 'Aucun mouvement demandé.' using errcode = '23514';
  end if;

  insert into public.stock_movements (
    variant_id, movement_type, on_hand_delta, reserved_delta,
    reason, reference_type, created_by
  )
  values (
    p_variant_id,
    (case when coalesce(p_on_hand_delta, 0) < 0 then 'correction' else 'adjustment' end)::public.stock_movement_type,
    coalesce(p_on_hand_delta, 0),
    coalesce(p_reserved_delta, 0),
    coalesce(nullif(btrim(p_reason), ''), 'Ajustement administrateur'),
    'manual',
    (select auth.uid())
  );
end;
$$;

revoke all on function public.admin_adjust_stock(uuid, integer, integer, text) from public;
grant execute on function public.admin_adjust_stock(uuid, integer, integer, text) to authenticated;

create or replace function public.admin_set_user_active(p_user_id uuid, p_is_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;

  if p_user_id = (select auth.uid()) and not p_is_active then
    raise exception 'Un administrateur ne peut pas se désactiver lui-même.' using errcode = '23514';
  end if;

  if not p_is_active then
    if exists (
      select 1 from public.profiles
       where id = p_user_id and role = 'admin' and is_active
    ) and (
      select count(*) from public.profiles
       where role = 'admin' and is_active
    ) <= 1 then
      raise exception 'Impossible de désactiver le dernier administrateur actif.' using errcode = '23514';
    end if;
  end if;

  update public.profiles
     set is_active = p_is_active
   where id = p_user_id;

  if not found then
    raise exception 'Profil introuvable.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_set_user_active(uuid, boolean) from public;
grant execute on function public.admin_set_user_active(uuid, boolean) to authenticated;

-- ----------------------------------------------------------------------------
-- Expiration des commandes impayées (à planifier avec pg_cron)
-- ----------------------------------------------------------------------------
create or replace function public.expire_unpaid_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
begin
  update public.orders
     set status = 'cancelled',
         cancellation_reason = 'Délai de paiement expiré'
   where status in ('pending', 'confirmed')
     and payment_status in ('pending', 'proof_submitted')
     and payment_due_at < now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.expire_unpaid_orders() from public;
revoke all on function public.expire_unpaid_orders() from anon, authenticated;
grant execute on function public.expire_unpaid_orders() to service_role;

create or replace function public.admin_expire_unpaid_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;

  return public.expire_unpaid_orders();
end;
$$;

revoke all on function public.admin_expire_unpaid_orders() from public;
grant execute on function public.admin_expire_unpaid_orders() to authenticated;

commit;
