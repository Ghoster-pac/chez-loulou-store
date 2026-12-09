-- ============================================================================
-- Chez LouLou — 02. Catalogue : catégories, produits, variantes, images
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Catégories
-- ----------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  description text,
  image_path text check (image_path is null or char_length(image_path) <= 512),
  icon text check (icon is null or char_length(icon) <= 80),
  accent_color text check (accent_color is null or accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  position integer not null default 0,
  is_active boolean not null default true,
  meta_title text check (meta_title is null or char_length(meta_title) <= 70),
  meta_description text check (meta_description is null or char_length(meta_description) <= 170),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_not_own_parent check (parent_id is null or parent_id <> id)
);

create index categories_parent_idx on public.categories (parent_id);
create index categories_active_position_idx
  on public.categories (position, name)
  where is_active;

create trigger categories_set_updated_at
before update on public.categories
for each row execute function private.set_updated_at();

comment on table public.categories is
  'Univers du catalogue. Lecture publique limitée aux catégories actives.';

-- ----------------------------------------------------------------------------
-- Produits
-- ----------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sku text not null unique check (sku ~ '^[A-Za-z0-9._-]{3,64}$'),
  name text not null check (char_length(name) between 1 and 180),
  description text,
  details text,
  -- Prix de référence en XOF : entier, sans décimale.
  base_price_xof bigint not null check (base_price_xof >= 0),
  compare_at_price_xof bigint check (compare_at_price_xof is null or compare_at_price_xof >= 0),
  status public.product_status not null default 'draft',
  is_featured boolean not null default false,
  badge public.product_badge,
  rating_average numeric(3, 2) not null default 0 check (rating_average between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  meta_title text check (meta_title is null or char_length(meta_title) <= 70),
  meta_description text check (meta_description is null or char_length(meta_description) <= 170),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_vector tsvector generated always as (
    setweight(to_tsvector('french'::regconfig, coalesce(name, '')), 'A')
    || setweight(to_tsvector('french'::regconfig, coalesce(description, '')), 'B')
  ) stored
);

create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create index products_featured_idx
  on public.products (is_featured, created_at desc)
  where status = 'active';
create index products_created_at_idx on public.products (created_at desc);

-- Index trigramme créé dynamiquement : le schéma de l'extension pg_trgm varie
-- (public en local, extensions sur Supabase). Absence de l'extension => index
-- simplement omis, sans bloquer la migration.
do $$
declare
  v_schema text;
begin
  select n.nspname
    into v_schema
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
   where e.extname = 'pg_trgm';

  if v_schema is not null then
    execute format(
      'create index if not exists products_name_trgm_idx
         on public.products using gin (name %I.gin_trgm_ops)',
      v_schema
    );
  else
    raise notice 'pg_trgm absent : index products_name_trgm_idx non créé.';
  end if;
end;
$$;

create index products_search_idx
  on public.products using gin (search_vector);

create trigger products_set_updated_at
before update on public.products
for each row execute function private.set_updated_at();

create or replace function private.set_product_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'active' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

revoke all on function private.set_product_published_at() from public;

create trigger products_set_published_at
before insert or update of status on public.products
for each row execute function private.set_product_published_at();

comment on table public.products is
  'Catalogue public. base_price_xof est le prix de référence en XOF ; le prix affiché peut être converti en EUR.';
comment on column public.products.base_price_xof is
  'Prix de référence en XOF (entier). Aucun prix calculé côté client ne fait foi.';

-- ----------------------------------------------------------------------------
-- Variantes
-- ----------------------------------------------------------------------------
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique check (sku ~ '^[A-Za-z0-9._-]{3,64}$'),
  name text not null default 'Standard' check (char_length(name) between 1 and 120),
  color_name text check (color_name is null or char_length(color_name) <= 60),
  color_hex text check (color_hex is null or color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  size text check (size is null or char_length(size) <= 40),
  -- NULL = utiliser products.base_price_xof.
  price_xof bigint check (price_xof is null or price_xof >= 0),
  weight_grams integer check (weight_grams is null or weight_grams >= 0),
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_variants_id_product_key unique (id, product_id)
);

create unique index product_variants_identity_key
  on public.product_variants (product_id, lower(name), coalesce(lower(color_name), ''), coalesce(lower(size), ''));

create index product_variants_product_idx on public.product_variants (product_id);
create index product_variants_active_idx
  on public.product_variants (product_id)
  where is_active;

create trigger product_variants_set_updated_at
before update on public.product_variants
for each row execute function private.set_updated_at();

comment on table public.product_variants is
  'Déclinaisons vendables (couleur, taille…). Toute ligne de commande référence une variante.';

-- ----------------------------------------------------------------------------
-- Images produits
-- ----------------------------------------------------------------------------
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid,
  storage_path text not null check (char_length(storage_path) between 1 and 512),
  alt_text text check (alt_text is null or char_length(alt_text) <= 200),
  position integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint product_images_storage_path_key unique (storage_path),
  constraint product_images_variant_product_fk
    foreign key (variant_id, product_id)
    references public.product_variants (id, product_id)
    on delete cascade
);

create unique index product_images_one_primary_idx
  on public.product_images (product_id)
  where is_primary;

create index product_images_product_idx on public.product_images (product_id, position);
create index product_images_variant_idx on public.product_images (variant_id)
  where variant_id is not null;

comment on table public.product_images is
  'Métadonnées des images du bucket public « product-images ». Le fichier lui-même vit dans Storage.';

commit;
