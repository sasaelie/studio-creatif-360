-- Uniquement dans une base locale jetable, après les migrations du Studio.
-- Même administrateur fictif et même planning vide que dans tests/workshops.sql.
begin;
update studio_private.paypal_settings set handle = 'AtelierTest' where scope = 'preview';
set local plpgsql.check_asserts = on;
set local time zone 'UTC';
set local role authenticated;

do $$
declare
  day_one date := (now() at time zone 'Europe/Brussels')::date + 2;
  starts text := to_char(day_one,'YYYY-MM-DD') || 'T10:00';
  methods text[] := array['virement','paypal'];
  sessions jsonb;
  slot uuid;
begin
  assert not has_function_privilege('anon','public.studio_create_series(text,text,text,text,int,int,int,int,boolean,text[])','execute');
  assert not has_function_privilege('anon','public.studio_mark_paid(text,uuid,uuid)','execute');
  assert not has_function_privilege('anon','studio_classes.mark_paid(text,uuid,uuid)','execute');
  assert not has_table_privilege('anon','studio_classes.registrations','select');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,1,false,methods);
    raise exception 'Création sans autorisation';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.studio_mark_paid('preview',gen_random_uuid(),gen_random_uuid());
    raise exception 'Paiement sans autorisation';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,0,false,methods) = 'invalid';
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,53,false,methods) = 'invalid';
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,1,null,methods) = 'invalid';
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,2,false,null) = 'invalid';
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,2,false,'{}') = 'invalid';
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,2,false,'{cb}') = 'invalid';
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,2,false,'{paypal,paypal}') = 'invalid';
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,2,false,'{paypal,NULL}') = 'invalid';
  assert public.studio_create_series('preview','Cours','adultes',
    to_char(day_one+10,'YYYY-MM-DD') || 'T10:00',90,3,3000,52,false,methods) = 'invalid';
  assert public.studio_admin_workshops('preview') = '[]'::jsonb;

  -- Un seul conflit, sur la dernière occurrence, empêche toute la publication.
  assert public.studio_create_workshop('preview','Patron','adultes',
    to_char(day_one+14,'YYYY-MM-DD') || 'T11:00',60,3,3000) = 'created';
  assert public.studio_create_series('preview','Cours','adultes',starts,90,3,3000,3,false,methods) = 'conflict';
  assert jsonb_array_length(public.studio_admin_workshops('preview')) = 1;
  assert public.studio_workshops('preview')->0->'payments' = '["sur_place"]'::jsonb;

  -- Les deux changements d’heure ne doivent pas déplacer les cours de 10 h.
  assert public.studio_create_series('production','Cours','adultes',starts,90,3,3000,52,false,methods) = 'created';
  sessions := public.studio_workshops('production');
  assert jsonb_array_length(sessions) = 52;
  for i in 0..51 loop
    assert (sessions->i->>'starts_at')::timestamptz at time zone 'Europe/Brussels'
      = (day_one + i*7) + time '10:00';
    assert sessions->i->>'series_id' = sessions->0->>'series_id';
    assert sessions->i->'payments' = to_jsonb(methods);
  end loop;

  assert public.studio_create_series('preview','Cours','adultes',starts,90,1,3000,2,true,methods) = 'created';
  assert jsonb_array_length(public.studio_workshops('preview')) = 1;
  sessions := public.studio_admin_workshops('preview');
  assert jsonb_array_length(sessions) = 3;
  assert sessions->0->>'series_id' = sessions->1->>'series_id';
  assert sessions->0->>'series_id' <> sessions->2->>'series_id';
  assert sessions->0->'payments' = to_jsonb(methods);
  slot := (sessions->0->>'id')::uuid;
  assert public.studio_reserve_with_payment('preview',slot,gen_random_uuid(),
    'Lou','Test','lou@example.test','',null,false,true,false,'paypal') = 'closed';
  assert public.studio_manage_workshop('preview',slot,'open',null) = 'updated';
  assert jsonb_array_length(public.studio_workshops('preview')) = 2;
  assert public.studio_admin_workshops('preview')->1->>'closed' = 'true';
end;
$$;

set local role anon;
do $$
declare
  slot uuid := (public.studio_workshops('preview')->0->>'id')::uuid;
  request uuid := gen_random_uuid();
  ticket jsonb;
begin
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('test.request',request::text,true);
  assert public.studio_reserve('preview',slot,request,
    'Lou','Test','lou@example.test','',null,false,true,false) = 'invalid';
  assert public.studio_reserve_with_payment('preview',slot,request,
    'Lou','Test','lou@example.test','',null,false,true,false,null) = 'invalid';
  assert public.studio_reserve_with_payment('preview',slot,request,
    'Lou','Test','lou@example.test','123',null,false,true,false,'paypal') = 'invalid';
  for i in 1..2 loop
    assert public.studio_reserve_with_payment('preview',slot,request,
      'Lou','Test','lou@example.test','',null,false,true,false,'virement') = 'booked';
  end loop;
  assert public.studio_reserve_with_payment('preview',slot,request,
    'Lou','Test','lou@example.test','',null,false,true,false,'paypal') = 'invalid';
  assert public.studio_reserve_with_payment('preview',slot,gen_random_uuid(),
    'Isa','Test','isa@example.test','',null,false,true,false,'paypal') = 'full';
  assert public.studio_workshops('preview')->0->>'remaining' = '0';
  assert position(request::text in public.studio_workshops('preview')::text) = 0;
  assert not (public.studio_workshops('preview')->0 ? 'reference');
  assert public.studio_ticket('production',request) is null;
  assert public.studio_ticket('preview',gen_random_uuid()) is null;
  ticket := public.studio_ticket('preview',request);
  assert ticket = jsonb_build_object('title','Cours','audience','adultes','minutes',90,'price_cents',3000,
    'starts_at',public.studio_workshops('preview')->0->'starts_at','payment','virement','paid',false);
end;
$$;

set local role authenticated;
do $$
declare
  request uuid := current_setting('test.request')::uuid;
  sessions jsonb;
  slot uuid;
  other_slot uuid;
  booking uuid;
begin
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  sessions := public.studio_admin_workshops('preview');
  assert position(request::text in sessions::text) = 0;
  slot := (sessions->0->>'id')::uuid;
  other_slot := (sessions->1->>'id')::uuid;
  booking := (sessions->0->'bookings'->0->>'id')::uuid;
  assert sessions->0->'bookings'->0 @> '{"payment":"virement","paid":false,"phone":""}'::jsonb;
  assert sessions->0->'bookings'->0->>'reference' = 'SC-' || upper(left(request::text,8));
  assert public.studio_manage_workshop('preview',other_slot,'open',null) = 'updated';
  assert public.studio_reserve_with_payment('preview',other_slot,request,
    'Lou','Test','lou@example.test','',null,false,true,false,'virement') = 'invalid';
  assert public.studio_mark_paid('production',slot,booking) = 'invalid';
  assert public.studio_mark_paid('preview',other_slot,booking) = 'invalid';
  assert public.studio_ticket('preview',request)->>'paid' = 'false';
  for i in 1..2 loop
    assert public.studio_mark_paid('preview',slot,booking) = 'updated';
  end loop;
  assert public.studio_admin_workshops('preview')->0->'bookings'->0->>'paid' = 'true';
  assert public.studio_manage_workshop('preview',slot,'close',null) = 'updated';
  assert public.studio_ticket('preview',request)->>'paid' = 'true';
  assert public.studio_manage_workshop('preview',slot,'release',booking) = 'updated';
  assert public.studio_ticket('preview',request) is null;
  assert public.studio_mark_paid('preview',slot,booking) = 'invalid';
  assert public.studio_manage_workshop('preview',slot,'open',null) = 'updated';
  assert public.studio_workshops('preview')->0->>'remaining' = '1';
  request := gen_random_uuid();
  assert public.studio_reserve_with_payment('preview',slot,request,
    'Isa','Test','isa@example.test',null,null,false,true,false,'paypal') = 'booked';
  assert public.studio_ticket('preview',request) @> '{"payment":"paypal","paid":false}'::jsonb;

  -- Un ancien client peut encore réserver sur place, même sans téléphone.
  slot := (sessions->2->>'id')::uuid;
  request := gen_random_uuid();
  assert public.studio_reserve('preview',slot,request,
    'Mia','Test','mia@example.test','',null,false,true,false) = 'booked';
  assert public.studio_ticket('preview',request) @> '{"payment":"sur_place","paid":false}'::jsonb;
  request := '00000000-0000-1000-8000-000000000001';
  assert public.studio_reserve('preview',slot,request,
    'Noa','Test','noa@example.test','',null,false,true,false) = 'booked';
  assert public.studio_ticket('preview',request) is null;
end;
$$;
rollback;
