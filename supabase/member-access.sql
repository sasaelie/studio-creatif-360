-- Après member-circle.sql. L’adhésion et le rôle d’organisateur restent
-- indépendants. Une inscription personnelle ne modifie jamais contact_admins.
create or replace function studio_private.member_id(p_scope text) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.user_id from studio_private.members m
  join auth.users u on u.id=m.user_id
  where m.scope=p_scope and m.user_id=auth.uid() and u.email_confirmed_at is not null
    and u.email is not null
$$;

create or replace function studio_private.save_member(p_scope text,p_first text,p_last text,p_adult boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_scope not in ('production','preview') or p_scope is null or auth.uid() is null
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

-- Les appels précédents sans p_team continuent de fonctionner pendant le
-- déploiement. La nouvelle vue membre ne consulte que les images visibles
-- dans son propre Cercle, même si le compte peut aussi modérer le Studio.
create or replace function studio_private.circle_photo(p_scope text,p_id uuid,p_team boolean)
returns text language sql stable security definer set search_path = '' as $$
  with viewer as (select studio_private.member_id(p_scope) as member)
  select replace(encode(c.photo,'base64'),E'\n','') from studio_private.creations c cross join viewer v
  where c.id=p_id and c.scope=p_scope and auth.uid() is not null and case
    when p_team is true then studio_private.is_contact_admin()
    when p_team is false and v.member is not null then c.author=v.member or
      (c.published and (c.workshop_id is null or
       c.workshop_id in (select g.id from studio_private.circle_groups(p_scope,v.member) g)))
    else false end;
$$;

create or replace function studio_private.circle_change(p_scope text,p_command text,p_id uuid,p_body text,
  p_photo text,p_group uuid,p_challenge boolean,p_team boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  member uuid;
begin
  if p_team is true then
    if not studio_private.is_contact_admin() or
      coalesce(p_command,'') not in ('approve','approve-note','remove','remove-note') then return 'invalid'; end if;
  elsif p_team is false then
    member := studio_private.member_id(p_scope);
    if member is null then return 'invalid'; end if;
    -- Une suppression personnelle exige la propriété de la création ou du mot.
    if p_command='remove' then
      delete from studio_private.creations where scope=p_scope and id=p_id and author=member;
      return case when found then 'done' else 'invalid' end;
    elsif p_command='remove-note' then
      delete from studio_private.creation_notes where scope=p_scope and id=p_id and author=member;
      return case when found then 'done' else 'invalid' end;
    elsif coalesce(p_command,'') not in ('create','note','flower','unflower') then return 'invalid'; end if;
  else return 'invalid'; end if;

  -- Réutiliser les contrôles du Cercle pour les groupes, les photos et les quotas.
  return studio_private.circle_change(p_scope,p_command,p_id,p_body,p_photo,p_group,p_challenge);
end;
$$;

create or replace function public.studio_circle_photo(p_scope text,p_id uuid,p_team boolean)
returns text language sql stable security invoker set search_path = '' as $$
  select studio_private.circle_photo(p_scope,p_id,p_team);
$$;
create or replace function public.studio_circle_change(p_scope text,p_command text,p_id uuid,p_body text,
  p_photo text,p_group uuid,p_challenge boolean,p_team boolean)
returns text language sql security invoker set search_path = '' as $$
  select studio_private.circle_change(p_scope,p_command,p_id,p_body,p_photo,p_group,p_challenge,p_team);
$$;

revoke all on function studio_private.circle_photo(text,uuid,boolean),
  studio_private.circle_change(text,text,uuid,text,text,uuid,boolean,boolean),
  public.studio_circle_photo(text,uuid,boolean),
  public.studio_circle_change(text,text,uuid,text,text,uuid,boolean,boolean) from public,anon,authenticated;
grant execute on function studio_private.circle_photo(text,uuid,boolean),
  studio_private.circle_change(text,text,uuid,text,text,uuid,boolean,boolean),
  public.studio_circle_photo(text,uuid,boolean),
  public.studio_circle_change(text,text,uuid,text,text,uuid,boolean,boolean) to authenticated;
