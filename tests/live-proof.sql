-- Uniquement dans une base locale jetable, après les migrations du Studio.
-- Même administrateur fictif que tests/planning.sql.
begin;
set local plpgsql.check_asserts = on;
update studio_private.paypal_settings set handle = 'AtelierTest' where scope = 'preview';

-- Chaque environnement possède une demande portant le même identifiant.
-- Une autre demande, ambiguë dans un seul environnement, ne donne aucun canal.
do $$
declare
  slot uuid;
  spare uuid;
  free uuid;
  other uuid;
  request uuid := '00000000-0000-4000-8000-000000000101';
  ambiguous uuid := gen_random_uuid();
begin
  insert into studio_classes.workshops(scope,title,audience,starts_at,minutes,capacity,price_cents)
  select scope, title, 'adultes', now() + days * interval '1 day', 90, 5, price
  from (values ('preview','Couture',1,3000), ('preview','Dessin',2,3000),
    ('preview','Essai',3,0), ('production','Couture',1,3000)) t(scope,title,days,price);
  select id into slot from studio_classes.workshops where scope = 'preview' and title = 'Couture';
  select id into spare from studio_classes.workshops where title = 'Dessin';
  select id into free from studio_classes.workshops where title = 'Essai';
  select id into other from studio_classes.workshops where scope = 'production';
  insert into studio_classes.registrations(workshop_id,request_id,first_name,last_name,email,phone,payment)
  select workshop, receipt, name, 'Test', name || '@example.test', '', method
  from (values (slot,request,'A','virement'), (other,request,'B','virement'),
    (slot,gen_random_uuid(),'C','sur_place'), (slot,gen_random_uuid(),'D','paypal'),
    (free,gen_random_uuid(),'E','virement'), (slot,ambiguous,'F','virement'),
    (spare,ambiguous,'G','virement')) t(workshop,receipt,name,method);
end;
$$;

set local role authenticated;
do $$
declare
  agenda jsonb;
  slot uuid;
  other uuid;
  booking uuid;
  second_booking uuid;
  person jsonb;
begin
  assert not has_function_privilege('anon','public.studio_admin_live_proof(text,uuid,uuid)','execute');
  assert not has_function_privilege('anon','studio_classes.admin_live_proof(text,uuid,uuid)','execute');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.studio_admin_live_proof('preview',gen_random_uuid(),gen_random_uuid());
    raise exception 'Accès sans autorisation';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  agenda := public.studio_admin_workshops('preview');
  slot := (agenda->0->>'id')::uuid;
  for person in select * from jsonb_array_elements(agenda->0->'bookings') loop
    if person->>'first_name' = 'A' then
      booking := (person->>'id')::uuid;
    else
      -- Sur place, PayPal et ancienne référence ambiguë.
      assert public.studio_admin_live_proof('preview',slot,(person->>'id')::uuid) is null;
    end if;
  end loop;
  assert public.studio_admin_live_proof('preview',(agenda->2->>'id')::uuid,
    (agenda->2->'bookings'->0->>'id')::uuid) is null;
  agenda := public.studio_admin_workshops('production');
  other := (agenda->0->>'id')::uuid;
  second_booking := (agenda->0->'bookings'->0->>'id')::uuid;

  -- Valeurs de référence obtenues avec createHash('sha256') dans Node.js.
  assert public.studio_admin_live_proof('preview',slot,booking)
    = 'c5c708c7964c7ea34789ae6094f6069c72b2f3851470d1fe35f781e026d459d3';
  assert public.studio_admin_live_proof('production',other,second_booking)
    = '790acdf8277598591376f7a8dd3a02d38dd115f8ad95e80cb4eb6c97aa325473';
  assert public.studio_admin_ticket('preview',slot,booking) is null;
  assert public.studio_admin_live_proof('production',slot,booking) is null;
  assert public.studio_admin_live_proof('preview',other,booking) is null;
  assert public.studio_admin_live_proof('preview',slot,second_booking) is null;
  assert public.studio_mark_paid('preview',slot,booking) = 'updated';
  assert public.studio_admin_live_proof('preview',slot,booking) is null;
  assert public.studio_manage_workshop('production',other,'release',second_booking) = 'updated';
  assert public.studio_admin_live_proof('production',other,second_booking) is null;
end;
$$;
rollback;
