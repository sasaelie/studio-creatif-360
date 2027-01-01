-- Base de test locale vide, après les migrations des comptes et des messages.
begin;
set local plpgsql.check_asserts = on;
insert into auth.users(id,email,email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000910','membre-a@example.test',now()),
  ('00000000-0000-4000-8000-000000000911','membre-b@example.test',now()),
  ('00000000-0000-4000-8000-000000000912','equipe@example.test',now());
insert into studio_private.contact_admins(user_id) values ('00000000-0000-4000-8000-000000000912');
set local role authenticated;
do $$
declare
  a uuid := '00000000-0000-4000-8000-000000000910';
  b uuid := '00000000-0000-4000-8000-000000000911';
  team uuid := '00000000-0000-4000-8000-000000000912';
  request uuid := gen_random_uuid();
  photo text := encode(decode('ffd8ff'||repeat('00',32)||'ffd9','hex'),'base64');
  photo_id bigint;
  answer_id bigint;
  thread jsonb;
begin
  assert not has_table_privilege('authenticated','studio_private.messages','select');
  assert not has_function_privilege('anon','public.studio_send_message(text,uuid,uuid,text,text)','execute');
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert public.studio_save_member('preview','Camille','Exemple',true);
  assert public.studio_send_message('preview',null,request,'  ',null)='invalid';
  assert public.studio_send_message('preview',null,request,'Message sans photo', 'refus')='invalid';
  assert public.studio_send_message('preview',null,request,repeat('a',2001),null)='invalid';
  assert public.studio_send_message('preview',null,request,'Ma première couture',photo)='sent';
  assert public.studio_send_message('preview',null,request,'Ma première couture',photo)='sent';
  thread := public.studio_message_thread('preview',null,null);
  assert jsonb_array_length(thread->'items')=1;
  photo_id := (thread->'items'->0->>'id')::bigint;
  assert public.studio_message_photo('preview',false,photo_id)=photo;
  assert public.studio_message_photo('production',false,photo_id) is null;
  assert public.studio_message_unread('preview',false)=0;

  perform set_config('request.jwt.claim.sub',b::text,true);
  assert public.studio_save_member('preview','Lou','Test',true);
  assert public.studio_message_inbox('preview',null) is null;
  assert public.studio_message_thread('preview',a,null) is null;
  assert jsonb_array_length(public.studio_message_thread('preview',null,null)->'items')=0;
  assert public.studio_message_photo('preview',false,photo_id) is null;
  assert public.studio_message_photo('preview',true,photo_id) is null;
  assert public.studio_send_message('preview',a,gen_random_uuid(),'Entre membres',null)='invalid';
  assert not public.studio_message_seen('preview',a,array[photo_id]);

  perform set_config('request.jwt.claim.sub',team::text,true);
  assert public.studio_message_unread('preview',true)=1;
  assert public.studio_message_inbox('preview',null)->0->>'member_id'=a::text;
  assert public.studio_message_photo('preview',true,photo_id)=photo;
  assert public.studio_message_seen('preview',a,array[photo_id]);
  assert public.studio_message_unread('preview',true)=0;
  assert public.studio_send_message('preview',b,gen_random_uuid(),'Fil non ouvert',null)='invalid';
  assert public.studio_send_message('preview',a,gen_random_uuid(),'Une réussite !',null)='sent';
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert public.studio_message_unread('preview',false)=1;
  thread := public.studio_message_thread('preview',null,null);
  answer_id := (thread->'items'->0->>'id')::bigint;
  assert thread->'items'->0->>'body'='Une réussite !';
  assert public.studio_message_seen('preview',null,array[answer_id]);
  assert public.studio_message_unread('preview',false)=0;
  assert jsonb_array_length(public.studio_message_thread('preview',null,answer_id)->'items')=1;
  for i in 1..19 loop
    assert public.studio_send_message('preview',null,gen_random_uuid(),'Suite',null)='sent';
  end loop;
  assert public.studio_send_message('preview',null,gen_random_uuid(),'Suite',null)='wait';
  assert jsonb_array_length(public.studio_message_thread('preview',null,null)->'items')=21;
end;
$$;
rollback;
