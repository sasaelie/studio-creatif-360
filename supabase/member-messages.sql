-- Après members.sql. Un fil appartient à un membre et au Studio.
-- L’équipe partage l’état de lecture. Aucun envoi de membre à membre.
create table studio_private.messages (
  id bigint generated always as identity primary key,
  scope text not null,
  member_id uuid not null,
  foreign key (scope, member_id) references studio_private.members(scope, user_id) on delete cascade,
  from_team boolean not null,
  request_id uuid not null,
  unique (scope, member_id, from_team, request_id),
  sent_at timestamptz not null default now(),
  opened boolean not null default false,
  body text not null check (char_length(body) <= 2000),
  photo bytea check (octet_length(photo) between 32 and 180000
    and substr(photo,1,3) = decode('ffd8ff','hex')
    and substr(photo,octet_length(photo)-1,2) = decode('ffd9','hex')),
  check (body ~ '[^[:space:]]' or photo is not null)
);
alter table studio_private.messages enable row level security;
revoke all on studio_private.messages from public, anon, authenticated;
create index studio_messages_thread on studio_private.messages(scope, member_id, id desc);
create index studio_messages_unread on studio_private.messages(scope, from_team, member_id) where not opened;

-- Côté membre, la seule destination permise est son propre fil avec l’équipe.
-- Côté équipe, le membre doit déjà avoir écrit au Studio.
create function studio_private.message_owner(p_scope text, p_member uuid)
returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if p_member is null then return studio_private.member_id(p_scope); end if;
  if public.studio_is_contact_admin() and exists (
    select 1 from studio_private.messages where scope = p_scope and member_id = p_member
  ) then return p_member; end if;
  return null;
end;
$$;

create function studio_private.send_message(p_scope text, p_member uuid, p_request uuid, p_body text, p_photo text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := studio_private.message_owner(p_scope,p_member);
  team boolean := p_member is not null;
  image bytea;
begin
  if owner_id is null or p_request is null or p_body is null or char_length(p_body) > 2000
    or (p_body !~ '[^[:space:]]' and p_photo is null) then return 'invalid'; end if;
  if p_photo is not null then
    if octet_length(p_photo) not between 44 and 240000 or octet_length(p_photo) % 4 <> 0 or
       p_photo collate "C" !~ '^/9j/[A-Za-z0-9+/]+={0,2}$' then return 'invalid'; end if;
    image := decode(p_photo,'base64');
    if substr(image,octet_length(image)-1,2) <> decode('ffd9','hex') then return 'invalid'; end if;
  end if;
  -- Sérialiser les envois du même fil pour les doubles clics et les quotas.
  perform 1 from studio_private.members where scope = p_scope and user_id = owner_id for update;
  if not found then return 'invalid'; end if;
  if exists (select 1 from studio_private.messages where scope = p_scope and member_id = owner_id
    and from_team = team and request_id = p_request) then return 'sent'; end if;
  if (select count(*) from studio_private.messages where scope = p_scope and member_id = owner_id
    and from_team = team and sent_at > now() - interval '1 minute') >= 20 then return 'wait'; end if;
  if image is not null and (select count(*) from studio_private.messages where scope = p_scope and member_id = owner_id
    and from_team = team and sent_at > now() - interval '24 hours' and photo is not null) >= 30 then return 'quota'; end if;
  insert into studio_private.messages(scope,member_id,from_team,request_id,body,photo)
    values (p_scope,owner_id,team,p_request,p_body,image);
  return 'sent';
end;
$$;

-- Un message de plus pour indiquer la présence d’une page antérieure.
create function studio_private.message_thread(p_scope text, p_member uuid, p_before bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  owner_id uuid := studio_private.message_owner(p_scope,p_member);
begin
  if owner_id is null then return null; end if;
  return (select jsonb_build_object(
    'name', m.first_name || ' ' || m.last_name,
    'email', u.email,
    'items', (select coalesce(jsonb_agg(to_jsonb(row_data) order by row_data.id desc),'[]'::jsonb) from (
      select id, from_team, sent_at, body, photo is not null as photo, not opened and from_team = (p_member is null) as unread
      from studio_private.messages where scope = p_scope and member_id = owner_id
        and (p_before is null or id < p_before) order by id desc limit 21
    ) row_data)
  ) from studio_private.members m join auth.users u on u.id = m.user_id
    where m.scope = p_scope and m.user_id = owner_id);
end;
$$;

create function studio_private.message_inbox(p_scope text, p_before bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.studio_is_contact_admin() then return null; end if;
  return (select coalesce(jsonb_agg(to_jsonb(item) order by item.id desc),'[]'::jsonb) from (
    select t.id, t.member_id, t.unread, m.first_name || ' ' || m.last_name as name, u.email,
      last_item.sent_at, left(last_item.body,96) as body, last_item.photo is not null as photo
    from (
      select member_id, max(id) as id, count(*) filter (where not opened and not from_team) as unread
      from studio_private.messages where scope = p_scope group by member_id
      having p_before is null or max(id) < p_before order by max(id) desc limit 21
    ) t join studio_private.members m on m.scope = p_scope and m.user_id = t.member_id
      join auth.users u on u.id = m.user_id
      join studio_private.messages last_item on last_item.id = t.id
  ) item);
end;
$$;

create function studio_private.message_unread(p_scope text, p_team boolean)
returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from studio_private.messages where scope = p_scope and not opened and from_team <> p_team
    and case when p_team then public.studio_is_contact_admin()
      else member_id = (select studio_private.member_id(p_scope)) end;
$$;

-- Le client confirme uniquement les messages reçus sur la page affichée.
create function studio_private.message_seen(p_scope text, p_member uuid, p_ids bigint[])
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := studio_private.message_owner(p_scope,p_member);
begin
  if owner_id is null or cardinality(p_ids) not between 1 and 20 then return false; end if;
  update studio_private.messages set opened = true where scope = p_scope and member_id = owner_id
    and not opened and from_team = (p_member is null) and id = any(p_ids);
  return true;
end;
$$;

create function studio_private.message_photo(p_scope text, p_team boolean, p_id bigint)
returns text language sql stable security definer set search_path = '' as $$
  select replace(encode(photo,'base64'),chr(10),'') from studio_private.messages
    where scope = p_scope and id = p_id and photo is not null and case
      when p_team then public.studio_is_contact_admin()
      else member_id = (select studio_private.member_id(p_scope)) end;
$$;

create function public.studio_send_message(p_scope text, p_member uuid, p_request uuid, p_body text, p_photo text)
returns text language sql security invoker set search_path = '' as $$
  select studio_private.send_message(p_scope,p_member,p_request,p_body,p_photo);
$$;
create function public.studio_message_thread(p_scope text, p_member uuid, p_before bigint)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_private.message_thread(p_scope,p_member,p_before);
$$;
create function public.studio_message_inbox(p_scope text, p_before bigint)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_private.message_inbox(p_scope,p_before);
$$;
create function public.studio_message_unread(p_scope text, p_team boolean)
returns bigint language sql stable security invoker set search_path = '' as $$
  select studio_private.message_unread(p_scope,p_team);
$$;
create function public.studio_message_seen(p_scope text, p_member uuid, p_ids bigint[])
returns boolean language sql security invoker set search_path = '' as $$
  select studio_private.message_seen(p_scope,p_member,p_ids);
$$;
create function public.studio_message_photo(p_scope text, p_team boolean, p_id bigint)
returns text language sql stable security invoker set search_path = '' as $$
  select studio_private.message_photo(p_scope,p_team,p_id);
$$;

revoke all on function studio_private.message_owner,
  studio_private.send_message, public.studio_send_message,
  studio_private.message_thread, public.studio_message_thread,
  studio_private.message_inbox, public.studio_message_inbox,
  studio_private.message_unread, public.studio_message_unread,
  studio_private.message_seen, public.studio_message_seen,
  studio_private.message_photo, public.studio_message_photo from public, anon, authenticated;
grant execute on function studio_private.send_message, public.studio_send_message,
  studio_private.message_thread, public.studio_message_thread,
  studio_private.message_inbox, public.studio_message_inbox,
  studio_private.message_unread, public.studio_message_unread,
  studio_private.message_seen, public.studio_message_seen,
  studio_private.message_photo, public.studio_message_photo to authenticated;
