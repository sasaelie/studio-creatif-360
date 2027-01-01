-- Les sessions des participants ne confèrent jamais le rôle d’organisateur.
create table studio_private.members (
  scope text not null check (scope in ('production','preview')),
  user_id uuid not null references auth.users(id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 100),
  last_name text not null check (char_length(last_name) between 1 and 100),
  accepted_at timestamptz not null default now(),
  primary key(scope,user_id)
);
create index members_by_user on studio_private.members(user_id);
alter table studio_private.members enable row level security;
revoke all on studio_private.members from public, anon, authenticated;

create function studio_private.member_id(p_scope text) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.user_id from studio_private.members m
  join auth.users u on u.id=m.user_id
  where m.scope=p_scope and m.user_id=auth.uid() and u.email_confirmed_at is not null
    and u.email is not null and not studio_private.is_contact_admin()
$$;
revoke all on function studio_private.member_id from public,anon,authenticated;

create function studio_private.member_profile(p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',m.user_id,'first',m.first_name,'last',m.last_name,'email',u.email)
  from studio_private.members m join auth.users u on u.id=m.user_id
  where m.scope=p_scope and m.user_id=studio_private.member_id(p_scope)
$$;
create function studio_private.save_member(p_scope text,p_first text,p_last text,p_adult boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_scope not in ('production','preview') or p_scope is null or auth.uid() is null
    or studio_private.is_contact_admin()
    or not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and email is not null)
    or coalesce(length(trim(p_first)),0) not between 1 and 100
    or coalesce(length(trim(p_last)),0) not between 1 and 100
    or (p_first || p_last) ~ '[[:cntrl:]<>]' then return false; end if;
  if p_adult is true then
    insert into studio_private.members(scope,user_id,first_name,last_name)
      values (p_scope,auth.uid(),trim(p_first),trim(p_last))
      on conflict (scope,user_id) do nothing;
    return found;
  end if;
  update studio_private.members set first_name=trim(p_first),last_name=trim(p_last)
    where user_id=auth.uid() and scope=p_scope;
  return found;
end;
$$;

-- Aucun rattachement global par adresse. La réservation connectée est liée
-- lors de son insertion. Les anciennes exigent aussi le lien individuel.
alter table studio_classes.registrations add column member_id uuid references auth.users(id) on delete set null;
create index registration_member on studio_classes.registrations(member_id) where member_id is not null;
create function studio_private.link_new_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    select u.id into new.member_id from auth.users u
      join studio_classes.workshops w on w.id=new.workshop_id
      where u.id=studio_private.member_id(w.scope) and lower(u.email)=lower(new.email);
  end if;
  return new;
end;
$$;
revoke all on function studio_private.link_new_registration from public,anon,authenticated;
create trigger attach_member before insert on studio_classes.registrations
  for each row execute function studio_private.link_new_registration();

create function studio_private.claim_registration(p_scope text,p_request uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := studio_private.member_id(p_scope);
begin
  if owner_id is null or studio_classes.ticket(p_scope,p_request) is null then return false; end if;
  update studio_classes.registrations r set member_id=owner_id
    from studio_classes.workshops w, auth.users u
    where w.id=r.workshop_id and w.scope=p_scope and r.request_id=p_request
      and u.id=owner_id and lower(u.email)=lower(r.email)
      and (r.member_id is null or r.member_id=owner_id);
  return found;
end;
$$;
create function studio_private.member_bookings(p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'title',w.title,'starts_at',w.starts_at,'audience',w.audience,'minutes',w.minutes,
    'price_cents',w.price_cents,'payment',r.payment,'paid',r.paid,'request',r.request_id,
    'first',r.first_name) order by w.starts_at, r.first_name),'[]'::jsonb)
  from studio_classes.registrations r join studio_classes.workshops w on w.id=r.workshop_id
  where w.scope=p_scope and r.member_id=(select studio_private.member_id(p_scope))
$$;
create function public.studio_member_profile(p_scope text) returns jsonb
language sql stable security invoker set search_path = '' as $$ select studio_private.member_profile(p_scope) $$;
create function public.studio_save_member(p_scope text,p_first text,p_last text,p_adult boolean) returns boolean
language sql security invoker set search_path = '' as $$ select studio_private.save_member(p_scope,p_first,p_last,p_adult) $$;
create function public.studio_claim_registration(p_scope text,p_request uuid) returns boolean
language sql security invoker set search_path = '' as $$ select studio_private.claim_registration(p_scope,p_request) $$;
create function public.studio_member_bookings(p_scope text) returns jsonb
language sql stable security invoker set search_path = '' as $$ select studio_private.member_bookings(p_scope) $$;
revoke all on function studio_private.member_profile,studio_private.save_member,studio_private.claim_registration,
  studio_private.member_bookings,public.studio_member_profile,public.studio_save_member,
  public.studio_claim_registration,public.studio_member_bookings from public,anon,authenticated;
grant execute on function studio_private.member_profile,studio_private.save_member,studio_private.claim_registration,
  studio_private.member_bookings,public.studio_member_profile,public.studio_save_member,
  public.studio_claim_registration,public.studio_member_bookings to authenticated;

-- L'accès aux invitations est limité au serveur du Studio. Le navigateur
-- ne peut ni en obtenir le jeton, ni déclencher une invitation administrateur.
create table studio_private.member_mail_server (
  digest text primary key check (digest ~ '^[0-9a-f]{64}$')
);
create table studio_private.member_mail_limits (
  recipient text not null,
  source text not null,
  sent_at timestamptz not null default now()
);
alter table studio_private.member_mail_server enable row level security;
alter table studio_private.member_mail_limits enable row level security;
revoke all on studio_private.member_mail_server,studio_private.member_mail_limits from public,anon,authenticated;

create function public.studio_member_mail(p_digest text,p_email text,p_source text,p_reset boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  recipient_hash text := encode(sha256(convert_to(lower(p_email),'UTF8')),'hex');
  account uuid;
  active boolean;
begin
  if not exists (select 1 from studio_private.member_mail_server where digest=p_digest)
    or p_source is null or p_source !~ '^[a-f0-9]{64}$' then return 'denied'; end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_member_mail',0));
  delete from studio_private.member_mail_limits where sent_at<now()-interval '1 hour';
  if (select count(*) from studio_private.member_mail_limits)>=60
    or (select count(*) from studio_private.member_mail_limits where source=p_source)>=12
    or (select count(*) from studio_private.member_mail_limits where recipient=recipient_hash)>=4
    or exists(select 1 from studio_private.member_mail_limits where recipient=recipient_hash
      and sent_at>now()-interval '1 minute') then return 'skip'; end if;
  insert into studio_private.member_mail_limits(recipient,source) values (recipient_hash,p_source);
  select id,email_confirmed_at is not null into account,active from auth.users
    where lower(email)=lower(p_email) limit 1;
  if exists(select 1 from studio_private.contact_admins where user_id=account) then return 'skip'; end if;
  if active then
    if not p_reset then return 'skip'; end if;
    return 'recovery';
  end if;
  if p_reset then return 'skip'; end if;
  return 'invite';
end;
$$;
revoke all on function public.studio_member_mail from public,anon,authenticated;
grant execute on function public.studio_member_mail to service_role;
