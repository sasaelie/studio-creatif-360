-- Uniquement sur une base de test locale jetable après member-access.sql.
begin;
set local plpgsql.check_asserts=on;
insert into auth.users(id,email,email_confirmed_at) values
  ('af000000-0000-4000-8000-000000000001','eleve@example.test',now()),
  ('af000000-0000-4000-8000-000000000002','organisateur@example.test',now());
insert into studio_private.contact_admins(user_id) values ('af000000-0000-4000-8000-000000000002');
insert into studio_classes.workshops(id,scope,title,audience,starts_at,minutes,capacity,price_cents) values
  ('af000000-0000-4000-8000-000000000011','preview','Dessin','adultes',now()+interval '10 days',90,5,1200),
  ('af000000-0000-4000-8000-000000000012','preview','Couture','adultes',now()+interval '11 days',90,5,1200);
set local role authenticated;
do $$
declare
  student uuid := 'af000000-0000-4000-8000-000000000001';
  organizer uuid := 'af000000-0000-4000-8000-000000000002';
  drawing uuid := 'af000000-0000-4000-8000-000000000011';
  sewing uuid := 'af000000-0000-4000-8000-000000000012';
  request uuid := gen_random_uuid();
  photo text := encode(decode('ffd8ff'||repeat('00',32)||'ffd9','hex'),'base64');
  message_id bigint;
  student_post uuid;
  own_post uuid;
  reply_id uuid;
begin
  assert not has_table_privilege('authenticated','studio_private.contact_admins','insert');
  assert not has_function_privilege('anon','public.studio_circle_change(text,text,uuid,text,text,uuid,boolean,boolean)','execute');
  assert not has_function_privilege('anon','public.studio_circle_photo(text,uuid,boolean)','execute');

  perform set_config('request.jwt.claim.sub',student::text,true);
  assert public.studio_save_member('preview','Lou','Élève',true);
  assert not public.studio_is_contact_admin();
  assert public.studio_reserve_with_payment('preview',drawing,request,'Lou','Élève','eleve@example.test','',
    null,false,true,false,'sur_place')='booked';
  assert public.studio_send_message('preview',null,gen_random_uuid(),'Mon projet de dessin',photo)='sent';
  message_id := (public.studio_message_thread('preview',null,null)->'items'->0->>'id')::bigint;
  assert public.studio_circle_change('preview','create',null,'Un croquis',photo,drawing,false,false)='submitted';
  student_post := (public.studio_circle_feed('preview','mes-creations',1,null)->'posts'->0->>'id')::uuid;
  assert student_post is not null;
  assert public.studio_circle_change('preview','approve',student_post,null,null,null,false,true)='invalid';
  assert public.studio_circle_photo('preview',student_post,true) is null;
  assert public.studio_circle_photo('preview',student_post,false)=photo;

  perform set_config('request.jwt.claim.sub',organizer::text,true);
  assert public.studio_is_contact_admin();
  assert public.studio_member_profile('preview') is null;
  assert public.studio_message_inbox('preview',null)->0->>'member_id'=student::text;
  assert public.studio_circle_photo('preview',student_post,true)=photo;
  assert public.studio_circle_photo('preview',student_post,false) is null;
  assert public.studio_save_member('preview','Camille','Studio',true);
  assert public.studio_member_profile('preview')->>'id'=organizer::text;
  assert public.studio_member_profile('production') is null;
  assert public.studio_member_bookings('preview')='[]'::jsonb;
  assert not public.studio_claim_registration('preview',request);
  assert public.studio_reserve_with_payment('preview',sewing,gen_random_uuid(),'Camille','Studio',
    'organisateur@example.test','',null,false,true,false,'sur_place')='booked';
  assert jsonb_array_length(public.studio_member_bookings('preview'))=1;
  assert public.studio_member_bookings('preview')->0->>'title'='Couture';

  -- Messages et états de lecture indépendants selon la vue.
  assert public.studio_message_unread('preview',true)=1;
  assert public.studio_message_unread('preview',false)=0;
  assert public.studio_message_photo('preview',false,message_id) is null;
  assert public.studio_message_photo('preview',true,message_id)=photo;
  assert public.studio_message_thread('preview',null,null)->'items'='[]'::jsonb;
  assert public.studio_send_message('preview',null,gen_random_uuid(),'Ma pochette',null)='sent';
  assert public.studio_message_thread('preview',null,null)->'items'->0->>'from_team'='false';
  assert public.studio_send_message('preview',student,gen_random_uuid(),'Merci pour le dessin',null)='sent';

  -- Les droits de modération ne valent pas inscription aux groupes.
  assert public.studio_circle_feed('preview','moderation',1,null)->'posts'->0->>'id'=student_post::text;
  assert public.studio_circle_feed('preview','galerie',1,null)->'posts'='[]'::jsonb;
  assert public.studio_circle_photo('preview',student_post,false) is null;
  assert public.studio_circle_change('preview','approve',student_post,null,null,null,false,false)='invalid';
  assert public.studio_circle_change('preview','remove',student_post,null,null,null,false,false)='invalid';
  assert public.studio_circle_change('preview','approve',student_post,null,null,null,false,true)='done';
  assert public.studio_circle_photo('preview',student_post,false) is null;
  assert public.studio_circle_photo('preview',student_post,true)=photo;
  assert public.studio_circle_feed('preview','groupes',1,drawing)->'posts'='[]'::jsonb;
  assert public.studio_circle_change('preview','create',null,'Hors groupe',photo,drawing,false,false)='invalid';
  assert public.studio_circle_change('preview','create',null,'Ma pochette',photo,null,false,false)='submitted';
  own_post := (public.studio_circle_feed('preview','mes-creations',1,null)->'posts'->0->>'id')::uuid;
  assert public.studio_circle_photo('preview',own_post,false)=photo;
  assert public.studio_circle_change('preview','approve',own_post,null,null,null,false,true)='done';

  perform set_config('request.jwt.claim.sub',student::text,true);
  assert public.studio_message_unread('preview',false)=1;
  assert public.studio_message_inbox('preview',null) is null;
  assert public.studio_member_bookings('preview')->0->>'title'='Dessin';
  assert public.studio_circle_change('preview','note',own_post,'Bravo',null,null,false,false)='submitted';
  perform set_config('request.jwt.claim.sub',organizer::text,true);
  reply_id := (public.studio_circle_feed('preview','moderation',1,null)->'posts'->0->'notes'->0->>'id')::uuid;
  assert reply_id is not null;
  assert public.studio_circle_feed('preview','mes-creations',1,null)->'posts'->0->'notes'='[]'::jsonb;
  assert public.studio_circle_change('preview','remove-note',reply_id,null,null,null,false,false)='invalid';
  assert public.studio_circle_change('preview','remove-note',reply_id,null,null,null,false,true)='done';
  assert public.studio_circle_change('preview','remove',own_post,null,null,null,false,false)='done';
end;
$$;
reset role;
delete from studio_private.contact_admins where user_id='af000000-0000-4000-8000-000000000002';
set local role authenticated;
do $$
begin
  -- Retirer le mandat d’organisateur ne détruit pas les données du membre.
  perform set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
  assert not public.studio_is_contact_admin();
  assert public.studio_message_inbox('preview',null) is null;
  assert public.studio_circle_feed('preview','moderation',1,null) is null;
  assert public.studio_member_profile('preview')->>'first'='Camille';
  assert public.studio_member_bookings('preview')->0->>'title'='Couture';
end;
$$;
rollback;
