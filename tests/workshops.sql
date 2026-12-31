-- Exécuter uniquement dans la base de test locale avec une identité fictive.
begin;
do $$
declare
  slot uuid;
  request uuid := gen_random_uuid();
  starts text := to_char((now() at time zone 'Europe/Brussels')::date + 5, 'YYYY-MM-DD') || 'T10:00';
  result text;
begin
  if has_table_privilege('anon','studio_classes.registrations','select')
    or has_function_privilege('anon','public.studio_admin_workshops(text)','execute')
    then raise exception 'Accès public trop large'; end if;
  begin
    perform public.studio_admin_workshops('preview');
    raise exception 'Accès non authentifié';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360', true);
  assert public.studio_create_workshop('preview','Initiation','enfants',starts,120,2,2000) = 'created';
  assert public.studio_create_workshop('preview','Deuxième','adultes',starts,180,4,3000) = 'conflict';
  assert public.studio_create_workshop('preview','Invalide','adultes',starts,180,10,3000) = 'invalid';
  assert public.studio_create_workshop('preview','Passée','adultes','2020-01-01T10:00',120,5,3000) = 'invalid';
  assert public.studio_workshops('production') = '[]'::jsonb;
  slot := (public.studio_workshops('preview')->0->>'id')::uuid;
  assert slot is not null;
  assert public.studio_reserve('preview',slot,request,'Lou','Test','parent@example.test','0490000000',null,false,true,false)='invalid';
  assert public.studio_reserve('preview',slot,request,'Lou','Test','parent@example.test','0490000000','Parent',false,true,true)='invalid';
  assert public.studio_reserve('preview',slot,request,'Lou','Test','parent@example.test','0490000000','Parent',true,false,true)='invalid';
  assert public.studio_reserve('production',slot,request,'Lou','Test','parent@example.test','0490000000','Parent',true,true,true)='closed';
  for i in 1..2 loop
    result := public.studio_reserve('preview',slot,request,'Lou','Test','parent@example.test','0490000000','Parent',true,true,true);
    assert result = 'booked';
  end loop;
  assert public.studio_reserve('preview',slot,request,'Lisa','Test','parent@example.test','0490000000','Parent',true,true,true)='invalid';
  assert public.studio_reserve('preview',slot,gen_random_uuid(),'lou','Test','PARENT@example.test','0490000000','Parent',true,true,true)='duplicate';
  assert public.studio_workshops('preview')->0->>'remaining' = '1';
  assert public.studio_workshops('preview')::text not like '%example.test%';
  assert public.studio_reserve('preview',slot,gen_random_uuid(),'Jules','Test','parent@example.test','0490000000','Parent',true,true,true)='booked';
  assert public.studio_workshops('preview')->0->>'remaining' = '0';
  assert public.studio_manage_workshop('preview',slot,'close',null)='updated';
  assert public.studio_workshops('preview')='[]'::jsonb;
  assert public.studio_create_workshop('preview','Concurrent','adultes',starts,180,4,3000) = 'conflict';
  assert public.studio_manage_workshop('preview',slot,'open',null)='updated';
  assert public.studio_manage_workshop('preview',slot,'release',(public.studio_admin_workshops('preview')->0->'bookings'->0->>'id')::uuid)='updated';
  assert public.studio_workshops('preview')->0->>'remaining' = '1';
  assert public.studio_manage_workshop('preview',slot,'release',(public.studio_admin_workshops('preview')->0->'bookings'->0->>'id')::uuid)='updated';
  assert public.studio_manage_workshop('preview',slot,'close',null)='updated';
  assert public.studio_create_workshop('preview','Remplacement','adultes',starts,180,4,3000)='created';
  assert public.studio_manage_workshop('preview',slot,'open',null)='invalid';
end;
$$;
rollback;
