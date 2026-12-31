-- À appliquer une seule fois après workshops.sql. Chaque séance existante
-- reste indépendante. Aucun encaissement antérieur n’est présumé.
begin;

alter table studio_classes.workshops
  add column series_id uuid not null default gen_random_uuid(),
  add column payments text[] not null default array['sur_place']
    check (cardinality(payments) between 1 and 3
      and array_ndims(payments) = 1 and payments <@ array['sur_place','virement','paypal']);

alter table studio_classes.registrations
  drop constraint registrations_phone_check,
  add constraint registrations_phone_check check (phone = '' or char_length(phone) between 7 and 50),
  add column payment text not null default 'sur_place' check (payment in ('sur_place','virement','paypal')),
  add column paid boolean not null default false;
create index registrations_request on studio_classes.registrations(request_id);

create function studio_classes.create_series(
  p_scope text, p_title text, p_audience text, p_start_local text, p_minutes int,
  p_capacity int, p_price_cents int, p_count int, p_closed boolean, p_payments text[]
) returns text language plpgsql security definer set search_path = '' as $$
declare
  series uuid := gen_random_uuid();
  first_start timestamp;
  starts timestamptz[];
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  if coalesce(p_scope,'') not in ('preview','production') or coalesce(p_audience,'') not in ('enfants','adultes')
    or coalesce(char_length(trim(p_title)),0) not between 3 and 100 or p_title ~ '[[:cntrl:]]'
    or coalesce(p_minutes,0) not between 30 and 240 or coalesce(p_capacity,0) not between 1 and 5
    or coalesce(p_price_cents,-1) not between 0 and 50000
    or coalesce(p_start_local,'') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-5][0-9]$'
    or coalesce(p_count,0) not between 1 and 52 or p_closed is null
    or coalesce(cardinality(p_payments),0) not between 1 and 3 or array_ndims(p_payments) <> 1
    or not (p_payments <@ array['sur_place','virement','paypal'])
    or cardinality(p_payments) <> (select count(distinct method) from unnest(p_payments) method)
    then return 'invalid'; end if;

  -- Ajouter les semaines en heure locale avant conversion, y compris au changement d’heure.
  first_start := p_start_local::timestamp;
  if first_start::time not between time '08:00' and time '21:00' then return 'invalid'; end if;
  starts := array(
    select (first_start + make_interval(weeks => n)) at time zone 'Europe/Brussels'
    from generate_series(0,p_count - 1) n order by n
  );
  -- Même verrou que la fermeture et la réouverture d’une séance individuelle.
  perform pg_advisory_xact_lock(360,case when p_scope = 'production' then 1 else 2 end);
  if starts[1] <= clock_timestamp() or starts[p_count] > now() + interval '365 days'
    then return 'invalid'; end if;
  if exists (
    select 1 from unnest(starts) as s(instant)
    join studio_classes.workshops w on w.scope = p_scope
      and w.starts_at < s.instant + make_interval(mins => p_minutes)
      and w.starts_at + make_interval(mins => w.minutes) > s.instant
    where not w.closed or exists (select 1 from studio_classes.registrations r where r.workshop_id = w.id)
  ) then return 'conflict'; end if;

  insert into studio_classes.workshops
    (scope,title,audience,starts_at,minutes,capacity,price_cents,series_id,closed,payments)
  select p_scope,trim(p_title),p_audience,instant,p_minutes,p_capacity,p_price_cents,series,p_closed,p_payments
  from unnest(starts) as s(instant);
  return 'created';
exception when datetime_field_overflow or invalid_datetime_format then return 'invalid';
end;
$$;

-- Les anciens clients suivent les mêmes règles et conservent leurs signatures.
create or replace function studio_classes.create_session(p_scope text,p_title text,p_audience text,
  p_start_local text,p_minutes int,p_capacity int,p_price_cents int)
returns text language sql security invoker set search_path = '' as $$
  select studio_classes.create_series(p_scope,p_title,p_audience,p_start_local,p_minutes,
    p_capacity,p_price_cents,1,false,array['sur_place']);
$$;

create or replace function studio_classes.list_sessions(p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(item) order by item.starts_at), '[]'::jsonb) from (
    select w.id,w.series_id,w.title,w.audience,w.starts_at,w.minutes,w.capacity,w.price_cents,w.payments,
      w.capacity - count(r.id) as remaining
    from studio_classes.workshops w
    left join studio_classes.registrations r on r.workshop_id = w.id
    where w.scope = p_scope and not w.closed and w.starts_at > now()
    group by w.id
  ) item;
$$;

create or replace function studio_classes.admin_list(p_scope text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  return (
    select coalesce(jsonb_agg((to_jsonb(w) - 'scope') || jsonb_build_object('bookings',(
      select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'first_name',r.first_name,'last_name',r.last_name,
          'email',r.email,'phone',r.phone,'guardian',r.guardian,'payment',r.payment,'paid',r.paid,
          'reference','SC-' || upper(left(r.request_id::text,8)))
          order by r.privacy_at), '[]'::jsonb)
      from studio_classes.registrations r where r.workshop_id = w.id
    )) order by w.starts_at),'[]'::jsonb)
    from studio_classes.workshops w where w.scope = p_scope
      and w.starts_at + make_interval(mins => w.minutes) > now() - interval '30 days'
  );
end;
$$;

create function studio_classes.reserve_with_payment(
  p_scope text, p_id uuid, p_request uuid, p_first text, p_last text, p_email text,
  p_phone text, p_guardian text, p_parental boolean, p_privacy boolean, p_minor boolean, p_payment text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  slot studio_classes.workshops%rowtype;
  prior studio_classes.registrations%rowtype;
begin
  p_first := regexp_replace(trim(p_first), '[[:space:]]+', ' ', 'g');
  p_last := regexp_replace(trim(p_last), '[[:space:]]+', ' ', 'g');
  p_email := lower(trim(p_email));
  p_phone := coalesce(trim(p_phone),'');
  p_guardian := nullif(trim(p_guardian),'');
  if p_privacy is not true or p_request is null or p_minor is null
    or coalesce(char_length(p_first),0) not between 1 and 100
    or coalesce(char_length(p_last),0) not between 1 and 100
    or trim(p_first) = '' or trim(p_last) = ''
    or coalesce(char_length(p_email),0) not between 5 and 254
    or p_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    or (p_phone <> '' and (char_length(p_phone) not between 7 and 50
      or p_phone !~ '^[+]?[0-9 .()-]+$'
      or char_length(regexp_replace(p_phone,'[^0-9]','','g')) not between 7 and 15))
    or (p_minor and (p_parental is not true or coalesce(char_length(p_guardian),0) not between 2 and 200))
    or (not p_minor and p_guardian is not null)
    then return 'invalid'; end if;

  -- Une même demande ne peut pas produire deux billets dans le même environnement.
  perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
  select * into slot from studio_classes.workshops where id = p_id and scope = p_scope for update;
  if not found then return 'closed'; end if;
  if p_minor <> (slot.audience = 'enfants') or (p_payment = any(slot.payments)) is not true
    then return 'invalid'; end if;
  select r.* into prior from studio_classes.registrations r
    join studio_classes.workshops w on w.id = r.workshop_id
    where r.request_id = p_request and w.scope = p_scope
    order by (r.workshop_id = p_id) desc limit 1;
  if found then
    if (prior.workshop_id, prior.first_name, prior.last_name, prior.email, prior.phone, prior.guardian, prior.payment)
       is not distinct from (p_id,p_first,p_last,p_email,p_phone,p_guardian,p_payment)
      then return 'booked'; end if;
    return 'invalid';
  end if;
  if slot.closed or slot.starts_at <= clock_timestamp() then return 'closed'; end if;
  if (select count(*) from studio_classes.registrations where workshop_id = p_id) >= slot.capacity
    then return 'full'; end if;
  insert into studio_classes.registrations
    (workshop_id,request_id,first_name,last_name,email,phone,guardian,parental_at,payment)
  values (p_id,p_request,p_first,p_last,p_email,p_phone,p_guardian,case when p_minor then now() end,p_payment)
  on conflict do nothing;
  if not found then return 'duplicate'; end if;
  return 'booked';
end;
$$;

create or replace function studio_classes.reserve(
  p_scope text, p_id uuid, p_request uuid, p_first text, p_last text,
  p_email text, p_phone text, p_guardian text, p_parental boolean, p_privacy boolean, p_minor boolean
) returns text language sql security invoker set search_path = '' as $$
  select studio_classes.reserve_with_payment(p_scope,p_id,p_request,p_first,p_last,p_email,p_phone,
    p_guardian,p_parental,p_privacy,p_minor,'sur_place');
$$;

create function studio_classes.mark_paid(p_scope text,p_id uuid,p_booking uuid)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  update studio_classes.registrations r set paid = true
    from studio_classes.workshops w
    where w.scope = p_scope and w.id = p_id and r.workshop_id = w.id and r.id = p_booking;
  if not found then return 'invalid'; end if;
  return 'updated';
end;
$$;

-- Un billet reste valable après la clôture des inscriptions. Le retrait de
-- l’inscription le révoque. Les anciennes demandes ambiguës ne donnent rien.
create function studio_classes.ticket(p_scope text,p_request uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object(
    'title',w.title,'starts_at',w.starts_at,'audience',w.audience,'minutes',w.minutes,
    'price_cents',w.price_cents,'payment',r.payment,'paid',r.paid
  ))->0
  from studio_classes.registrations r
  join studio_classes.workshops w on w.id = r.workshop_id
  where r.request_id = p_request and w.scope = p_scope
    and p_request::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  having count(*) = 1;
$$;

create function public.studio_create_series(
  p_scope text, p_title text, p_audience text, p_start_local text, p_minutes int,
  p_capacity int, p_price_cents int, p_count int, p_closed boolean, p_payments text[]
) returns text language sql security invoker set search_path = '' as $$
  select studio_classes.create_series(p_scope,p_title,p_audience,p_start_local,p_minutes,p_capacity,
    p_price_cents,p_count,p_closed,p_payments);
$$;

create function public.studio_reserve_with_payment(
  p_scope text, p_id uuid, p_request uuid, p_first text, p_last text, p_email text,
  p_phone text, p_guardian text, p_parental boolean, p_privacy boolean, p_minor boolean, p_payment text
) returns text language sql security invoker set search_path = '' as $$
  select studio_classes.reserve_with_payment(p_scope,p_id,p_request,p_first,p_last,p_email,p_phone,
    p_guardian,p_parental,p_privacy,p_minor,p_payment);
$$;

create function public.studio_mark_paid(p_scope text,p_id uuid,p_booking uuid)
returns text language sql security invoker set search_path = '' as $$
  select studio_classes.mark_paid(p_scope,p_id,p_booking);
$$;

create function public.studio_ticket(p_scope text,p_request uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_classes.ticket(p_scope,p_request);
$$;

-- Ces noms ne sont pas surchargés. Les anciennes fonctions conservent leurs droits.
revoke all on function studio_classes.create_series, public.studio_create_series,
  studio_classes.mark_paid, public.studio_mark_paid, studio_classes.ticket, public.studio_ticket,
  studio_classes.reserve_with_payment, public.studio_reserve_with_payment from public, anon, authenticated;
grant execute on function studio_classes.create_series, public.studio_create_series,
  studio_classes.mark_paid, public.studio_mark_paid to authenticated;
grant execute on function studio_classes.ticket, public.studio_ticket,
  studio_classes.reserve_with_payment, public.studio_reserve_with_payment to anon, authenticated;

commit;
