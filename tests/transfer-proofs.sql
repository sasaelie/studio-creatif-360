-- Base locale jetable uniquement. Exécuter tests/live-proof.sql avant la migration
-- transfer-proofs.sql, puis ce test avec l’administrateur fictif de tests/planning.sql.
begin;
set local plpgsql.check_asserts = on;
update studio_private.paypal_settings set handle = 'AtelierTest' where scope = 'preview';

do $$
declare
  slot uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
  free uuid := gen_random_uuid();
  spare uuid := gen_random_uuid();
  booking uuid := gen_random_uuid();
  second_booking uuid := gen_random_uuid();
  request uuid := gen_random_uuid();
  second_request uuid := gen_random_uuid();
  ambiguous uuid := gen_random_uuid();
  no_charge uuid := gen_random_uuid();
  onsite uuid := gen_random_uuid();
  paypal uuid := gen_random_uuid();
  old_id uuid := '00000000-0000-0000-0000-000000000001';
  writer text := encode(sha256(uuid_send(gen_random_uuid())),'hex');
  proof text := repeat('Ab0+',16);
  expected text := encode(sha256(convert_to(request::text,'UTF8')),'hex') || ':' || proof;
  candidate text;
  ref uuid;
  client text;
  object_name text;
  agenda jsonb;
begin
  insert into studio_classes.workshops(id,scope,title,audience,starts_at,minutes,capacity,price_cents)
  select id, scope, 'Couture', 'adultes', now() + days * interval '1 day', 90, 5, price
  from (values (slot,'preview',1,3000), (spare,'preview',2,3000),
    (free,'preview',3,0), (other,'production',1,3000),
    (gen_random_uuid(),'preview',4,3000)) t(id,scope,days,price);
  insert into studio_classes.registrations(id,workshop_id,request_id,first_name,last_name,email,phone,payment)
  select id, workshop, receipt, name, 'Test', name || '@example.test', '', method
  from (values (booking,slot,request,'A','virement'), (gen_random_uuid(),other,request,'B','virement'),
    (gen_random_uuid(),slot,onsite,'C','sur_place'), (gen_random_uuid(),slot,paypal,'D','paypal'),
    (gen_random_uuid(),free,no_charge,'E','virement'), (gen_random_uuid(),slot,ambiguous,'F','virement'),
    (gen_random_uuid(),spare,ambiguous,'G','virement'), (second_booking,spare,second_request,'H','virement'),
    (gen_random_uuid(),spare,old_id,'I','virement')) t(id,workshop,receipt,name,method);

  foreach client in array array['anon','authenticated'] loop
    foreach object_name in array array['studio_private.proof_writers','studio_private.transfer_proofs',
      'studio_private.pending_transfers'] loop
      assert not has_table_privilege(client,object_name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
    end loop;
    assert not has_function_privilege(client,'public.studio_admin_live_proof(text,uuid,uuid)','execute');
    assert not has_function_privilege(client,'studio_classes.admin_live_proof(text,uuid,uuid)','execute');
  end loop;
  foreach object_name in array array['public.studio_admin_proof(text,uuid,uuid)',
    'studio_classes.admin_proof(text,uuid,uuid)','public.studio_admin_proofs(text)',
    'studio_classes.admin_proofs(text)'] loop
    assert not has_function_privilege('anon',object_name,'execute');
  end loop;

  -- Un jeton valable pour l’aperçu ne donne aucun droit en production.
  assert public.studio_proof_status('preview',request) = 'unavailable';
  assert public.studio_submit_proof('preview',request,writer,proof) = 'unavailable';
  insert into studio_private.proof_writers(scope,digest)
    values ('preview',encode(sha256(convert_to(writer,'UTF8')),'hex'));
  set local role anon;
  assert public.studio_proof_status('production',request) = 'unavailable';
  assert public.studio_submit_proof('production',request,writer,proof) = 'unavailable';
  foreach ref in array array[null,gen_random_uuid(),onsite,paypal,no_charge,ambiguous,old_id] loop
    assert public.studio_proof_status('preview',ref) = 'unavailable';
    assert public.studio_submit_proof('preview',ref,writer,proof) = 'unavailable';
  end loop;
  foreach candidate in array array[null,'',repeat('x',64),repeat('0',64),writer || '0'] loop
    assert public.studio_submit_proof('preview',request,candidate,proof) = 'unavailable';
  end loop;
  foreach candidate in array array[null,'',left(proof,60),proof || 'A',proof || '===A',
    '!' || right(proof,63),proof || E'AAA\n',repeat('A',300004)] loop
    assert public.studio_submit_proof('preview',request,writer,candidate) = 'unavailable';
  end loop;
  assert public.studio_proof_status('preview',request) = 'empty';
  assert public.studio_submit_proof('preview',request,writer,proof) = 'saved';
  assert public.studio_submit_proof('preview',request,writer,repeat('A',64)) = 'received';
  assert public.studio_proof_status('preview',request) = 'received';
  assert public.studio_submit_proof('preview',second_request,writer,repeat('A',299998) || '==') = 'saved';
  assert (public.studio_ticket('preview',request)->>'paid')::boolean is false;
  assert strpos(public.studio_ticket('preview',request)::text,proof) = 0;

  set local role authenticated;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.studio_admin_proof('preview',slot,booking);
    raise exception 'Lecture sans autorisation';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.studio_admin_proofs('preview');
    raise exception 'Liste sans autorisation';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.studio_admin_workshops('preview');
    raise exception 'Agenda sans autorisation';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  assert public.studio_admin_proof('preview',slot,booking) = expected;
  assert public.studio_admin_proof('preview',slot,booking) = expected;
  assert public.studio_admin_proof('production',slot,booking) is null;
  assert public.studio_admin_proof('preview',spare,booking) is null;
  assert public.studio_admin_proof('preview',slot,second_booking) is null;
  assert public.studio_admin_proofs('production') = '[]'::jsonb;
  assert public.studio_admin_proofs('preview') =
    jsonb_build_array(least(booking,second_booking),greatest(booking,second_booking));
  agenda := public.studio_admin_workshops('preview');
  assert strpos(agenda::text,proof) = 0;
  assert jsonb_array_length(agenda) = 4;
  assert jsonb_array_length(agenda->0->'bookings') = 4;
  assert jsonb_array_length(agenda->1->'bookings') = 3;
  assert agenda->3->'bookings' = '[]'::jsonb;
  assert public.studio_admin_ticket('preview',slot,booking) is null;

  -- Après 30 jours, seules les deux inscriptions avec justificatif restent visibles.
  reset role;
  update studio_classes.workshops set starts_at = starts_at - interval '40 days';
  set local role authenticated;
  agenda := public.studio_admin_workshops('preview');
  assert jsonb_array_length(agenda) = 2;
  assert jsonb_array_length(agenda->0->'bookings') = 1;
  assert (agenda->0->'bookings'->0->>'id')::uuid = booking;
  assert jsonb_array_length(agenda->1->'bookings') = 1;
  assert (agenda->1->'bookings'->0->>'id')::uuid = second_booking;
  assert public.studio_admin_workshops('production') = '[]'::jsonb;
  assert public.studio_workshops('preview') = '[]'::jsonb;

  -- Une validation annulée par la transaction doit aussi rétablir la preuve.
  begin
    assert public.studio_mark_paid('preview',slot,booking) = 'updated';
    assert public.studio_admin_proof('preview',slot,booking) is null;
    raise exception 'Retour arrière';
  exception when raise_exception then null;
  end;
  assert public.studio_admin_proof('preview',slot,booking) = expected;
  assert public.studio_mark_paid('preview',slot,booking) = 'updated';
  assert public.studio_admin_ticket('preview',slot,booking) = request;
  assert public.studio_admin_proof('preview',slot,booking) is null;
  assert public.studio_admin_proofs('preview') = jsonb_build_array(second_booking);
  agenda := public.studio_admin_workshops('preview');
  assert jsonb_array_length(agenda) = 1 and (agenda->0->>'id')::uuid = spare;
  assert public.studio_proof_status('preview',request) = 'unavailable';
  assert public.studio_submit_proof('preview',request,writer,proof) = 'unavailable';
  assert public.studio_manage_workshop('preview',spare,'release',second_booking) = 'updated';
  assert public.studio_submit_proof('preview',second_request,writer,proof) = 'unavailable';
  assert public.studio_admin_proofs('preview') = '[]'::jsonb;
  assert public.studio_admin_workshops('preview') = '[]'::jsonb;

  -- Vérifier la suppression de la ligne même si paid est modifié hors de la RPC.
  reset role;
  assert not exists (select from studio_private.transfer_proofs);
  update studio_classes.registrations set paid = false where id = booking;
  assert public.studio_submit_proof('preview',request,writer,proof) = 'saved';
  update studio_classes.registrations set paid = true where id = booking;
  assert not exists (select from studio_private.transfer_proofs);
end;
$$;
rollback;
