-- Après les comptes membres. Une création de groupe reste liée à une seule
-- séance, même si d’autres cours portent le même nom. Pas de profil public.
create table studio_private.creations (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  author uuid not null,
  foreign key (scope, author) references studio_private.members(scope, user_id) on delete cascade,
  workshop_id uuid references studio_classes.workshops(id) on delete cascade,
  body text not null check (length(body) between 2 and 500),
  photo bytea not null check (octet_length(photo) between 32 and 180000
    and substr(photo,1,3) = decode('ffd8ff','hex')
    and substr(photo,octet_length(photo)-1,2) = decode('ffd9','hex')),
  challenge text,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create index creations_feed on studio_private.creations(scope,created_at desc);
create index creations_owner on studio_private.creations(scope,author,created_at desc);
create index creations_group on studio_private.creations(workshop_id);

create table studio_private.creation_notes (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null references studio_private.creations(id) on delete cascade,
  scope text not null,
  author uuid not null,
  foreign key (scope,author) references studio_private.members(scope,user_id) on delete cascade,
  body text not null check (length(body) between 2 and 350),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create index creation_notes_post on studio_private.creation_notes(creation_id,created_at);
create index creation_notes_author on studio_private.creation_notes(scope,author,created_at desc);

create table studio_private.creation_flowers (
  creation_id uuid not null references studio_private.creations(id) on delete cascade,
  scope text not null,
  author uuid not null,
  foreign key (scope,author) references studio_private.members(scope,user_id) on delete cascade,
  primary key (creation_id,author)
);
create index creation_flowers_author on studio_private.creation_flowers(scope,author);
alter table studio_private.creations enable row level security;
alter table studio_private.creation_notes enable row level security;
alter table studio_private.creation_flowers enable row level security;
revoke all on studio_private.creations, studio_private.creation_notes, studio_private.creation_flowers
  from public, anon, authenticated;

-- Même condition pour le fil, la photo, les commentaires et les encouragements.
create function studio_private.circle_groups(p_scope text, p_member uuid)
returns table(id uuid,title text,starts_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select distinct w.id,w.title,w.starts_at
  from studio_classes.registrations r join studio_classes.workshops w on w.id=r.workshop_id
  where w.scope=p_scope and r.member_id=p_member and w.audience='adultes'
    and (r.paid or r.payment='sur_place' or w.price_cents=0);
$$;

create function studio_private.circle_alias(p_author uuid)
returns text language sql immutable security invoker set search_path = '' as $$
  select (array['Pivoine','Mimosa','Iris','Dahlia','Violette','Lilas','Anémone','Jasmin'])
    [1+(get_byte(uuid_send(p_author),0)%8)] || ' ' || lpad((abs(hashtext(p_author::text)::bigint)%10000)::text,4,'0');
$$;
revoke all on function studio_private.circle_groups(text,uuid), studio_private.circle_alias(uuid)
  from public, anon, authenticated;

create function studio_private.circle_feed(p_scope text,p_view text,p_page integer,p_group uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  member uuid := studio_private.member_id(p_scope);
  team boolean := p_view in ('moderation','publiees') and public.studio_is_contact_admin();
  month_key text := to_char(now() at time zone 'Europe/Brussels','YYYY-MM');
begin
  if auth.uid() is null or coalesce(p_scope,'') not in ('production','preview')
    or coalesce(p_page,0) not between 1 and 10000
    or not (coalesce(team,false) or (member is not null and coalesce(p_view,'') in
        ('galerie','mes-creations','groupes','defi'))) then return null; end if;
  return (
    with groups as materialized (select * from studio_private.circle_groups(p_scope,member)),
    items as (
      select c.id,c.body,c.published,c.created_at,c.challenge,c.author,w.title,w.starts_at
      from studio_private.creations c left join studio_classes.workshops w on w.id=c.workshop_id
      where c.scope=p_scope and case
        when team and p_view='moderation' then not c.published or exists (
          select 1 from studio_private.creation_notes n where n.creation_id=c.id and not n.published)
        when team then c.published
        when p_view='mes-creations' then c.author=member
        else c.published and (c.workshop_id is null or c.workshop_id in (select id from groups))
          and (p_view<>'groupes' or (c.workshop_id is not null and (p_group is null or c.workshop_id=p_group)))
          and (p_view<>'defi' or c.challenge=month_key)
        end
      order by c.created_at desc,c.id limit 7 offset ((p_page-1)*6)
    )
    select jsonb_build_object(
      'groups',case when team then '[]'::jsonb else coalesce((select jsonb_agg(g order by g.starts_at desc) from groups g),'[]'::jsonb) end,
      'month',month_key,'more',(select count(*)>6 from items),
      'posts',coalesce((select jsonb_agg(jsonb_build_object(
        'id',i.id,'body',i.body,'created',i.created_at,'published',i.published,'challenge',i.challenge,
        'title',i.title,'starts_at',i.starts_at,
        'author',studio_private.circle_alias(i.author),'mine',i.author is not distinct from member,
        'flowers',(select count(*) from studio_private.creation_flowers f where f.creation_id=i.id),
        'encouraged',exists(select 1 from studio_private.creation_flowers f where f.creation_id=i.id and f.author=member),
        'notes',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'author',studio_private.circle_alias(n.author),
          'body',n.body,'mine',n.author is not distinct from member,'published',n.published) order by n.created_at)
          from studio_private.creation_notes n where n.creation_id=i.id and (team or n.published or n.author=member)),
          '[]'::jsonb)) order by i.created_at desc,i.id)
        from (select * from items order by created_at desc,id limit 6) i),'[]'::jsonb)
    )
  );
end;
$$;

create function studio_private.circle_photo(p_scope text,p_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  with viewer as (select studio_private.member_id(p_scope) as member)
  select replace(encode(c.photo,'base64'),E'\n','') from studio_private.creations c cross join viewer v
  where c.id=p_id and c.scope=p_scope and auth.uid() is not null and (
    public.studio_is_contact_admin() or c.author=v.member or
    (v.member is not null and c.published and (c.workshop_id is null or
      c.workshop_id in (select g.id from studio_private.circle_groups(p_scope,v.member) g))));
$$;

create function studio_private.circle_change(p_scope text,p_command text,p_id uuid,p_body text,
  p_photo text,p_group uuid,p_challenge boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  member uuid := studio_private.member_id(p_scope);
  team boolean := public.studio_is_contact_admin();
  item studio_private.creations%rowtype;
  image bytea;
begin
  if auth.uid() is null or (member is null and not team)
    or coalesce(p_scope,'') not in ('production','preview') then return 'invalid'; end if;

  -- Les modérateurs vérifient chaque texte et photo avant sa première diffusion.
  if team and p_command='approve' then
    update studio_private.creations set published=true where scope=p_scope and id=p_id and not published;
  elsif team and p_command='approve-note' then
    update studio_private.creation_notes set published=true where scope=p_scope and id=p_id and not published;
  elsif p_command='remove' then
    delete from studio_private.creations where scope=p_scope and id=p_id and (team or author=member);
  elsif p_command='remove-note' then
    delete from studio_private.creation_notes where scope=p_scope and id=p_id and (team or author=member);
  else
    if member is null then return 'invalid'; end if;
    perform 1 from studio_private.members where scope=p_scope and user_id=member for update;
    if not found then return 'invalid'; end if;
    p_body := btrim(p_body);
    if p_command in ('create','note') and (coalesce(length(p_body),0) not between 2 and 500
      or p_body !~ '[^[:space:]]' or p_body ~* '(@|https?://|www[.]|([0-9][ ./+-]*){8})') then return 'invalid'; end if;
    if p_command='create' then
      if p_photo is null or octet_length(p_photo) not between 44 and 240000 or octet_length(p_photo)%4<>0
        or p_photo collate "C" !~ '^/9j/[A-Za-z0-9+/]+={0,2}$'
        or (p_group is not null and p_group not in (select g.id from studio_private.circle_groups(p_scope,member) g))
        then return 'invalid'; end if;
      image := decode(p_photo,'base64');
      if substr(image,octet_length(image)-1,2) <> decode('ffd9','hex') then return 'invalid'; end if;
      if (select count(*) from studio_private.creations where scope=p_scope and author=member
        and created_at > now()-interval '1 day')>=5 then return 'limited'; end if;
      insert into studio_private.creations(scope,author,body,photo,workshop_id,challenge)
        values(p_scope,member,p_body,image,p_group,
          case when p_challenge then to_char(now() at time zone 'Europe/Brussels','YYYY-MM') end);
      return 'submitted';
    end if;
    select * into item from studio_private.creations where id=p_id and scope=p_scope and published for update;
    if not found or (item.workshop_id is not null and
      item.workshop_id not in (select g.id from studio_private.circle_groups(p_scope,member) g)) then return 'invalid'; end if;
    if p_command='note' and length(p_body)<=350 then
      if (select count(*) from studio_private.creation_notes where creation_id=p_id)>=40 or
        (select count(*) from studio_private.creation_notes where scope=p_scope and author=member
          and created_at>now()-interval '1 day')>=20 then return 'limited'; end if;
      insert into studio_private.creation_notes(scope,author,creation_id,body) values(p_scope,member,p_id,p_body);
      return 'submitted';
    elsif p_command='flower' and item.author<>member then
      insert into studio_private.creation_flowers(scope,author,creation_id) values(p_scope,member,p_id)
        on conflict do nothing;
      return 'done';
    elsif p_command='unflower' then
      delete from studio_private.creation_flowers where scope=p_scope and creation_id=p_id and author=member;
      return 'done';
    else return 'invalid'; end if;
  end if;
  return case when found then 'done' else 'invalid' end;
end;
$$;

create function public.studio_circle_feed(p_scope text,p_view text,p_page integer,p_group uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_private.circle_feed(p_scope,p_view,p_page,p_group);
$$;
create function public.studio_circle_photo(p_scope text,p_id uuid)
returns text language sql stable security invoker set search_path = '' as $$
  select studio_private.circle_photo(p_scope,p_id);
$$;
create function public.studio_circle_change(p_scope text,p_command text,p_id uuid,p_body text,
  p_photo text,p_group uuid,p_challenge boolean)
returns text language sql security invoker set search_path = '' as $$
  select studio_private.circle_change(p_scope,p_command,p_id,p_body,p_photo,p_group,p_challenge);
$$;

revoke all on function studio_private.circle_feed(text,text,integer,uuid), studio_private.circle_photo(text,uuid),
  studio_private.circle_change(text,text,uuid,text,text,uuid,boolean),
  public.studio_circle_feed(text,text,integer,uuid), public.studio_circle_photo(text,uuid),
  public.studio_circle_change(text,text,uuid,text,text,uuid,boolean) from public,anon,authenticated;
grant execute on function studio_private.circle_feed(text,text,integer,uuid), studio_private.circle_photo(text,uuid),
  studio_private.circle_change(text,text,uuid,text,text,uuid,boolean),
  public.studio_circle_feed(text,text,integer,uuid), public.studio_circle_photo(text,uuid),
  public.studio_circle_change(text,text,uuid,text,text,uuid,boolean) to authenticated;
