-- ============================================================================
-- Chez LouLou — 09. Storage : buckets et politiques d'accès aux fichiers
-- ============================================================================
-- * product-images / site-assets / avatars : lecture publique, écriture admin.
-- * avatars : chaque utilisateur écrit uniquement dans son dossier.
-- * payment-proofs : bucket PRIVÉ, chemins <user_id>/<payment_id>/<fichier>.
--   Un client ne peut ni lister, ni lire, ni modifier le fichier d'un autre.
-- ============================================================================

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'product-images',
    'product-images',
    true,
    5 * 1024 * 1024,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'site-assets',
    'site-assets',
    true,
    5 * 1024 * 1024,
    array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
  ),
  (
    'avatars',
    'avatars',
    true,
    2 * 1024 * 1024,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'payment-proofs',
    'payment-proofs',
    false,
    10 * 1024 * 1024,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- product-images : lecture publique, écriture admin
-- ----------------------------------------------------------------------------
drop policy if exists cl_product_images_public_read on storage.objects;
create policy cl_product_images_public_read
on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists cl_product_images_admin_insert on storage.objects;
create policy cl_product_images_admin_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and (select private.is_admin()));

drop policy if exists cl_product_images_admin_update on storage.objects;
create policy cl_product_images_admin_update
on storage.objects for update to authenticated
using (bucket_id = 'product-images' and (select private.is_admin()))
with check (bucket_id = 'product-images' and (select private.is_admin()));

drop policy if exists cl_product_images_admin_delete on storage.objects;
create policy cl_product_images_admin_delete
on storage.objects for delete to authenticated
using (bucket_id = 'product-images' and (select private.is_admin()));

-- ----------------------------------------------------------------------------
-- site-assets : lecture publique, écriture admin
-- ----------------------------------------------------------------------------
drop policy if exists cl_site_assets_public_read on storage.objects;
create policy cl_site_assets_public_read
on storage.objects for select to anon, authenticated
using (bucket_id = 'site-assets');

drop policy if exists cl_site_assets_admin_insert on storage.objects;
create policy cl_site_assets_admin_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'site-assets' and (select private.is_admin()));

drop policy if exists cl_site_assets_admin_update on storage.objects;
create policy cl_site_assets_admin_update
on storage.objects for update to authenticated
using (bucket_id = 'site-assets' and (select private.is_admin()))
with check (bucket_id = 'site-assets' and (select private.is_admin()));

drop policy if exists cl_site_assets_admin_delete on storage.objects;
create policy cl_site_assets_admin_delete
on storage.objects for delete to authenticated
using (bucket_id = 'site-assets' and (select private.is_admin()));

-- ----------------------------------------------------------------------------
-- avatars : lecture publique, écriture limitée au dossier de l'utilisateur
-- ----------------------------------------------------------------------------
drop policy if exists cl_avatars_public_read on storage.objects;
create policy cl_avatars_public_read
on storage.objects for select to anon, authenticated
using (bucket_id = 'avatars');

drop policy if exists cl_avatars_insert_own on storage.objects;
create policy cl_avatars_insert_own
on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists cl_avatars_update_own on storage.objects;
create policy cl_avatars_update_own
on storage.objects for update to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists cl_avatars_delete_own on storage.objects;
create policy cl_avatars_delete_own
on storage.objects for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists cl_avatars_admin_all on storage.objects;
create policy cl_avatars_admin_all
on storage.objects for all to authenticated
using (bucket_id = 'avatars' and (select private.is_admin()))
with check (bucket_id = 'avatars' and (select private.is_admin()));

-- ----------------------------------------------------------------------------
-- payment-proofs : bucket privé, accès propriétaire + admin
-- ----------------------------------------------------------------------------
drop policy if exists cl_payment_proofs_select_own on storage.objects;
create policy cl_payment_proofs_select_own
on storage.objects for select to authenticated
using (
  bucket_id = 'payment-proofs'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select private.is_admin())
  )
);

drop policy if exists cl_payment_proofs_insert_own on storage.objects;
create policy cl_payment_proofs_insert_own
on storage.objects for insert to authenticated
with check (
  bucket_id = 'payment-proofs'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists cl_payment_proofs_admin_update on storage.objects;
create policy cl_payment_proofs_admin_update
on storage.objects for update to authenticated
using (bucket_id = 'payment-proofs' and (select private.is_admin()))
with check (bucket_id = 'payment-proofs' and (select private.is_admin()));

drop policy if exists cl_payment_proofs_admin_delete on storage.objects;
create policy cl_payment_proofs_admin_delete
on storage.objects for delete to authenticated
using (bucket_id = 'payment-proofs' and (select private.is_admin()));

-- Aucun UPDATE/DELETE pour le client : un justificatif est append-only.

-- ----------------------------------------------------------------------------
-- Budget de sécurité : quotas par bucket (informatif)
-- ----------------------------------------------------------------------------
insert into public.admin_settings (key, value, is_public, description)
values
  (
    'storage.payment_proofs.max_bytes',
    to_jsonb(10 * 1024 * 1024),
    false,
    'Taille maximale d''un justificatif de paiement (10 Mio).'
  ),
  (
    'storage.payment_proofs.allowed_mime_types',
    '["image/jpeg","image/png","image/webp","application/pdf"]'::jsonb,
    false,
    'Types MIME autorisés pour les justificatifs de paiement.'
  )
on conflict (key) do nothing;

commit;
