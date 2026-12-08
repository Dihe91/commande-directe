-- Commande Directe : base de données Supabase.
-- À coller une seule fois dans Supabase → SQL Editor → New query → Run.

-- Les sites des restaurants : une ligne par site, la carte complète dans "data".
create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9][a-z0-9-]{1,40}$')
    check (slug not in ('app','creer','site','admin','outils','restaurants','test','supabase','oukla-91')),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 200000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sites_owner_idx on public.sites(owner);

-- Les administrateurs (toi) : ajoutés à la main, voir en bas du fichier.
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Un restaurateur ne peut ni changer de propriétaire, ni réactiver un site coupé par l'admin.
create or replace function public.sites_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if not public.is_admin() then
      new.active := old.active;
      new.owner := old.owner;
    end if;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists sites_guard on public.sites;
create trigger sites_guard before insert or update on public.sites
  for each row execute function public.sites_guard();

alter table public.sites enable row level security;
alter table public.admins enable row level security;

drop policy if exists "lecture publique des sites actifs" on public.sites;
create policy "lecture publique des sites actifs" on public.sites for select
  using (active or owner = auth.uid() or public.is_admin());

drop policy if exists "création par le propriétaire" on public.sites;
create policy "création par le propriétaire" on public.sites for insert to authenticated
  with check (owner = auth.uid() and active);

drop policy if exists "modification par le propriétaire ou l'admin" on public.sites;
create policy "modification par le propriétaire ou l'admin" on public.sites for update to authenticated
  using (owner = auth.uid() or public.is_admin())
  with check (owner = auth.uid() or public.is_admin());

drop policy if exists "suppression par le propriétaire ou l'admin" on public.sites;
create policy "suppression par le propriétaire ou l'admin" on public.sites for delete to authenticated
  using (owner = auth.uid() or public.is_admin());

drop policy if exists "un admin se voit lui-même" on public.admins;
create policy "un admin se voit lui-même" on public.admins for select to authenticated
  using (user_id = auth.uid());

-- Les e-mails des restaurateurs, lisibles seulement par l'admin (pour le tableau de bord).
create or replace function public.admin_sites()
returns table (id uuid, slug text, active boolean, created_at timestamptz, updated_at timestamptz, email text, data jsonb)
language sql stable security definer set search_path = public as $$
  select s.id, s.slug, s.active, s.created_at, s.updated_at, u.email::text, s.data
  from public.sites s join auth.users u on u.id = s.owner
  where public.is_admin()
  order by s.created_at desc;
$$;
revoke all on function public.admin_sites() from public, anon;
grant execute on function public.admin_sites() to authenticated;

-- ÉTAPE FINALE, après t'être connecté une première fois sur /creer/ avec ton e-mail :
-- remplace l'adresse ci-dessous par la tienne, puis exécute seulement cette ligne.
-- insert into public.admins (user_id) select id from auth.users where email = 'ton-email@exemple.fr';
