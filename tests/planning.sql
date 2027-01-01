-- Base locale jetable uniquement, après les migrations du Studio. Même configuration que tests/series.sql.
begin;
update studio_private.paypal_settings set handle = 'AtelierTest' where scope = 'preview';
set local plpgsql.check_asserts = on;
set local time zone 'UTC';
set local role authenticated;

do $$
declare
  start_day date := (now() at time zone 'Europe/Brussels')::date + 1;
  methods text[] := array['virement','sur_place','paypal'];
  first_slot jsonb := jsonb_build_object('date',start_day,'time','15:00','minutes',120);
  second_slot jsonb := jsonb_build_object('date',start_day + 1,'time','10:15','minutes',75);
  batch jsonb;
  invalid jsonb;
  agenda jsonb;
  slot uuid;
  other uuid;
  booking uuid;
  request uuid := gen_random_uuid();
begin
  assert not has_function_privilege('anon','public.studio_create_schedule(text,text,text,int,int,boolean,text[],jsonb)','execute');
  assert not has_function_privilege('anon','public.studio_admin_ticket(text,uuid,uuid)','execute');
  assert not has_function_privilege('anon','studio_classes.admin_ticket(text,uuid,uuid)','execute');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.studio_create_schedule('preview','Test','adultes',5,3000,false,methods,jsonb_build_array(first_slot));
    raise exception 'Création sans autorisation';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.studio_admin_ticket('preview',gen_random_uuid(),gen_random_uuid());
    raise exception 'Lecture du billet sans autorisation';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);

  batch := jsonb_build_array(first_slot,second_slot);
  assert public.studio_create_schedule('preview','Test','adultes',5,3000,false,null,batch) = 'invalid';
  assert public.studio_create_schedule('preview','Test','adultes',5,3000,false,'{virement,virement}',batch) = 'invalid';
  assert public.studio_create_schedule('preview','Test','adultes',6,3000,false,methods,batch) = 'invalid';
  assert public.studio_create_schedule('preview','Test','adultes',5,3000,false,methods,'{}') = 'invalid';
  assert public.studio_create_schedule('preview','Test','adultes',5,3000,false,methods,'[]') = 'invalid';

  -- Une seule entrée invalide doit faire refuser le lot entier.
  for invalid in select value from jsonb_array_elements('[
    {"minutes":null},{"minutes":"75"},{"minutes":90.5},{"minutes":29},{"minutes":241},
    {"time":"07:59"},{"time":"21:01"},{"time":"21:00","minutes":180},
    {"date":"2027-02-29"},{"date":"2100-11-09"},{"date":"2020-05-01"}
  ]') loop
    assert public.studio_create_schedule('preview','Test','adultes',5,3000,false,methods,
      jsonb_build_array(first_slot,second_slot || invalid)) = 'invalid';
  end loop;
  assert public.studio_create_schedule('preview','Test','adultes',5,3000,true,methods,
    jsonb_build_array(first_slot,second_slot,first_slot || '{"time":"16:59"}')) = 'conflict';
  assert public.studio_admin_workshops('preview') = '[]'::jsonb;

  -- Un agenda de 52 semaines complètes garde ses horaires en Belgique.
  batch := (select jsonb_agg(first_slot || jsonb_build_object('date',start_day+i) order by i)
    from generate_series(0,363) i);
  assert public.studio_create_schedule('production','Test','adultes',5,3000,false,methods,
    batch || jsonb_build_array(first_slot)) = 'invalid';
  assert public.studio_create_schedule('production','Test','adultes',5,3000,false,methods,batch) = 'created';
  agenda := public.studio_workshops('production');
  assert jsonb_array_length(agenda) = 364;
  for i in 0..363 loop
    assert (agenda->i->>'starts_at')::timestamptz at time zone 'Europe/Brussels' = start_day+i+time '15:00';
    assert agenda->i->>'series_id' = agenda->0->>'series_id';
  end loop;

  assert public.studio_create_schedule('preview','Test','adultes',5,3000,false,methods,
    jsonb_build_array(second_slot,first_slot)) = 'created';
  agenda := public.studio_workshops('preview');
  assert jsonb_array_length(agenda) = 2;
  assert agenda->0->>'minutes' = '120' and agenda->1->>'minutes' = '75';
  assert agenda->0->'payments' = to_jsonb(methods);
  slot := (agenda->0->>'id')::uuid;
  other := (agenda->1->>'id')::uuid;
  -- La première séance finit à 17 h. Le lendemain à 11 h 29, la seconde est encore en cours.
  batch := jsonb_build_array(first_slot || '{"time":"17:00"}',second_slot || '{"time":"11:29"}');
  assert public.studio_create_schedule('preview','Dessin','adultes',5,0,false,methods,batch) = 'conflict';
  assert jsonb_array_length(public.studio_admin_workshops('preview')) = 2;
  batch := jsonb_build_array(first_slot || '{"time":"17:00"}',second_slot || '{"time":"11:30"}');
  assert public.studio_create_schedule('preview','Dessin','adultes',5,0,true,methods,batch) = 'created';
  assert jsonb_array_length(public.studio_workshops('preview')) = 2;
  assert jsonb_array_length(public.studio_admin_workshops('preview')) = 4;

  -- Contrôle du virement pour une seule inscription, sans révéler le lien dans le planning.
  assert public.studio_reserve_with_payment('preview',slot,request,
    'Camille','Test','camille@example.test','',null,false,true,false,'virement') = 'booked';
  agenda := public.studio_admin_workshops('preview');
  booking := (agenda->0->'bookings'->0->>'id')::uuid;
  assert public.studio_admin_ticket('preview',slot,booking) is null;
  assert public.studio_mark_paid('preview',slot,booking) = 'updated';
  assert public.studio_manage_workshop('preview',slot,'close',null) = 'updated';
  assert public.studio_admin_ticket('preview',slot,booking) = request;
  assert position(request::text in public.studio_admin_workshops('preview')::text) = 0;
  assert public.studio_admin_ticket('production',slot,booking) is null;
  assert public.studio_admin_ticket('preview',other,booking) is null;
  assert public.studio_admin_ticket('preview',slot,gen_random_uuid()) is null;
  assert public.studio_create_schedule('preview','Test','adultes',5,3000,false,methods,
    jsonb_build_array(first_slot)) = 'conflict';
  assert public.studio_manage_workshop('preview',slot,'release',booking) = 'updated';
  assert public.studio_admin_ticket('preview',slot,booking) is null;

  -- Un atelier gratuit et un paiement sur place ouvrent immédiatement le billet.
  slot := (agenda->1->>'id')::uuid;
  request := gen_random_uuid();
  assert public.studio_manage_workshop('preview',slot,'open',null) = 'updated';
  assert public.studio_reserve_with_payment('preview',slot,request,
    'Isa','Test','isa@example.test','',null,false,true,false,'paypal') = 'booked';
  booking := (public.studio_admin_workshops('preview')->1->'bookings'->0->>'id')::uuid;
  assert public.studio_admin_ticket('preview',slot,booking) = request;
  request := gen_random_uuid();
  assert public.studio_reserve('preview',other,request,
    'Noa','Test','noa@example.test','',null,false,true,false) = 'booked';
  booking := (public.studio_admin_workshops('preview')->2->'bookings'->0->>'id')::uuid;
  assert public.studio_admin_ticket('preview',other,booking) = request;
  perform set_config('test.booking',booking::text,true);
  perform set_config('test.workshop',other::text,true);
end;
$$;

-- Reproduire une ancienne référence ambiguë sur deux dates différentes.
reset role;
update studio_classes.registrations
set request_id = (select request_id from studio_classes.registrations where id = current_setting('test.booking')::uuid)
where email = 'isa@example.test';
set local role authenticated;
do $$
begin
  assert public.studio_admin_ticket('preview',current_setting('test.workshop')::uuid,
    current_setting('test.booking')::uuid) is null;
end;
$$;
rollback;
