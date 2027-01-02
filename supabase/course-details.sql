-- À appliquer une seule fois après les migrations de réservation, jusqu’à
-- payment-confirmation.sql incluse. Aucune saisie à refaire pour les anciens cours.
begin;

-- Conserver les sauts de ligne. Refuser les contrôles C0/C1 (y compris les
-- tabulations) et les valeurs JSON qui ne sont pas des chaînes, même null.
-- NULL signale une erreur, la chaîne vide est une fiche volontairement vide.
create function studio_classes.course_text(p_value jsonb, p_limit int)
returns text language sql immutable strict set search_path = '' as $$
  select body from (
    select btrim(replace(replace(p_value #>> '{}', E'\r\n', E'\n'), E'\r', E'\n'), E' \n') as body
  ) normalized
  where jsonb_typeof(p_value) = 'string' and char_length(body) <= p_limit
    and replace(body, E'\n', '') !~ U&'[\0001-\001F\007F-\009F]';
$$;
revoke all on function studio_classes.course_text from public, anon, authenticated;

alter table studio_classes.workshops
  add column description text not null default ''
    check (description is not distinct from studio_classes.course_text(to_jsonb(description),2000)),
  add column materials text not null default ''
    check (materials is not distinct from studio_classes.course_text(to_jsonb(materials),1000));

-- La liste administrateur de transfer-proofs.sql et la version de série de
-- suppression.sql incluent déjà la ligne complète. La liste publique de
-- series.sql ne projette que les champs destinés aux participants.
create or replace function studio_classes.list_sessions(p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(item) order by item.starts_at), '[]'::jsonb) from (
    select w.id,w.series_id,w.title,w.description,w.materials,w.audience,w.starts_at,w.minutes,w.capacity,w.price_cents,w.payments,
      w.capacity - count(r.id) as remaining
    from studio_classes.workshops w
    left join studio_classes.registrations r on r.workshop_id = w.id
    where w.scope = p_scope and not w.closed and w.starts_at > now()
    group by w.id
  ) item;
$$;

-- Reprise de planning.sql. La fiche est insérée dans la même instruction
-- que les dates pour couvrir les séances uniques, séries et brouillons.
create function studio_classes.create_course(
  p_scope text, p_title text, p_audience text, p_capacity int, p_price_cents int,
  p_closed boolean, p_payments text[], p_slots jsonb, p_details jsonb
) returns text language plpgsql security definer set search_path = '' as $$
declare
  series uuid := gen_random_uuid();
  course_description text;
  course_materials text;
  entry jsonb;
  local_start timestamp;
  duration int;
  starts timestamptz[] := '{}';
  durations int[] := '{}';
  last_day date := (now() at time zone 'Europe/Brussels')::date + 365;
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  if coalesce(p_scope,'') not in ('preview','production') or coalesce(p_audience,'') not in ('enfants','adultes')
    or coalesce(char_length(trim(p_title)),0) not between 3 and 100 or p_title ~ '[[:cntrl:]]'
    or coalesce(p_capacity,0) not between 1 and 5 or coalesce(p_price_cents,-1) not between 0 and 50000
    or p_closed is null or coalesce(cardinality(p_payments),0) not between 1 and 3
    or array_ndims(p_payments) <> 1 or not (p_payments <@ array['sur_place','virement','paypal'])
    or cardinality(p_payments) <> (select count(distinct method) from unnest(p_payments) method)
    or jsonb_typeof(p_slots) is distinct from 'array'
    then return 'invalid'; end if;
  if jsonb_array_length(p_slots) not between 1 and 364
    or jsonb_typeof(p_details) is distinct from 'object' then return 'invalid'; end if;
  if p_details - array['description','materials'] <> '{}'::jsonb then return 'invalid'; end if;
  course_description := studio_classes.course_text(coalesce(p_details->'description','""'::jsonb),2000);
  course_materials := studio_classes.course_text(coalesce(p_details->'materials','""'::jsonb),1000);
  if course_description is null or course_materials is null then return 'invalid'; end if;

  -- Chaque jour est fourni en heure locale, y compris les semaines de changement d’heure.
  for entry in select value from jsonb_array_elements(p_slots) loop
    if coalesce(entry->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      or coalesce(entry->>'time','') !~ '^[0-2][0-9]:[0-5][0-9]$'
      or entry->>'time' not between '08:00' and '21:00'
      or jsonb_typeof(entry->'minutes') is distinct from 'number'
      or entry->>'minutes' !~ '^[0-9]{2,3}$'
      then return 'invalid'; end if;
    local_start := ((entry->>'date') || 'T' || (entry->>'time'))::timestamp;
    duration := (entry->>'minutes')::int;
    if duration not between 30 and 240 or local_start::date > last_day
      or (local_start + make_interval(mins => duration))::date <> local_start::date
      then return 'invalid'; end if;
    starts := array_append(starts, local_start at time zone 'Europe/Brussels');
    durations := array_append(durations, duration);
  end loop;

  -- Même verrou que la création unitaire et la réouverture d’une séance.
  perform pg_advisory_xact_lock(360, case when p_scope = 'production' then 1 else 2 end);
  if clock_timestamp() >= any(starts) then return 'invalid'; end if;
  if exists (
    with planned as (
      select instant, instant + make_interval(mins => length) as finish,
        lead(instant) over (order by instant) as following
      from unnest(starts,durations) as s(instant,length)
    )
    select 1 from planned p
    where p.finish > p.following or exists (
      select 1 from studio_classes.workshops w
      where w.scope = p_scope and w.starts_at < p.finish
        and w.starts_at + make_interval(mins => w.minutes) > p.instant
        and (not w.closed or exists (select 1 from studio_classes.registrations r where r.workshop_id = w.id))
    )
  ) then return 'conflict'; end if;

  -- Aucune écriture avant le contrôle du dernier créneau et de tous ses voisins.
  insert into studio_classes.workshops
    (scope,title,audience,starts_at,minutes,capacity,price_cents,series_id,closed,payments,description,materials)
  select p_scope,trim(p_title),p_audience,instant,length,p_capacity,p_price_cents,series,p_closed,p_payments,
    course_description,course_materials
  from unnest(starts,durations) as s(instant,length);
  return 'created';
exception when datetime_field_overflow or invalid_datetime_format then return 'invalid';
end;
$$;

create function public.studio_create_course(
  p_scope text, p_title text, p_audience text, p_capacity int, p_price_cents int,
  p_closed boolean, p_payments text[], p_slots jsonb, p_details jsonb
) returns text language sql security invoker set search_path = '' as $$
  select studio_classes.create_course(p_scope,p_title,p_audience,p_capacity,p_price_cents,p_closed,p_payments,p_slots,p_details);
$$;

-- Conserver le contrat des clients précédents et un seul moteur de planning.
create or replace function studio_classes.create_schedule(
  p_scope text, p_title text, p_audience text, p_capacity int, p_price_cents int,
  p_closed boolean, p_payments text[], p_slots jsonb
) returns text language sql security invoker set search_path = '' as $$
  select studio_classes.create_course(p_scope,p_title,p_audience,p_capacity,p_price_cents,p_closed,p_payments,p_slots,'{}');
$$;

revoke all on function studio_classes.create_course, public.studio_create_course from public, anon, authenticated;
grant execute on function studio_classes.create_course, public.studio_create_course to authenticated;

-- Reprise de gestion.sql. Conserver les mêmes verrous, la version et le
-- périmètre des dates modifiables. Un ancien formulaire qui omet un champ
-- conserve son contenu. Seule une chaîne vide permet de le retirer.
create or replace function studio_classes.manage_series(
  p_scope text, p_id uuid, p_action text, p_changes jsonb, p_version text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  series uuid;
  targets uuid[];
  cutoff timestamptz;
  methods text[];
  course_description text;
  course_materials text;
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
    course_description := studio_classes.course_text(p_changes->'description',2000);
    course_materials := studio_classes.course_text(p_changes->'materials',1000);
    if p_changes - array['title','audience','capacity','price_cents','payments','description','materials'] <> '{}'::jsonb
      or (p_changes ? 'description' and course_description is null)
      or (p_changes ? 'materials' and course_materials is null)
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
      capacity = (p_changes->>'capacity')::int, price_cents = (p_changes->>'price_cents')::int, payments = methods,
      description = coalesce(course_description,description), materials = coalesce(course_materials,materials)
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

notify pgrst, 'reload schema';
commit;
