const fs = require("node:fs");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");

const REPO = path.resolve(__dirname, "../..");
const MIGRATIONS_DIR = path.join(REPO, "supabase", "migrations");

const bootstrap = `
  create schema if not exists auth;
  create schema if not exists storage;
  create schema if not exists extensions;

  create table if not exists auth.users (
    id uuid primary key,
    email text,
    raw_user_meta_data jsonb not null default '{}'::jsonb
  );

  create or replace function auth.uid()
  returns uuid
  language sql
  stable
  as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
  $$;

  create table if not exists storage.buckets (
    id text primary key,
    name text not null,
    public boolean not null default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );

  create table if not exists storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text not null,
    name text not null,
    owner uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    metadata jsonb
  );
  alter table storage.objects enable row level security;

  create or replace function storage.foldername(name text)
  returns text[]
  language sql
  immutable
  as $$
    select string_to_array(name, '/');
  $$;

  do $$
  begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then
      create role anon nologin;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then
      create role authenticated nologin;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then
      create role service_role nologin bypassrls;
    end if;
  end;
  $$;
`;

async function main() {
  const db = new PGlite();
  await db.waitReady;

  const who = await db.query("select current_user, current_database(), version()");
  console.log("connected:", who.rows[0]);

  await db.exec(bootstrap);
  console.log("bootstrap: ok");

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    process.stdout.write(`migration ${file} ... `);
    try {
      await db.exec(sql);
      console.log("OK");
    } catch (error) {
      console.log("FAILED");
      console.error(error);
      process.exitCode = 1;
      return;
    }
  }

  const seed = fs.readFileSync(path.join(REPO, "supabase", "seed.sql"), "utf8");
  process.stdout.write("seed ... ");
  try {
    await db.exec(seed);
    console.log("OK");
  } catch (error) {
    console.log("FAILED");
    console.error(error);
    process.exitCode = 1;
    return;
  }

  const summary = await db.query(`
    select
      (select count(*) from public.profiles) as profiles,
      (select count(*) from public.categories) as categories,
      (select count(*) from public.products) as products,
      (select count(*) from public.product_variants) as variants,
      (select count(*) from public.inventory) as inventory,
      (select count(*) from public.stock_movements) as stock_movements,
      (select count(*) from public.delivery_zones) as zones,
      (select count(*) from public.shipping_rules) as shipping_rules,
      (select count(*) from public.exchange_rates) as exchange_rates,
      (select count(*) from public.coupons) as coupons
  `);
  console.log("seed summary:", summary.rows[0]);

  const tables = await db.query(`
    select c.relname, c.relrowsecurity
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
     order by c.relname
  `);
  const withoutRls = tables.rows.filter((r) => !r.relrowsecurity);
  console.log(`tables: ${tables.rows.length}, without RLS: ${withoutRls.length}`);
  if (withoutRls.length) console.log(withoutRls);

  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
