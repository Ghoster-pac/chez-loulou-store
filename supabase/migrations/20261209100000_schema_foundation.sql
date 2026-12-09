-- ============================================================================
-- Chez LouLou — 01. Fondations : schémas, énumérations, profils, helpers
-- ============================================================================
-- Conventions :
--   * Les montants XOF sont des bigint (la devise XOF n'a pas de décimales).
--   * Les montants affichés (EUR/USD) sont des numeric(14,2) et conservent
--     le taux de change appliqué au moment de l'achat.
--   * Tout objet interne vit dans le schéma « private », jamais exposé par
--     la Data API. Seul le schéma « public » est exposé.
-- ============================================================================

begin;

-- Schéma interne : helpers, séquences et fonctions non exposées.
create schema if not exists private;
revoke all on schema private from public;

-- Les rôles applicatifs doivent pouvoir appeler les helpers utilisés dans les
-- politiques RLS (private.is_admin, private.owns_*). Sans USAGE sur le schéma,
-- l'appel échoue même si EXECUTE est accordé sur la fonction. Le schéma reste
-- absent de la Data API (seul « public » est exposé par PostgREST).
grant usage on schema private to authenticated, service_role;
comment on schema private is
  'Objets internes Chez LouLou : helpers RLS, séquences et fonctions. Non exposé à la Data API.';

-- ----------------------------------------------------------------------------
-- Énumérations métier
-- ----------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'admin');

create type public.product_status as enum ('draft', 'active', 'archived');

create type public.product_badge as enum (
  'nouveau',
  'coup_de_coeur',
  'en_stock',
  'dernieres_pieces',
  'edition_abidjan'
);

create type public.stock_movement_type as enum (
  'purchase',
  'sale',
  'return',
  'adjustment',
  'damage',
  'loss',
  'correction',
  'transfer_in',
  'transfer_out',
  'reservation',
  'reservation_release',
  'reservation_expired'
);

create type public.cart_status as enum ('active', 'converted', 'abandoned');

create type public.order_status as enum (
  'pending',
  'confirmed',
  'processing',
  'ready_for_pickup',
  'shipped',
  'delivered',
  'cancelled',
  'refunded'
);

create type public.payment_status as enum (
  'pending',
  'proof_submitted',
  'verified',
  'rejected',
  'refunded',
  'cancelled'
);

create type public.payment_method as enum (
  'orange_money',
  'mtn_momo',
  'moov_money',
  'wave',
  'bank_transfer',
  'cash_on_delivery',
  'cash_in_store',
  'other'
);

create type public.payment_proof_status as enum ('pending', 'approved', 'rejected');

create type public.fulfillment_type as enum ('delivery', 'pickup');

create type public.shipment_status as enum (
  'pending',
  'preparing',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'failed',
  'returned'
);

create type public.coupon_type as enum ('percentage', 'fixed_amount');

create type public.review_status as enum ('pending', 'approved', 'rejected');

create type public.notification_type as enum (
  'order_update',
  'payment',
  'promotion',
  'review',
  'system'
);

create type public.ai_role as enum ('system', 'user', 'assistant', 'tool');

create type public.currency_code as enum ('XOF', 'EUR', 'USD');

-- ----------------------------------------------------------------------------
-- Helpers génériques
-- ----------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public;

-- ----------------------------------------------------------------------------
-- Profils (1:1 avec auth.users)
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text check (full_name is null or char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^\+?[0-9 ().-]{6,24}$'),
  avatar_path text check (avatar_path is null or char_length(avatar_path) <= 512),
  -- Le rôle n'est JAMAIS lu dans user_metadata (modifiable par le client).
  role public.user_role not null default 'customer',
  is_active boolean not null default true,
  marketing_opt_in boolean not null default false,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_email_lower_key
  on public.profiles (lower(email))
  where email is not null;

create index profiles_role_idx on public.profiles (role) where role = 'admin';
create index profiles_active_idx on public.profiles (is_active);

comment on table public.profiles is
  'Profil applicatif 1:1 avec auth.users. Le rôle est la seule source d''autorisation administrateur.';
comment on column public.profiles.role is
  'Rôle applicatif. Modifiable uniquement par une opération serveur/SQL (jamais par le client).';

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

-- Création automatique du profil à l'inscription.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- Synchronisation de l'email lorsqu'il change dans auth.users.
create or replace function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
       set email = new.email
     where id = new.id;
  end if;

  return new;
end;
$$;

revoke all on function private.handle_user_email_change() from public;

create trigger on_auth_user_email_updated
after update of email on auth.users
for each row execute function private.handle_user_email_change();

-- Un client authentifié ne peut jamais changer son rôle lui-même.
create or replace function private.guard_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and (select auth.uid()) is not null then
    raise exception 'La modification des rôles est réservée aux opérations serveur.'
      using errcode = '42501';
  end if;

  if new.created_at is distinct from old.created_at then
    raise exception 'created_at est immuable.' using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function private.guard_profile_role() from public;

create trigger profiles_guard_role
before update on public.profiles
for each row execute function private.guard_profile_role();

-- Source d'autorisation unique pour toutes les politiques RLS.
-- SECURITY DEFINER : lit profiles sans être bloqué par sa propre RLS.
-- search_path vide : aucune résolution de nom non qualifiée.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles p
     where p.id = (select auth.uid())
       and p.role = 'admin'
       and p.is_active
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated, service_role;

comment on function private.is_admin() is
  'True si le JWT courant appartient à un profil admin actif. Ne lit jamais user_metadata.';

-- ----------------------------------------------------------------------------
-- Réglages administrateur (clé/valeur)
-- ----------------------------------------------------------------------------
create table public.admin_settings (
  key text primary key check (key ~ '^[a-z0-9]+(\.[a-z0-9_-]+)+$'),
  value jsonb not null,
  is_public boolean not null default false,
  description text,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.admin_settings is
  'Réglages boutique. is_public=true = lisible par anon/authenticated. Ne jamais y stocker de secret.';

create trigger admin_settings_set_updated_at
before update on public.admin_settings
for each row execute function private.set_updated_at();

create or replace function private.set_admin_settings_updated_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    new.updated_by := (select auth.uid());
  end if;
  return new;
end;
$$;

revoke all on function private.set_admin_settings_updated_by() from public;

create trigger admin_settings_set_updated_by
before insert or update on public.admin_settings
for each row execute function private.set_admin_settings_updated_by();

commit;
