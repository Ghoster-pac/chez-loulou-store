-- ============================================================================
-- Chez LouLou — 13. Bootstrap sécurisé du premier administrateur
-- ============================================================================
-- Objectifs :
--   * promouvoir UN SEUL compte existant en administrateur ;
--   * refuser toute promotion si un administrateur existe déjà ;
--   * n'exposer la fonction qu'au rôle `service_role` (serveur uniquement) ;
--   * ne jamais exposer la promotion via une RPC appelable par anon/authenticated.
--
-- Usage (serveur, avec la clé secrète) :
--   npm run bootstrap:admin -- admin@exemple.com
--
-- Le compte doit avoir été créé au préalable (Authentication > Users ou signup)
-- afin que le trigger `on_auth_user_created` ait créé sa ligne public.profiles.
-- ============================================================================

begin;

create or replace function public.bootstrap_first_admin(p_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_user_id uuid;
  v_profile_id uuid;
begin
  if v_email = '' or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Adresse e-mail invalide.' using errcode = '22023';
  end if;

  -- Un seul administrateur initial : toute promotion ultérieure est refusée,
  -- même si le compte admin existant est inactif (intervention SQL manuelle).
  if exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'Un administrateur existe déjà. Bootstrap refusé.' using errcode = '42501';
  end if;

  select u.id
    into v_user_id
    from auth.users u
   where lower(u.email) = v_email
   limit 1;

  if v_user_id is null then
    raise exception 'Utilisateur introuvable. Créez le compte avant de le promouvoir.'
      using errcode = 'P0002';
  end if;

  update public.profiles
     set role = 'admin',
         is_active = true
   where id = v_user_id
   returning id into v_profile_id;

  if v_profile_id is null then
    raise exception 'Profil introuvable.' using errcode = 'P0002';
  end if;

  return v_profile_id;
end;
$$;

-- Supabase accorde EXECUTE aux rôles Data API sur les nouvelles fonctions :
-- on révoque explicitement tout le monde, puis on n'autorise que service_role.
revoke all on function public.bootstrap_first_admin(text) from public;
revoke all on function public.bootstrap_first_admin(text) from anon;
revoke all on function public.bootstrap_first_admin(text) from authenticated;
grant execute on function public.bootstrap_first_admin(text) to service_role;

comment on function public.bootstrap_first_admin(text) is
  'Promeut le premier administrateur (service_role uniquement). Refuse si un admin existe déjà.';

commit;
