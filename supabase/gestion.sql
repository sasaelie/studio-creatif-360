-- À appliquer après suppression.sql. Les anciennes fermetures restent des fermetures.
begin;

alter table studio_classes.workshops
  add column draft boolean not null default false check (not draft or closed);

-- Les deux fonctions de création utilisent déjà closed pour « Garder en brouillon ».
-- Fermer les inscriptions après publication reste une action distincte.
create function studio_classes.sync_draft()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.draft := new.closed;
  elsif not new.closed then
    new.draft := false;
  end if;
  return new;
end;
$$;
revoke all on function studio_classes.sync_draft from public, anon, authenticated;
create trigger sync_draft before insert or update of closed on studio_classes.workshops
  for each row execute function studio_classes.sync_draft();

create function studio_classes.manage_series(
  p_scope text, p_id uuid, p_action text, p_changes jsonb, p_version text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  series uuid;
  targets uuid[];
  cutoff timestamptz;
  methods text[];
  local_start timestamp;
  new_start timestamptz;
  duration int;
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  if coalesce(p_scope,'') not in ('preview','production') or coalesce(p_version,'') !~ '^[0-9a-f]{64}$'
    or coalesce(p_action,'') not in ('draft','publish','edit','adjust')
    or jsonb_typeof(p_changes) is distinct from 'object' then return 'invalid'; end if;

  if p_action = 'edit' then
    if p_changes - array['title','audience','capacity','price_cents','payments'] <> '{}'::jsonb
      or jsonb_typeof(p_changes->'title') is distinct from 'string'
      or char_length(trim(p_changes->>'title')) not between 3 and 100 or p_changes->>'title' ~ '[[:cntrl:]]'
      or coalesce(p_changes->>'audience','') not in ('enfants','adultes')
      or jsonb_typeof(p_changes->'capacity') is distinct from 'number' or p_changes->>'capacity' !~ '^[1-5]$'
      or jsonb_typeof(p_changes->'price_cents') is distinct from 'number' or p_changes->>'price_cents' !~ '^[0-9]{1,5}$'
      or jsonb_typeof(p_changes->'payments') is distinct from 'array' then return 'invalid'; end if;
    if (p_changes->>'price_cents')::int > 50000 or jsonb_array_length(p_changes->'payments') not between 1 and 3
      then return 'invalid'; end if;
    methods := array(select jsonb_array_elements_text(p_changes->'payments'));
    if not (methods <@ array['sur_place','virement','paypal'])
      or cardinality(methods) <> (select count(distinct method) from unnest(methods) method)
      then return 'invalid'; end if;
  elsif p_action = 'adjust' then
    if p_changes - array['date','time','minutes'] <> '{}'::jsonb
      or coalesce(p_changes->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      or coalesce(p_changes->>'time','') !~ '^[0-2][0-9]:[0-5][0-9]$'
      or p_changes->>'time' not between '08:00' and '21:00'
      or jsonb_typeof(p_changes->'minutes') is distinct from 'number'
      or p_changes->>'minutes' !~ '^[0-9]{2,3}$' then return 'invalid'; end if;
    local_start := ((p_changes->>'date') || 'T' || (p_changes->>'time'))::timestamp;
    duration := (p_changes->>'minutes')::int;
    if duration not between 30 and 240 or (local_start + make_interval(mins => duration))::date <> local_start::date
      then return 'invalid'; end if;
    new_start := local_start at time zone 'Europe/Brussels';
  elsif p_changes <> '{}'::jsonb then return 'invalid';
  end if;

  -- Même ordre de verrouillage que pour la suppression. Relire la version après
  -- toute inscription ou confirmation de paiement qui était encore en cours.
  perform pg_advisory_xact_lock(360,case when p_scope = 'production' then 1 else 2 end);
  select series_id into series from studio_classes.workshops where id = p_id and scope = p_scope;
  if not found then return 'invalid'; end if;
  perform 1 from studio_classes.workshops w
    where w.scope = p_scope and w.series_id = series order by w.id for update;
  perform 1 from studio_classes.registrations r join studio_classes.workshops w on w.id = r.workshop_id
    where w.scope = p_scope and w.series_id = series order by r.id for update of r;
  if (studio_classes.series_summary(p_scope,p_id)->>'version') is distinct from p_version
    then return 'changed'; end if;

  cutoff := clock_timestamp();
  select array_agg(w.id) into targets from studio_classes.workshops w
    where w.scope = p_scope and w.series_id = series and w.starts_at > cutoff
      and (p_action <> 'adjust' or w.id = p_id);
  if targets is null then return 'invalid'; end if;
  if p_action = 'adjust' and (new_start <= cutoff or local_start::date > (cutoff at time zone 'Europe/Brussels')::date + 365)
    then return 'invalid'; end if;
  if p_action in ('edit','adjust') and exists (
    select 1 from studio_classes.registrations r where r.workshop_id = any(targets)
  ) then return 'booked'; end if;

  -- Vérifier chaque date avant de publier, y compris les chevauchements entre
  -- deux brouillons de cette série. Une autre série fermée et vide reste libre.
  if p_action in ('publish','adjust') and exists (
    with planned as (
      select w.id, coalesce(new_start,w.starts_at) as instant, coalesce(duration,w.minutes) as length
      from studio_classes.workshops w where w.id = any(targets)
    )
    select 1 from planned p join studio_classes.workshops w on w.scope = p_scope and w.id <> p.id
      and w.starts_at < p.instant + make_interval(mins => p.length)
      and w.starts_at + make_interval(mins => w.minutes) > p.instant
    where not w.closed or w.series_id = series
      or exists (select 1 from studio_classes.registrations r where r.workshop_id = w.id)
  ) then return 'conflict'; end if;

  if p_action = 'edit' then
    update studio_classes.workshops set title = trim(p_changes->>'title'), audience = p_changes->>'audience',
      capacity = (p_changes->>'capacity')::int, price_cents = (p_changes->>'price_cents')::int, payments = methods
      where id = any(targets);
  elsif p_action = 'adjust' then
    update studio_classes.workshops set starts_at = new_start, minutes = duration where id = p_id;
  else
    update studio_classes.workshops set closed = (p_action = 'draft'), draft = (p_action = 'draft')
      where id = any(targets);
  end if;
  return 'updated';
exception when datetime_field_overflow or invalid_datetime_format then return 'invalid';
end;
$$;

create function public.studio_manage_series(
  p_scope text, p_id uuid, p_action text, p_changes jsonb, p_version text
) returns text language sql security invoker set search_path = '' as $$
  select studio_classes.manage_series(p_scope,p_id,p_action,p_changes,p_version);
$$;

revoke all on function studio_classes.manage_series, public.studio_manage_series from public, anon, authenticated;
grant execute on function studio_classes.manage_series, public.studio_manage_series to authenticated;

commit;
