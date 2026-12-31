-- À exécuter une fois après series.sql. Les séances existantes restent inchangées.
begin;

create function studio_classes.create_schedule(
  p_scope text, p_title text, p_audience text, p_capacity int, p_price_cents int,
  p_closed boolean, p_payments text[], p_slots jsonb
) returns text language plpgsql security definer set search_path = '' as $$
declare
  series uuid := gen_random_uuid();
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
  if jsonb_array_length(p_slots) not between 1 and 364 then return 'invalid'; end if;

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
    (scope,title,audience,starts_at,minutes,capacity,price_cents,series_id,closed,payments)
  select p_scope,trim(p_title),p_audience,instant,length,p_capacity,p_price_cents,series,p_closed,p_payments
  from unnest(starts,durations) as s(instant,length);
  return 'created';
exception when datetime_field_overflow or invalid_datetime_format then return 'invalid';
end;
$$;

-- Le lien privé n’est chargé que pour le billet demandé. La consultation
-- publique vérifie déjà l’unicité et le format des anciens identifiants.
create function studio_classes.admin_ticket(p_scope text, p_id uuid, p_booking uuid)
returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  return (
    select r.request_id
    from studio_classes.registrations r join studio_classes.workshops w on w.id = r.workshop_id
    where w.scope = p_scope and w.id = p_id and r.id = p_booking
      and (r.paid or r.payment = 'sur_place' or w.price_cents = 0)
      and studio_classes.ticket(p_scope,r.request_id) is not null
  );
end;
$$;

create function public.studio_create_schedule(
  p_scope text, p_title text, p_audience text, p_capacity int, p_price_cents int,
  p_closed boolean, p_payments text[], p_slots jsonb
) returns text language sql security invoker set search_path = '' as $$
  select studio_classes.create_schedule(p_scope,p_title,p_audience,p_capacity,p_price_cents,p_closed,p_payments,p_slots);
$$;

create function public.studio_admin_ticket(p_scope text, p_id uuid, p_booking uuid)
returns uuid language sql stable security invoker set search_path = '' as $$
  select studio_classes.admin_ticket(p_scope,p_id,p_booking);
$$;

revoke all on function studio_classes.create_schedule, public.studio_create_schedule,
  studio_classes.admin_ticket, public.studio_admin_ticket from public, anon, authenticated;
grant execute on function studio_classes.create_schedule, public.studio_create_schedule,
  studio_classes.admin_ticket, public.studio_admin_ticket to authenticated;

commit;
