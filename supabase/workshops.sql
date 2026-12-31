-- Appliquer après contact-settings.sql sur le seul projet de l’ASBL.
-- Les tables et les implémentations privilégiées restent hors des schémas exposés.
create schema studio_classes;
revoke all on schema studio_classes from public, anon, authenticated;
grant usage on schema studio_classes to anon, authenticated;

create table studio_classes.workshops (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('production', 'preview')),
  title text not null check (char_length(title) between 3 and 100),
  audience text not null check (audience in ('enfants','adultes')),
  starts_at timestamptz not null,
  minutes integer not null check (minutes between 30 and 240),
  capacity integer not null check (capacity between 1 and 5),
  price_cents integer not null check (price_cents between 0 and 50000),
  closed boolean not null default false
);
create index workshops_schedule on studio_classes.workshops(scope, starts_at);
create table studio_classes.registrations (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references studio_classes.workshops(id),
  request_id uuid not null,
  first_name text not null check (char_length(first_name) between 1 and 100),
  last_name text not null check (char_length(last_name) between 1 and 100),
  email text not null check (char_length(email) between 5 and 254),
  phone text not null check (char_length(phone) between 7 and 50),
  guardian text,
  parental_at timestamptz,
  privacy_at timestamptz not null default now(),
  check ((guardian is null) = (parental_at is null)),
  unique(workshop_id, request_id)
);
-- Une famille peut inscrire plusieurs enfants avec les mêmes coordonnées.
create unique index registrations_person on studio_classes.registrations
  (workshop_id, lower(email), lower(first_name), lower(last_name));
alter table studio_classes.workshops enable row level security;
alter table studio_classes.registrations enable row level security;
revoke all on all tables in schema studio_classes from public, anon, authenticated;

create function studio_classes.list_sessions(p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(item) order by item.starts_at), '[]'::jsonb) from (
    select w.id,w.title,w.audience,w.starts_at,w.minutes,w.capacity,w.price_cents,
      w.capacity - count(r.id) as remaining
    from studio_classes.workshops w
    left join studio_classes.registrations r on r.workshop_id = w.id
    where w.scope = p_scope and not w.closed and w.starts_at > now()
    group by w.id
  ) item;
$$;

create function studio_classes.reserve(
  p_scope text, p_id uuid, p_request uuid, p_first text, p_last text,
  p_email text, p_phone text, p_guardian text, p_parental boolean, p_privacy boolean, p_minor boolean
) returns text language plpgsql security definer set search_path = '' as $$
declare
  slot studio_classes.workshops%rowtype;
  prior studio_classes.registrations%rowtype;
begin
  p_first := regexp_replace(trim(p_first), '[[:space:]]+', ' ', 'g');
  p_last := regexp_replace(trim(p_last), '[[:space:]]+', ' ', 'g');
  p_email := lower(trim(p_email));
  p_phone := trim(p_phone);
  p_guardian := nullif(trim(p_guardian),'');
  if p_privacy is not true or p_request is null or p_minor is null
    or coalesce(char_length(p_first),0) not between 1 and 100
    or coalesce(char_length(p_last),0) not between 1 and 100
    or trim(p_first) = '' or trim(p_last) = ''
    or coalesce(char_length(p_email),0) not between 5 and 254
    or p_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    or coalesce(char_length(p_phone),0) not between 7 and 50
    or p_phone !~ '^[+]?[0-9 .()-]+$'
    or char_length(regexp_replace(p_phone,'[^0-9]','','g')) not between 7 and 15
    or (p_minor and (p_parental is not true or coalesce(char_length(p_guardian),0) not between 2 and 200))
    or (not p_minor and p_guardian is not null)
    then return 'invalid'; end if;

  -- Prendre le verrou AVANT tout comptage, comme dans la réservation collective.
  select * into slot from studio_classes.workshops where id = p_id and scope = p_scope for update;
  if not found then return 'closed'; end if;
  if p_minor <> (slot.audience = 'enfants') then return 'invalid'; end if;
  select * into prior from studio_classes.registrations where workshop_id = p_id and request_id = p_request;
  if found then
    if (prior.first_name, prior.last_name, prior.email, prior.phone, prior.guardian)
       is not distinct from (p_first,p_last,p_email,p_phone,p_guardian)
      then return 'booked'; end if;
    return 'invalid';
  end if;
  if slot.closed or slot.starts_at <= clock_timestamp() then return 'closed'; end if;
  if (select count(*) from studio_classes.registrations where workshop_id = p_id) >= slot.capacity
    then return 'full'; end if;
  insert into studio_classes.registrations
    (workshop_id,request_id,first_name,last_name,email,phone,guardian,parental_at)
  values (p_id,p_request,p_first,p_last,p_email,p_phone,p_guardian,case when p_minor then now() end)
  on conflict do nothing;
  if not found then return 'duplicate'; end if;
  return 'booked';
end;
$$;

create function studio_classes.admin_list(p_scope text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  return (
    select coalesce(jsonb_agg((to_jsonb(w) - 'scope') || jsonb_build_object('bookings',(
      select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'first_name',r.first_name,'last_name',r.last_name,
          'email',r.email,'phone',r.phone,'guardian',r.guardian) order by r.privacy_at), '[]'::jsonb)
      from studio_classes.registrations r where r.workshop_id = w.id
    )) order by w.starts_at),'[]'::jsonb)
    from studio_classes.workshops w where w.scope = p_scope
      and w.starts_at + make_interval(mins => w.minutes) > now() - interval '30 days'
  );
end;
$$;

create function studio_classes.create_session(p_scope text,p_title text,p_audience text,
  p_start_local text,p_minutes int,p_capacity int,p_price_cents int)
returns text language plpgsql security definer set search_path = '' as $$
declare instant timestamptz;
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  if coalesce(p_scope,'') not in ('preview','production') or coalesce(p_audience,'') not in ('enfants','adultes')
    or coalesce(char_length(trim(p_title)),0) not between 3 and 100 or p_title ~ '[[:cntrl:]]'
    or coalesce(p_minutes,0) not between 30 and 240 or coalesce(p_capacity,0) not between 1 and 5
    or coalesce(p_price_cents,-1) not between 0 and 50000
    or coalesce(p_start_local,'') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$'
    then return 'invalid'; end if;
  instant := p_start_local::timestamp at time zone 'Europe/Brussels';
  if instant <= now() or instant > now() + interval '365 days'
    or p_start_local::timestamp::time not between time '08:00' and time '21:00' then return 'invalid'; end if;
  -- Deux onglets d’administration peuvent publier simultanément sur le même atelier.
  perform pg_advisory_xact_lock(360,case when p_scope = 'production' then 1 else 2 end);
  -- Fermer les inscriptions ne libère le créneau que si la séance est vide.
  if exists (select 1 from studio_classes.workshops w where w.scope = p_scope
    and (not w.closed or exists (select 1 from studio_classes.registrations r where r.workshop_id = w.id))
    and w.starts_at < instant + make_interval(mins => p_minutes)
    and w.starts_at + make_interval(mins => w.minutes) > instant)
    then return 'conflict'; end if;
  insert into studio_classes.workshops(scope,title,audience,starts_at,minutes,capacity,price_cents)
    values(p_scope,trim(p_title),p_audience,instant,p_minutes,p_capacity,p_price_cents);
  return 'created';
exception when datetime_field_overflow or invalid_datetime_format then return 'invalid';
end;
$$;

create function studio_classes.manage_session(p_scope text,p_id uuid,p_action text,p_booking uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare slot studio_classes.workshops%rowtype;
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  perform pg_advisory_xact_lock(360,case when p_scope = 'production' then 1 else 2 end);
  select * into slot from studio_classes.workshops where id = p_id and scope = p_scope for update;
  if not found then return 'invalid'; end if;
  if p_action = 'release' then
    delete from studio_classes.registrations where workshop_id = p_id and id = p_booking;
    if not found then return 'invalid'; end if;
  elsif p_action in ('open','close') and slot.starts_at > now() then
    if p_action = 'open' and exists (
      select 1 from studio_classes.workshops w where w.scope = p_scope and w.id <> slot.id
        and (not w.closed or exists (select 1 from studio_classes.registrations r where r.workshop_id = w.id))
        and w.starts_at < slot.starts_at + make_interval(mins => slot.minutes)
        and w.starts_at + make_interval(mins => w.minutes) > slot.starts_at
    ) then return 'invalid'; end if;
    update studio_classes.workshops set closed = (p_action='close') where id = slot.id;
  else return 'invalid'; end if;
  return 'updated';
end;
$$;

-- Les seules portes d’entrée de l’API sont des fonctions invoker aux arguments typés.
revoke all on all functions in schema studio_classes from public, anon, authenticated;

create function public.studio_workshops(p_scope text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_classes.list_sessions(p_scope);
$$;
revoke all on function public.studio_workshops(text) from public, anon, authenticated;
grant execute on function studio_classes.list_sessions(text) to anon, authenticated;
grant execute on function public.studio_workshops(text) to anon, authenticated;

create function public.studio_reserve(p_scope text, p_id uuid, p_request uuid, p_first text, p_last text, p_email text, p_phone text, p_guardian text, p_parental boolean, p_privacy boolean, p_minor boolean)
returns text language sql security invoker set search_path = '' as $$
  select studio_classes.reserve(p_scope, p_id, p_request, p_first, p_last, p_email, p_phone, p_guardian, p_parental, p_privacy, p_minor);
$$;
revoke all on function public.studio_reserve(text,uuid,uuid,text,text,text,text,text,boolean,boolean,boolean) from public, anon, authenticated;
grant execute on function studio_classes.reserve(text,uuid,uuid,text,text,text,text,text,boolean,boolean,boolean) to anon, authenticated;
grant execute on function public.studio_reserve(text,uuid,uuid,text,text,text,text,text,boolean,boolean,boolean) to anon, authenticated;

create function public.studio_admin_workshops(p_scope text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_classes.admin_list(p_scope);
$$;
revoke all on function public.studio_admin_workshops(text) from public, anon, authenticated;
grant execute on function studio_classes.admin_list(text) to authenticated;
grant execute on function public.studio_admin_workshops(text) to authenticated;

create function public.studio_create_workshop(p_scope text, p_title text, p_audience text, p_start_local text, p_minutes int, p_capacity int, p_price_cents int)
returns text language sql security invoker set search_path = '' as $$
  select studio_classes.create_session(p_scope, p_title, p_audience, p_start_local, p_minutes, p_capacity, p_price_cents);
$$;
revoke all on function public.studio_create_workshop(text,text,text,text,int,int,int) from public, anon, authenticated;
grant execute on function studio_classes.create_session(text,text,text,text,int,int,int) to authenticated;
grant execute on function public.studio_create_workshop(text,text,text,text,int,int,int) to authenticated;

create function public.studio_manage_workshop(p_scope text, p_id uuid, p_action text, p_booking uuid)
returns text language sql security invoker set search_path = '' as $$
  select studio_classes.manage_session(p_scope, p_id, p_action, p_booking);
$$;
revoke all on function public.studio_manage_workshop(text,uuid,text,uuid) from public, anon, authenticated;
grant execute on function studio_classes.manage_session(text,uuid,text,uuid) to authenticated;
grant execute on function public.studio_manage_workshop(text,uuid,text,uuid) to authenticated;
