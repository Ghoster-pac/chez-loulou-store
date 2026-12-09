-- ============================================================================
-- Chez LouLou — 05. Commerce : livraison, coupons, commandes, paiements
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Zones de livraison
-- ----------------------------------------------------------------------------
create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  city text not null check (char_length(city) between 1 and 120),
  region text check (region is null or char_length(region) <= 120),
  country_code char(2) not null default 'CI' check (country_code ~ '^[A-Z]{2}$'),
  is_active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint delivery_zones_identity_key unique (country_code, city, name)
);

create index delivery_zones_active_idx
  on public.delivery_zones (country_code, city, position)
  where is_active;

create trigger delivery_zones_set_updated_at
before update on public.delivery_zones
for each row execute function private.set_updated_at();

comment on table public.delivery_zones is
  'Zones desservies. Lecture publique des zones actives pour le tunnel de commande.';

-- ----------------------------------------------------------------------------
-- Règles tarifaires de livraison
-- ----------------------------------------------------------------------------
create table public.shipping_rules (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.delivery_zones (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  min_order_xof bigint not null default 0 check (min_order_xof >= 0),
  max_order_xof bigint check (max_order_xof is null or max_order_xof >= min_order_xof),
  fee_xof bigint not null check (fee_xof >= 0),
  free_shipping_threshold_xof bigint check (
    free_shipping_threshold_xof is null or free_shipping_threshold_xof >= 0
  ),
  eta_min_days integer check (eta_min_days is null or eta_min_days >= 0),
  eta_max_days integer check (eta_max_days is null or eta_max_days >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shipping_rules_eta_order check (
    eta_min_days is null or eta_max_days is null or eta_max_days >= eta_min_days
  )
);

create index shipping_rules_zone_active_idx
  on public.shipping_rules (zone_id, min_order_xof)
  where is_active;

create trigger shipping_rules_set_updated_at
before update on public.shipping_rules
for each row execute function private.set_updated_at();

comment on table public.shipping_rules is
  'Barème par zone : tranche de sous-total, frais, seuil de gratuité et délai. Modifiable par l''admin.';

-- ----------------------------------------------------------------------------
-- Coupons
-- ----------------------------------------------------------------------------
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{3,32}$'),
  description text check (description is null or char_length(description) <= 200),
  discount_type public.coupon_type not null,
  discount_value numeric(14, 2) not null check (discount_value > 0),
  min_order_xof bigint not null default 0 check (min_order_xof >= 0),
  max_discount_xof bigint check (max_discount_xof is null or max_discount_xof >= 0),
  category_id uuid references public.categories (id) on delete set null,
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit >= 0),
  usage_count integer not null default 0 check (usage_count >= 0),
  per_user_limit integer not null default 1 check (per_user_limit >= 1),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coupons_percentage_range check (
    discount_type <> 'percentage' or discount_value <= 100
  ),
  constraint coupons_dates_order check (
    starts_at is null or ends_at is null or ends_at > starts_at
  ),
  constraint coupons_usage_count_within_limit check (
    usage_limit is null or usage_count <= usage_limit
  )
);

create index coupons_active_idx on public.coupons (is_active, starts_at, ends_at);
create index coupons_category_idx on public.coupons (category_id)
  where category_id is not null;

create trigger coupons_set_updated_at
before update on public.coupons
for each row execute function private.set_updated_at();

create or replace function private.normalize_coupon_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.code := upper(btrim(new.code));
  return new;
end;
$$;

revoke all on function private.normalize_coupon_code() from public;

create trigger coupons_normalize_code
before insert or update of code on public.coupons
for each row execute function private.normalize_coupon_code();

comment on table public.coupons is
  'Coupons jamais listés publiquement. Validation uniquement via public.validate_coupon().';

-- ----------------------------------------------------------------------------
-- Numérotation des commandes
-- ----------------------------------------------------------------------------
create sequence private.order_number_seq start with 1 increment by 1;

create or replace function private.next_order_number()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select 'CL-' || to_char(now(), 'YYYYMMDD') || '-'
         || lpad(nextval('private.order_number_seq')::text, 5, '0');
$$;

revoke all on function private.next_order_number() from public;
revoke all on sequence private.order_number_seq from public;

-- ----------------------------------------------------------------------------
-- Commandes
-- ----------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default private.next_order_number(),
  user_id uuid not null references auth.users (id) on delete restrict,
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'pending',
  fulfillment_type public.fulfillment_type not null default 'delivery',

  -- Devise d'affichage choisie au moment de l'achat + taux figé.
  -- exchange_rate = nombre d'unités XOF pour 1 unité de la devise affichée.
  currency public.currency_code not null default 'XOF',
  exchange_rate numeric(18, 8) not null default 1 check (exchange_rate > 0),

  subtotal_xof bigint not null check (subtotal_xof >= 0),
  discount_xof bigint not null default 0 check (discount_xof >= 0),
  shipping_xof bigint not null default 0 check (shipping_xof >= 0),
  tax_xof bigint not null default 0 check (tax_xof >= 0),
  total_xof bigint generated always as (
    subtotal_xof - discount_xof + shipping_xof + tax_xof
  ) stored,
  total_display numeric(14, 2) generated always as (
    round(
      (subtotal_xof - discount_xof + shipping_xof + tax_xof)::numeric
      / exchange_rate,
      2
    )
  ) stored,

  coupon_id uuid references public.coupons (id) on delete set null,
  coupon_code text,
  delivery_zone_id uuid references public.delivery_zones (id) on delete set null,

  -- Instantanés : la commande reste lisible même si l'adresse est supprimée.
  shipping_address jsonb,
  billing_address jsonb,
  customer_email text,
  customer_phone text,
  customer_note text check (customer_note is null or char_length(customer_note) <= 1000),
  internal_note text check (internal_note is null or char_length(internal_note) <= 2000),

  payment_due_at timestamptz not null default (now() + interval '24 hours'),
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  delivered_at timestamptz,
  cancellation_reason text check (
    cancellation_reason is null or char_length(cancellation_reason) <= 500
  ),
  -- Drapeaux d'idempotence des mouvements de stock.
  stock_committed_at timestamptz,
  stock_released_at timestamptz,

  placed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint orders_discount_lte_subtotal check (discount_xof <= subtotal_xof),
  constraint orders_delivery_needs_address check (
    fulfillment_type <> 'delivery' or shipping_address is not null
  ),
  constraint orders_cancelled_needs_timestamp check (
    status <> 'cancelled' or cancelled_at is not null
  )
);

create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_status_created_idx on public.orders (status, created_at desc);
create index orders_payment_status_idx on public.orders (payment_status);
create index orders_coupon_idx on public.orders (coupon_id) where coupon_id is not null;
create index orders_payment_due_idx
  on public.orders (payment_due_at)
  where status in ('pending', 'confirmed')
    and payment_status in ('pending', 'proof_submitted');

create trigger orders_set_updated_at
before update on public.orders
for each row execute function private.set_updated_at();

comment on table public.orders is
  'Commande. Les montants XOF et le taux de change sont figés à l''achat ; total_xof et total_display sont générés.';
comment on column public.orders.exchange_rate is
  'Nombre d''unités XOF pour 1 unité de orders.currency au moment de l''achat (XOF => 1).';

-- ----------------------------------------------------------------------------
-- Lignes de commande (instantané produit)
-- ----------------------------------------------------------------------------
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  variant_id uuid not null,
  product_name text not null,
  product_slug text not null,
  variant_name text not null,
  sku text not null,
  image_path text,
  unit_price_xof bigint not null check (unit_price_xof >= 0),
  quantity integer not null check (quantity between 1 and 999),
  line_total_xof bigint generated always as (unit_price_xof * quantity) stored,
  created_at timestamptz not null default now(),
  constraint order_items_order_variant_key unique (order_id, variant_id),
  constraint order_items_variant_product_fk
    foreign key (variant_id, product_id)
    references public.product_variants (id, product_id)
    on delete restrict
);

create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
create index order_items_variant_idx on public.order_items (variant_id);

comment on table public.order_items is
  'Lignes de commande immuables : nom, SKU et prix sont des instantanés du moment de l''achat.';

-- ----------------------------------------------------------------------------
-- Paiements (manuels au lancement)
-- ----------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  amount_xof bigint not null check (amount_xof > 0),
  currency public.currency_code not null default 'XOF',
  exchange_rate numeric(18, 8) not null default 1 check (exchange_rate > 0),
  amount_display numeric(14, 2) generated always as (
    round(amount_xof::numeric / exchange_rate, 2)
  ) stored,
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  reference text check (reference is null or char_length(reference) <= 200),
  payer_name text check (payer_name is null or char_length(payer_name) <= 120),
  payer_phone text check (payer_phone is null or payer_phone ~ '^\+?[0-9 ().-]{6,24}$'),
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  rejection_reason text check (
    rejection_reason is null or char_length(rejection_reason) <= 500
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_verified_needs_timestamp check (
    status <> 'verified' or verified_at is not null
  ),
  constraint payments_rejected_needs_reason check (
    status <> 'rejected' or rejection_reason is not null
  )
);

-- Un seul paiement actif ou vérifié par commande.
create unique index payments_one_active_per_order_idx
  on public.payments (order_id)
  where status in ('pending', 'proof_submitted', 'verified');

create index payments_order_idx on public.payments (order_id);
create index payments_status_created_idx on public.payments (status, created_at desc);
create index payments_verified_by_idx on public.payments (verified_by)
  where verified_by is not null;

create trigger payments_set_updated_at
before update on public.payments
for each row execute function private.set_updated_at();

comment on table public.payments is
  'Paiements manuels. Un seul paiement actif/vérifié par commande ; le montant vérifié doit égaler le total de la commande.';

-- ----------------------------------------------------------------------------
-- Justificatifs de paiement (métadonnées du bucket privé)
-- ----------------------------------------------------------------------------
create table public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete cascade,
  storage_path text not null check (char_length(storage_path) between 1 and 512),
  file_name text not null check (char_length(file_name) between 1 and 255),
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
  ),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10 * 1024 * 1024),
  uploaded_by uuid references public.profiles (id) on delete set null,
  status public.payment_proof_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text check (
    rejection_reason is null or char_length(rejection_reason) <= 500
  ),
  created_at timestamptz not null default now(),
  constraint payment_proofs_storage_path_key unique (storage_path),
  constraint payment_proofs_rejected_needs_reason check (
    status <> 'rejected' or rejection_reason is not null
  )
);

create index payment_proofs_payment_idx on public.payment_proofs (payment_id, created_at desc);
create index payment_proofs_uploaded_by_idx on public.payment_proofs (uploaded_by)
  where uploaded_by is not null;

comment on table public.payment_proofs is
  'Métadonnées des justificatifs. Fichiers dans le bucket PRIVÉ « payment-proofs », accessibles au propriétaire et à l''admin uniquement.';

-- ----------------------------------------------------------------------------
-- Expéditions
-- ----------------------------------------------------------------------------
create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  carrier text check (carrier is null or char_length(carrier) <= 120),
  tracking_number text check (tracking_number is null or char_length(tracking_number) <= 120),
  status public.shipment_status not null default 'pending',
  recipient_snapshot jsonb,
  shipped_at timestamptz,
  estimated_delivery_at timestamptz,
  delivered_at timestamptz,
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shipments_order_idx on public.shipments (order_id, created_at desc);
create unique index shipments_tracking_key
  on public.shipments (carrier, tracking_number)
  where tracking_number is not null and carrier is not null;

create trigger shipments_set_updated_at
before update on public.shipments
for each row execute function private.set_updated_at();

comment on table public.shipments is
  'Suivi d''expédition. Lecture propriétaire et admin ; écriture admin.';

commit;
