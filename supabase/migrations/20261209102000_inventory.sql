-- ============================================================================
-- Chez LouLou — 03. Stocks : inventaire, mouvements, disponibilité publique
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Inventaire (1:1 avec une variante)
-- ----------------------------------------------------------------------------
create table public.inventory (
  variant_id uuid primary key references public.product_variants (id) on delete cascade,
  quantity_on_hand integer not null default 0 check (quantity_on_hand >= 0),
  quantity_reserved integer not null default 0 check (quantity_reserved >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now(),
  constraint inventory_reserved_lte_on_hand check (quantity_reserved <= quantity_on_hand)
);

comment on table public.inventory is
  'Stock par variante. quantity_reserved est réservé par les commandes en attente de paiement.';

create trigger inventory_set_updated_at
before update on public.inventory
for each row execute function private.set_updated_at();

-- ----------------------------------------------------------------------------
-- Journal des mouvements de stock (append-only)
-- ----------------------------------------------------------------------------
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  movement_type public.stock_movement_type not null,
  on_hand_delta integer not null default 0,
  reserved_delta integer not null default 0,
  -- Calculés par le trigger, jamais fournis par le client.
  on_hand_after integer not null,
  reserved_after integer not null,
  reason text check (reason is null or char_length(reason) <= 500),
  reference_type text check (
    reference_type is null
    or reference_type in ('order', 'payment', 'manual', 'return', 'import', 'other')
  ),
  reference_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint stock_movements_delta_not_zero check (on_hand_delta <> 0 or reserved_delta <> 0),
  constraint stock_movements_after_non_negative check (
    on_hand_after >= 0 and reserved_after >= 0 and reserved_after <= on_hand_after
  )
);

create index stock_movements_variant_created_idx
  on public.stock_movements (variant_id, created_at desc);
create index stock_movements_reference_idx
  on public.stock_movements (reference_type, reference_id)
  where reference_id is not null;
create index stock_movements_created_idx on public.stock_movements (created_at desc);

comment on table public.stock_movements is
  'Grand livre append-only du stock. Les deltas sont appliqués par trigger, jamais par le client.';

-- Applique atomiquement le mouvement et calcule les soldes après opération.
create or replace function private.apply_stock_movement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_on_hand integer;
  v_reserved integer;
begin
  -- Verrouille la ligne d'inventaire pour éviter les surventes concurrentes.
  select i.quantity_on_hand, i.quantity_reserved
    into v_on_hand, v_reserved
    from public.inventory i
   where i.variant_id = new.variant_id
     for update;

  if not found then
    insert into public.inventory (variant_id)
    values (new.variant_id)
    on conflict (variant_id) do nothing;

    select i.quantity_on_hand, i.quantity_reserved
      into v_on_hand, v_reserved
      from public.inventory i
     where i.variant_id = new.variant_id
       for update;
  end if;

  v_on_hand := v_on_hand + new.on_hand_delta;
  v_reserved := v_reserved + new.reserved_delta;

  if v_on_hand < 0 then
    raise exception 'Stock physique insuffisant pour la variante %.', new.variant_id
      using errcode = '23514';
  end if;

  if v_reserved < 0 then
    raise exception 'Réservation insuffisante pour la variante %.', new.variant_id
      using errcode = '23514';
  end if;

  if v_reserved > v_on_hand then
    raise exception 'Le stock réservé (%) dépasse le stock physique (%) pour la variante %.',
      v_reserved, v_on_hand, new.variant_id
      using errcode = '23514';
  end if;

  update public.inventory
     set quantity_on_hand = v_on_hand,
         quantity_reserved = v_reserved,
         updated_at = now()
   where variant_id = new.variant_id;

  new.on_hand_after := v_on_hand;
  new.reserved_after := v_reserved;

  return new;
end;
$$;

revoke all on function private.apply_stock_movement() from public;

create trigger stock_movements_apply
before insert on public.stock_movements
for each row execute function private.apply_stock_movement();

-- ----------------------------------------------------------------------------
-- Vue publique de disponibilité (aucune quantité exacte exposée)
-- ----------------------------------------------------------------------------
create view public.product_availability
with (security_barrier = true) as
select
  p.id as product_id,
  v.id as variant_id,
  coalesce(i.quantity_on_hand - i.quantity_reserved, 0) > 0 as is_available,
  case
    when coalesce(i.quantity_on_hand - i.quantity_reserved, 0) <= 0 then 'out_of_stock'
    when i.quantity_on_hand <= i.low_stock_threshold then 'low_stock'
    else 'in_stock'
  end as stock_level
from public.products p
join public.product_variants v on v.product_id = p.id
left join public.inventory i on i.variant_id = v.id
where p.status = 'active'
  and v.is_active;

comment on view public.product_availability is
  'Disponibilité agrégée par variante. Vue SECURITY DEFINER volontairement limitée à des colonnes non sensibles.';

commit;
