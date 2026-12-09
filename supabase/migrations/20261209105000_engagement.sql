-- ============================================================================
-- Chez LouLou — 06. Engagement : avis, notifications, IA, audit, devises
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Avis produits
-- ----------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  order_item_id uuid references public.order_items (id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  title text check (title is null or char_length(title) <= 120),
  body text check (body is null or char_length(body) <= 4000),
  status public.review_status not null default 'pending',
  is_verified_purchase boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_user_product unique (user_id, product_id)
);

create index reviews_product_approved_idx
  on public.reviews (product_id, created_at desc)
  where status = 'approved';
create index reviews_user_idx on public.reviews (user_id, created_at desc);
create index reviews_status_idx on public.reviews (status, created_at desc);

create trigger reviews_set_updated_at
before update on public.reviews
for each row execute function private.set_updated_at();

-- Force le statut « pending » pour un client et calcule l'achat vérifié.
create or replace function private.prepare_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin boolean := private.is_admin() or (select auth.uid()) is null;
begin
  if not v_admin then
    new.user_id := coalesce((select auth.uid()), new.user_id);
    new.status := 'pending';

    if new.order_item_id is not null and not exists (
      select 1
        from public.order_items oi
        join public.orders o on o.id = oi.order_id
       where oi.id = new.order_item_id
         and o.user_id = new.user_id
         and oi.product_id = new.product_id
    ) then
      raise exception 'Ligne de commande invalide pour cet avis.' using errcode = '42501';
    end if;

    new.is_verified_purchase := exists (
      select 1
        from public.order_items oi
        join public.orders o on o.id = oi.order_id
       where o.user_id = new.user_id
         and oi.product_id = new.product_id
         and o.status = 'delivered'
    );
  end if;

  if tg_op = 'UPDATE' and not v_admin then
    new.user_id := old.user_id;
    new.product_id := old.product_id;
    new.order_item_id := old.order_item_id;
  end if;

  return new;
end;
$$;

revoke all on function private.prepare_review() from public;

create trigger reviews_prepare
before insert or update on public.reviews
for each row execute function private.prepare_review();

-- Maintient le cache rating_average / review_count du produit.
create or replace function private.refresh_product_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product_id uuid;
begin
  v_product_id := case when tg_op = 'DELETE' then old.product_id else new.product_id end;

  update public.products p
     set rating_average = coalesce((
           select round(avg(r.rating)::numeric, 2)
             from public.reviews r
            where r.product_id = v_product_id
              and r.status = 'approved'
         ), 0),
         review_count = (
           select count(*)
             from public.reviews r
            where r.product_id = v_product_id
              and r.status = 'approved'
         )
   where p.id = v_product_id;

  return null;
end;
$$;

revoke all on function private.refresh_product_rating() from public;

create trigger reviews_refresh_rating
after insert or update of rating, status or delete on public.reviews
for each row execute function private.refresh_product_rating();

comment on table public.reviews is
  'Avis clients. Lecture publique via la vue public.reviews_public (sans user_id). Écriture propriétaire, modération admin.';

-- ----------------------------------------------------------------------------
-- Notifications
-- ----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type public.notification_type not null default 'system',
  title text not null check (char_length(title) between 1 and 160),
  body text check (body is null or char_length(body) <= 2000),
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_created_idx
  on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;

comment on table public.notifications is
  'Notifications utilisateur. Création admin/service, lecture et marquage lu par le propriétaire.';

-- ----------------------------------------------------------------------------
-- Conversations IA
-- ----------------------------------------------------------------------------
create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text check (title is null or char_length(title) <= 160),
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index ai_conversations_user_idx
  on public.ai_conversations (user_id, updated_at desc);

create trigger ai_conversations_set_updated_at
before update on public.ai_conversations
for each row execute function private.set_updated_at();

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role public.ai_role not null,
  content text not null check (char_length(content) between 1 and 20000),
  token_count integer check (token_count is null or token_count >= 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index ai_messages_conversation_idx
  on public.ai_messages (conversation_id, created_at);

comment on table public.ai_conversations is
  'Conversations IA privées. Aucun accès public ; lecture admin pour support.';
comment on table public.ai_messages is
  'Messages IA privés. Le client ne peut insérer que des messages de rôle « user ».';

-- ----------------------------------------------------------------------------
-- Journal d'audit
-- ----------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  actor_role text,
  action text not null check (action in ('insert', 'update', 'delete')),
  table_schema text not null default 'public',
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  ip inet,
  user_agent text
);

create index audit_logs_occurred_idx on public.audit_logs (occurred_at desc);
create index audit_logs_table_idx on public.audit_logs (table_name, occurred_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, occurred_at desc)
  where actor_id is not null;
create index audit_logs_record_idx
  on public.audit_logs (table_name, record_id, occurred_at desc)
  where record_id is not null;

comment on table public.audit_logs is
  'Journal d''audit append-only. Écrit par trigger SECURITY DEFINER ; lecture admin uniquement.';

create or replace function private.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_record_id text;
  v_actor_role text;
  v_ip inet;
  v_user_agent text;
begin
  if tg_op <> 'INSERT' then
    v_old := to_jsonb(old);
  end if;

  if tg_op <> 'DELETE' then
    v_new := to_jsonb(new);
  end if;

  v_record_id := coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'key', v_old ->> 'key');
  v_actor_role := nullif(current_setting('request.jwt.claim.role', true), '');
  if v_actor_role is null then
    v_actor_role := current_user;
  end if;

  begin
    v_ip := nullif(
      split_part(
        coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''),
        ',',
        1
      ),
      ''
    )::inet;
  exception when others then
    v_ip := null;
  end;

  begin
    v_user_agent := left(current_setting('request.headers', true)::json ->> 'user-agent', 500);
  exception when others then
    v_user_agent := null;
  end;

  insert into public.audit_logs (
    actor_id, actor_role, action, table_schema, table_name, record_id,
    old_data, new_data, ip, user_agent
  )
  values (
    (select auth.uid()),
    v_actor_role,
    lower(tg_op),
    tg_table_schema,
    tg_table_name,
    v_record_id,
    v_old,
    v_new,
    v_ip,
    v_user_agent
  );

  return null;
end;
$$;

revoke all on function private.audit_row_change() from public;

comment on function private.audit_row_change() is
  'Trigger générique d''audit. Ne journalise jamais le contenu du fichier de preuve, seulement les métadonnées.';

-- ----------------------------------------------------------------------------
-- Taux de change (XOF = devise de référence)
-- ----------------------------------------------------------------------------
create table public.exchange_rates (
  id uuid primary key default gen_random_uuid(),
  base_currency public.currency_code not null default 'XOF',
  quote_currency public.currency_code not null,
  -- 1 unité de quote_currency = rate unités de base_currency (XOF).
  rate numeric(18, 8) not null check (rate > 0),
  source text not null default 'manual' check (char_length(source) between 1 and 80),
  effective_at timestamptz not null default now(),
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exchange_rates_distinct_currencies check (base_currency <> quote_currency)
);

create unique index exchange_rates_pair_effective_key
  on public.exchange_rates (base_currency, quote_currency, effective_at);
create unique index exchange_rates_one_active_per_pair_idx
  on public.exchange_rates (base_currency, quote_currency)
  where is_active;

create index exchange_rates_active_idx
  on public.exchange_rates (base_currency, quote_currency)
  where is_active;

create trigger exchange_rates_set_updated_at
before update on public.exchange_rates
for each row execute function private.set_updated_at();

-- Une seule ligne active par paire : l'ancienne est désactivée automatiquement.
create or replace function private.deactivate_previous_exchange_rate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_active then
    update public.exchange_rates
       set is_active = false
     where base_currency = new.base_currency
       and quote_currency = new.quote_currency
       and id <> new.id
       and is_active;
  end if;
  return new;
end;
$$;

revoke all on function private.deactivate_previous_exchange_rate() from public;

create trigger exchange_rates_deactivate_previous
before insert or update of is_active on public.exchange_rates
for each row execute function private.deactivate_previous_exchange_rate();

create or replace function private.set_exchange_rate_author()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    new.created_by := (select auth.uid());
  end if;
  return new;
end;
$$;

revoke all on function private.set_exchange_rate_author() from public;

create trigger exchange_rates_set_author
before insert on public.exchange_rates
for each row execute function private.set_exchange_rate_author();

create view public.current_exchange_rates
with (security_invoker = true) as
select
  base_currency,
  quote_currency,
  rate,
  source,
  effective_at
from public.exchange_rates
where is_active;

comment on table public.exchange_rates is
  'Taux historiques. Les commandes conservent leur taux ; les taux actifs servent au catalogue.';
comment on view public.current_exchange_rates is
  'Taux actifs uniquement, sans created_by. Vue security_invoker : la RLS de exchange_rates s''applique.';

-- ----------------------------------------------------------------------------
-- Branchement des triggers d'audit
-- ----------------------------------------------------------------------------
create trigger audit_profiles
after insert or update or delete on public.profiles
for each row execute function private.audit_row_change();

create trigger audit_admin_settings
after insert or update or delete on public.admin_settings
for each row execute function private.audit_row_change();

create trigger audit_categories
after insert or update or delete on public.categories
for each row execute function private.audit_row_change();

create trigger audit_products
after insert or update or delete on public.products
for each row execute function private.audit_row_change();

create trigger audit_product_variants
after insert or update or delete on public.product_variants
for each row execute function private.audit_row_change();

create trigger audit_coupons
after insert or update or delete on public.coupons
for each row execute function private.audit_row_change();

create trigger audit_orders
after insert or update or delete on public.orders
for each row execute function private.audit_row_change();

create trigger audit_payments
after insert or update or delete on public.payments
for each row execute function private.audit_row_change();

create trigger audit_payment_proofs
after insert or update or delete on public.payment_proofs
for each row execute function private.audit_row_change();

create trigger audit_reviews
after insert or update or delete on public.reviews
for each row execute function private.audit_row_change();

create trigger audit_exchange_rates
after insert or update or delete on public.exchange_rates
for each row execute function private.audit_row_change();

commit;
