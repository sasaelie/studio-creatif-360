-- Base de test locale jetable uniquement, après members.sql et member-circle.sql.
begin;
set local plpgsql.check_asserts = on;
insert into auth.users(id,email,email_confirmed_at)
select ('01000000-0000-4000-8000-00000000000' || n)::uuid, 'cercle' || n || '@example.test',now()
from generate_series(1,4) as n;
insert into studio_private.contact_admins(user_id) values ('01000000-0000-4000-8000-000000000004');
insert into studio_private.members(scope,user_id,first_name,last_name)
select 'preview',id,'Test','Privé' from auth.users where email in
  ('cercle1@example.test','cercle2@example.test','cercle3@example.test');
insert into studio_classes.workshops(id,scope,title,audience,starts_at,minutes,capacity,price_cents)
values ('02000000-0000-4000-8000-000000000001','preview','Groupe du mardi','adultes',now(),60,3,2000);
insert into studio_classes.registrations(workshop_id,request_id,first_name,last_name,email,phone,payment,member_id)
select '02000000-0000-4000-8000-000000000001',gen_random_uuid(),'Test','Privé',email,'',
  case when email='cercle3@example.test' then 'virement' else 'sur_place' end,id
from auth.users where email in ('cercle1@example.test','cercle2@example.test','cercle3@example.test');

set local role authenticated;
do $$
declare
  author_id text := '01000000-0000-4000-8000-000000000001';
  friend_id text := '01000000-0000-4000-8000-000000000002';
  pending_id text := '01000000-0000-4000-8000-000000000003';
  team_id text := '01000000-0000-4000-8000-000000000004';
  group_id uuid := '02000000-0000-4000-8000-000000000001';
  -- Enveloppe fictive du binaire. Les pixels sont contrôlés par Sharp.
  image text := encode(decode('ffd8ff'||repeat('00',32)||'ffd9','hex'),'base64');
  post_id uuid;
  note_id uuid;
  feed jsonb;
begin
  assert not has_table_privilege('authenticated','studio_private.creations','select');
  assert not has_function_privilege('anon','public.studio_circle_photo(text,uuid)','execute');
  assert public.studio_circle_feed('preview','galerie',1,null) is null;
  perform set_config('request.jwt.claim.sub',author_id,true);
  assert public.studio_circle_feed('preview','moderation',1,null) is null;
  assert public.studio_circle_change('preview','create',null,'Photo',null,null,false)='invalid';
  assert public.studio_circle_change('preview','create',null,'test@example.test',image,null,false)='invalid';
  assert public.studio_circle_change('preview','create',null,'Ouvrage',image,group_id,true)='submitted';
  feed := public.studio_circle_feed('preview','mes-creations',1,null);
  post_id := (feed->'posts'->0->>'id')::uuid;
  assert post_id is not null;
  assert public.studio_circle_photo('preview',post_id)=image;
  assert public.studio_circle_change('preview','approve',post_id,null,null,null,false)='invalid';
  perform set_config('request.jwt.claim.sub',friend_id,true);
  assert public.studio_circle_photo('preview',post_id) is null;
  assert public.studio_circle_feed('preview','groupes',1,group_id)->'posts' = '[]'::jsonb;
  perform set_config('request.jwt.claim.sub',team_id,true);
  assert public.studio_circle_feed('preview','moderation',1,null)->'posts'->0->>'id'=post_id::text;
  assert public.studio_circle_photo('preview',post_id)=image;
  assert public.studio_circle_change('preview','approve',post_id,null,null,null,false)='done';
  perform set_config('request.jwt.claim.sub',pending_id,true);
  assert public.studio_circle_photo('preview',post_id) is null;
  assert public.studio_circle_feed('preview','galerie',1,null)->'posts' = '[]'::jsonb;
  assert public.studio_circle_change('preview','create',null,'Ouvrage',image,group_id,true)='invalid';
  assert public.studio_circle_change('preview','flower',post_id,null,null,null,false)='invalid';
  perform set_config('request.jwt.claim.sub',friend_id,true);
  assert public.studio_circle_photo('preview',post_id)=image;
  assert public.studio_circle_photo('production',post_id) is null;
  assert public.studio_circle_change('preview','remove',post_id,null,null,null,false)='invalid';
  assert public.studio_circle_change('preview','flower',post_id,null,null,null,false)='done';
  assert public.studio_circle_change('preview','flower',post_id,null,null,null,false)='done';
  feed := public.studio_circle_feed('preview','defi',1,null);
  assert feed->'posts'->0->>'flowers'='1';
  assert position('@example.test' in feed::text)=0 and position(author_id in feed::text)=0;
  assert public.studio_circle_change('preview','note',post_id,'Bravo',null,null,false)='submitted';
  perform set_config('request.jwt.claim.sub',author_id,true);
  assert public.studio_circle_feed('preview','galerie',1,null)->'posts'->0->'notes'='[]'::jsonb;
  perform set_config('request.jwt.claim.sub',team_id,true);
  note_id := (public.studio_circle_feed('preview','moderation',1,null)->'posts'->0->'notes'->0->>'id')::uuid;
  assert public.studio_circle_change('preview','approve-note',note_id,null,null,null,false)='done';
  perform set_config('request.jwt.claim.sub',author_id,true);
  assert public.studio_circle_feed('preview','galerie',1,null)->'posts'->0->'notes'->0->>'body'='Bravo';
  assert public.studio_circle_change('preview','remove',post_id,null,null,null,false)='done';
  assert public.studio_circle_photo('preview',post_id) is null;
end;
$$;
rollback;
