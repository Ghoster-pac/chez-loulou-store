-- Catalogue and inventory administration extensions. Payment and checkout routines are unchanged.
begin;

alter table public.products
  add column if not exists attributes jsonb not null default '{}'::jsonb;
alter table public.products
  add constraint products_attributes_object check (jsonb_typeof(attributes) = 'object');

create or replace function public.admin_save_catalog_product(
  p_product jsonb,
  p_variants jsonb,
  p_images jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product_id uuid;
  v_variant jsonb;
  v_image jsonb;
  v_variant_id uuid;
  v_existing boolean;
  v_stock integer;
  v_position integer := 0;
begin
  if not private.is_admin() then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_product) <> 'object'
     or jsonb_typeof(p_variants) <> 'array'
     or jsonb_typeof(p_images) <> 'array'
     or jsonb_array_length(p_variants) < 1
     or jsonb_array_length(p_variants) > 100
     or jsonb_array_length(p_images) > 20 then
    raise exception 'Données catalogue invalides.' using errcode = '22023';
  end if;

  if nullif(btrim(p_product->>'name'), '') is null
     or nullif(btrim(p_product->>'slug'), '') is null
     or nullif(btrim(p_product->>'sku'), '') is null
     or coalesce((p_product->>'base_price_xof')::bigint, -1) < 0
     or coalesce(p_product->>'status', 'draft') not in ('draft', 'active', 'archived') then
    raise exception 'Informations produit invalides.' using errcode = '22023';
  end if;

  v_product_id := nullif(p_product->>'id', '')::uuid;
  if v_product_id is null then
    insert into public.products (
      category_id, slug, sku, name, description, details, attributes,
      base_price_xof, compare_at_price_xof, status, is_featured
    ) values (
      (p_product->>'category_id')::uuid, lower(btrim(p_product->>'slug')),
      btrim(p_product->>'sku'), btrim(p_product->>'name'),
      nullif(btrim(p_product->>'description'), ''),
      nullif(btrim(p_product->>'details'), ''),
      coalesce(p_product->'attributes', '{}'::jsonb),
      (p_product->>'base_price_xof')::bigint,
      nullif(p_product->>'compare_at_price_xof', '')::bigint,
      coalesce(p_product->>'status', 'draft')::public.product_status,
      coalesce((p_product->>'is_featured')::boolean, false)
    ) returning id into v_product_id;
  else
    update public.products set
      category_id = (p_product->>'category_id')::uuid,
      slug = lower(btrim(p_product->>'slug')),
      sku = btrim(p_product->>'sku'),
      name = btrim(p_product->>'name'),
      description = nullif(btrim(p_product->>'description'), ''),
      details = nullif(btrim(p_product->>'details'), ''),
      attributes = coalesce(p_product->'attributes', '{}'::jsonb),
      base_price_xof = (p_product->>'base_price_xof')::bigint,
      compare_at_price_xof = nullif(p_product->>'compare_at_price_xof', '')::bigint,
      status = coalesce(p_product->>'status', 'draft')::public.product_status,
      is_featured = coalesce((p_product->>'is_featured')::boolean, false)
    where id = v_product_id;
    if not found then
      raise exception 'Produit introuvable.' using errcode = 'P0002';
    end if;
  end if;

  for v_variant in select value from jsonb_array_elements(p_variants)
  loop
    v_variant_id := nullif(v_variant->>'id', '')::uuid;
    v_stock := coalesce(nullif(v_variant->>'initial_stock', '')::integer, 0);
    if v_stock < 0 or v_stock > 2147483647 then
      raise exception 'La quantité de stock doit être positive.' using errcode = '22023';
    end if;
    v_existing := v_variant_id is not null;

    if v_existing then
      update public.product_variants set
        sku = btrim(v_variant->>'sku'), name = btrim(v_variant->>'name'),
        color_name = nullif(btrim(v_variant->>'color_name'), ''),
        color_hex = nullif(v_variant->>'color_hex', ''),
        size = nullif(btrim(v_variant->>'size'), ''),
        price_xof = nullif(v_variant->>'price_xof', '')::bigint,
        position = v_position, is_active = coalesce((v_variant->>'is_active')::boolean, true)
      where id = v_variant_id and product_id = v_product_id;
      if not found then
        raise exception 'Variante inconnue pour ce produit.' using errcode = '22023';
      end if;
    else
      insert into public.product_variants (
        product_id, sku, name, color_name, color_hex, size, price_xof, position, is_active
      ) values (
        v_product_id, btrim(v_variant->>'sku'), btrim(v_variant->>'name'),
        nullif(btrim(v_variant->>'color_name'), ''), nullif(v_variant->>'color_hex', ''),
        nullif(btrim(v_variant->>'size'), ''), nullif(v_variant->>'price_xof', '')::bigint,
        v_position, coalesce((v_variant->>'is_active')::boolean, true)
      ) returning id into v_variant_id;
      insert into public.inventory (variant_id) values (v_variant_id);
      if v_stock > 0 then
        insert into public.stock_movements (
          variant_id, movement_type, on_hand_delta, reason, reference_type, created_by
        ) values (
          v_variant_id, 'purchase', v_stock, 'Stock initial à la création du produit',
          'import', (select auth.uid())
        );
      end if;
    end if;
    v_position := v_position + 1;
  end loop;

  -- Metadata is replaced atomically. Uploaded files remain in the public bucket;
  -- callers should remove obsolete objects after a successful save if required.
  delete from public.product_images where product_id = v_product_id;
  v_position := 0;
  for v_image in select value from jsonb_array_elements(p_images)
  loop
    insert into public.product_images (
      product_id, storage_path, alt_text, position, is_primary
    ) values (
      v_product_id, btrim(v_image->>'storage_path'),
      nullif(btrim(v_image->>'alt_text'), ''), v_position,
      coalesce((v_image->>'is_primary')::boolean, v_position = 0)
    );
    v_position := v_position + 1;
  end loop;

  return v_product_id;
end;
$$;

revoke all on function public.admin_save_catalog_product(jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.admin_save_catalog_product(jsonb, jsonb, jsonb) to authenticated, service_role;

create or replace function public.admin_set_stock_threshold(p_variant_id uuid, p_threshold integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;
  if p_threshold is null or p_threshold < 0 then
    raise exception 'Le seuil doit être un entier positif ou nul.' using errcode = '22023';
  end if;
  update public.inventory set low_stock_threshold = p_threshold
   where variant_id = p_variant_id;
  if not found then
    raise exception 'Variante introuvable.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_set_stock_threshold(uuid, integer) from public, anon;
grant execute on function public.admin_set_stock_threshold(uuid, integer) to authenticated, service_role;

commit;
