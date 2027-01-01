-- Base locale uniquement, après payment-confirmation.sql et avec le compte de tests/planning.sql.
begin;
set local plpgsql.check_asserts = on;
do $$
declare
  slot uuid := gen_random_uuid();
  booking uuid := gen_random_uuid();
  request uuid := gen_random_uuid();
  result jsonb;
begin
  assert not has_function_privilege('anon','public.studio_admin_confirmation(text,uuid,uuid)','execute');
  assert not has_function_privilege('anon','studio_classes.admin_confirmation(text,uuid,uuid)','execute');
  assert has_function_privilege('authenticated','public.studio_admin_confirmation(text,uuid,uuid)','execute');
  insert into studio_classes.workshops(id,scope,title,audience,starts_at,minutes,capacity,price_cents)
  values(slot,'preview','Dessin','adultes',now()-interval '31 days',90,4,3000);
  insert into studio_classes.registrations(id,workshop_id,request_id,first_name,last_name,email,phone,payment)
  values(booking,slot,request,'Lou','Test','lou@example.test','','virement');
  insert into studio_private.transfer_proofs(registration_id,ciphertext) values (booking,repeat('A',64));

  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  assert public.studio_admin_confirmation('preview',slot,booking) is null;
  assert public.studio_mark_paid('preview',slot,booking) = 'updated';
  assert not exists(select 1 from studio_private.transfer_proofs where registration_id = booking);
  assert not exists(select 1 from jsonb_array_elements(public.studio_admin_workshops('preview')) x where x->>'id'=slot::text);
  result := public.studio_admin_confirmation('preview',slot,booking);
  assert result = jsonb_build_object('email','lou@example.test','request',request,'ticket',public.studio_ticket('preview',request));
  assert result->'ticket'->>'paid' = 'true';
  assert public.studio_admin_confirmation('production',slot,booking) is null;
  assert public.studio_admin_confirmation('preview',gen_random_uuid(),booking) is null;
  assert public.studio_admin_confirmation('preview',slot,gen_random_uuid()) is null;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.studio_admin_confirmation('preview',slot,booking);
    raise exception 'La confirmation exige un compte autorisé';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  assert public.studio_manage_workshop('preview',slot,'release',booking) = 'updated';
  assert public.studio_admin_confirmation('preview',slot,booking) is null;
end;
$$;
rollback;
