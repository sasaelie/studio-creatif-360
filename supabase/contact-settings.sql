-- Installation sur un projet Supabase dédié. Un objet déjà présent fait annuler
-- toute la transaction pour préserver les coordonnées et les droits existants.
begin;

create schema studio_private;
revoke all on schema studio_private from public, anon, authenticated;
grant usage on schema studio_private to authenticated;

create table studio_private.contact_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table studio_private.contact_admins enable row level security;
revoke all on table studio_private.contact_admins from public, anon, authenticated;

-- Seul ce prédicat consulte la liste privée et l’adresse confirmée par Supabase Auth.
-- Il vérifie uniquement l’appelant et ne renvoie aucune identité.
create function studio_private.is_contact_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from studio_private.contact_admins as admin
    join auth.users as account on account.id = admin.user_id
    where admin.user_id = (select auth.uid())
      and account.email_confirmed_at is not null
  );
$$;
revoke all on function studio_private.is_contact_admin() from public, anon, authenticated;
grant execute on function studio_private.is_contact_admin() to authenticated;

create function public.studio_is_contact_admin()
returns boolean
language sql stable security invoker
set search_path = ''
as $$ select studio_private.is_contact_admin(); $$;
revoke all on function public.studio_is_contact_admin() from public, anon, authenticated;
grant execute on function public.studio_is_contact_admin() to authenticated;

create table public.studio_contact_settings (
  scope text primary key check (scope in ('preview', 'production')),
  email text not null check (
    char_length(email) <= 254
    and char_length(split_part(email, '@', 1)) <= 64
    and email collate "C" ~
      $mail$^[a-zA-Z0-9_'+-]+(\.[a-zA-Z0-9_'+-]+)*@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$$mail$
  ),
  whatsapp text not null default '' check (whatsapp = '' or whatsapp collate "C" ~ '^[1-9][0-9]{6,14}$'),
  -- Un caractère hors du plan multilingue de base occupe deux unités dans un champ HTML maxlength.
  note text not null default '' check (
    char_length(note) <= 160
    and char_length(regexp_replace(note collate "C", U&'[\+010000-\+10FFFF]', '..', 'g')) <= 160
  ),
  revision uuid not null default pg_catalog.gen_random_uuid()
);

create function studio_private.renew_contact_revision()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  new.revision := pg_catalog.gen_random_uuid();
  return new;
end;
$$;
revoke all on function studio_private.renew_contact_revision() from public, anon, authenticated;
create trigger renew_contact_revision before update on public.studio_contact_settings
for each row execute function studio_private.renew_contact_revision();

alter table public.studio_contact_settings enable row level security;
revoke all on table public.studio_contact_settings from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on table public.studio_contact_settings to anon, authenticated;
grant update (email, whatsapp, note) on table public.studio_contact_settings to authenticated;

create policy read_public_contacts on public.studio_contact_settings
for select to anon, authenticated using (true);

create policy edit_public_contacts on public.studio_contact_settings
for update to authenticated
using ((select studio_private.is_contact_admin()))
with check ((select studio_private.is_contact_admin()));

insert into public.studio_contact_settings (scope, email)
values ('preview', 'contact@studiocreatif360.be'), ('production', 'contact@studiocreatif360.be');

commit;
