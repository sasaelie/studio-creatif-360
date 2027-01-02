-- Après contact-settings.sql. Le schéma reste hors des schémas exposés par la Data API.
begin;

create schema studio_interest;
revoke all on schema studio_interest from public, anon, authenticated;
grant usage on schema studio_interest to anon, authenticated;

-- Un identifiant de tentative par projet, sans identité de visiteur, date ou coordonnées.
create table studio_interest.entries (
  scope text not null check (scope in ('production', 'preview')),
  project text not null check (project in ('anniversaire', 'kimono', 'training', 'djellaba')),
  entry_id uuid not null check (entry_id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab]'),
  primary key (scope, project, entry_id)
);
alter table studio_interest.entries enable row level security;
revoke all on table studio_interest.entries from public, anon, authenticated;
grant insert (scope, project, entry_id) on studio_interest.entries to anon;
grant select (scope, project) on studio_interest.entries to authenticated;

create policy record_project_interest on studio_interest.entries for insert to anon
  with check (scope in ('production', 'preview') and project in ('anniversaire', 'kimono', 'training', 'djellaba'));
create policy count_project_interest on studio_interest.entries for select to authenticated
  using ((select studio_private.is_contact_admin()));

-- Même réponse lors d'une retransmission. Aucun total n'est communiqué au visiteur.
create function public.studio_record_interest(p_scope text, p_project text, p_entry_id uuid)
returns boolean language sql volatile security invoker set search_path = '' as $$
  insert into studio_interest.entries (scope, project, entry_id)
    values (p_scope, p_project, p_entry_id) on conflict do nothing;
  select true;
$$;
revoke all on function public.studio_record_interest(text,text,uuid) from public, anon, authenticated;
grant execute on function public.studio_record_interest(text,text,uuid) to anon;

create function public.studio_interest_totals(p_scope text)
returns table (project text, total bigint)
language sql stable security invoker set search_path = '' as $$
  select e.project, count(e.project) from studio_interest.entries as e
  where e.scope = p_scope group by e.project;
$$;
revoke all on function public.studio_interest_totals(text) from public, anon, authenticated;
grant execute on function public.studio_interest_totals(text) to authenticated;

commit;
