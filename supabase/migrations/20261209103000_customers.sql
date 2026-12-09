-- ============================================================================
-- Chez LouLou — 04. Clients : adresses, paniers, lignes de panier
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Adresses
-- ----------------------------------------------------------------------------
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Domicile' check (char_length(label) between 1 and 60),
  recipient_name text not null check (char_length(recipient_name) between 1 and 120),
  phone text not null check (phone ~ '^\+?[0-9 ().-]{6,24}$'),
  line1 text not null check (char_length(line1) between 1 and 200),
  line2 text check (line2 is null or char_length(line2) <= 200),
  city text not null check (char_length(city) between 1 and 120),
  region text check (region is null or char_length(region) <= 120),
  postal_code text check (postal_code is null or char_length(postal_code) <= 20),
  country_code char(2) not null default 'CI' check (country_code ~ '^[A-Z]{2}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index addresses_user_idx on public.addresses (user_id, is_default desc, created_at desc);
create unique index addresses_one_default_per_user_idx
  on public.addresses (user_id)
  where is_default;

create trigger addresses_set_updated_at
before update on public.addresses
for each row execute function private.set_updated_at();

create or replace function private.ensure_single_default_address()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_default then
    update public.addresses
       set is_default = false
     where user_id = new.user_id
       and id <> new.id
       and is_default;
  end if;
  return new;
end;
$$;

revoke all on function private.ensure_single_default_address() from public;

create trigger addresses_single_default
before insert or update of is_default on public.addresses
for each row execute function private.ensure_single_default_address();

comment on table public.addresses is
  'Carnet d''adresses privé. Les commandes conservent un instantané JSON de l''adresse utilisée.';

-- ----------------------------------------------------------------------------
-- Paniers
-- ----------------------------------------------------------------------------
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status public.cart_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index carts_one_active_per_user_idx
  on public.carts (user_id)
  where status = 'active';
create index carts_user_idx on public.carts (user_id, created_at desc);

create trigger carts_set_updated_at
before update on public.carts
for each row execute function private.set_updated_at();

comment on table public.carts is
  'Un seul panier actif par utilisateur. Les paniers convertis sont conservés pour analytics, sans données de paiement.';

-- ----------------------------------------------------------------------------
-- Lignes de panier
-- ----------------------------------------------------------------------------
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  quantity integer not null default 1 check (quantity between 1 and 99),
  -- Instantané d'affichage ; recalculé serveur au checkout.
  unit_price_xof bigint not null default 0 check (unit_price_xof >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cart_items_cart_variant_key unique (cart_id, variant_id)
);

create index cart_items_cart_idx on public.cart_items (cart_id);
create index cart_items_variant_idx on public.cart_items (variant_id);

create trigger cart_items_set_updated_at
before update on public.cart_items
for each row execute function private.set_updated_at();

create or replace function private.set_cart_item_price()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_price bigint;
  v_product_status public.product_status;
  v_variant_active boolean;
begin
  select coalesce(v.price_xof, p.base_price_xof), p.status, v.is_active
    into v_price, v_product_status, v_variant_active
    from public.product_variants v
    join public.products p on p.id = v.product_id
   where v.id = new.variant_id;

  if v_price is null then
    raise exception 'Variante inconnue.' using errcode = '23503';
  end if;

  if v_product_status <> 'active' or not v_variant_active then
    raise exception 'Ce produit n''est plus disponible.' using errcode = '23514';
  end if;

  new.unit_price_xof := v_price;
  return new;
end;
$$;

revoke all on function private.set_cart_item_price() from public;

create trigger cart_items_set_price
before insert or update of variant_id on public.cart_items
for each row execute function private.set_cart_item_price();

comment on table public.cart_items is
  'Lignes de panier. Le prix unitaire affiché est un instantané ; le checkout recalcule toujours le total côté base.';

commit;
