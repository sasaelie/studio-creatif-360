-- Base de test locale jetable uniquement.
begin;
set local plpgsql.check_asserts=on;
insert into auth.users(id,email,email_confirmed_at) values
 ('da000000-0000-4000-8000-000000000001','camille@example.test',now()),
 ('da000000-0000-4000-8000-000000000002','ami@example.test',now()),
 ('da000000-0000-4000-8000-000000000003','nonconfirme@example.test',null),
 ('da000000-0000-4000-8000-000000000004','equipe@example.test',now());
insert into studio_private.contact_admins values ('da000000-0000-4000-8000-000000000004');
insert into studio_private.member_mail_server values (repeat('f',64));
insert into studio_classes.workshops(id,scope,title,audience,starts_at,minutes,capacity,price_cents)
values ('ab000000-0000-4000-8000-000000000041','preview','Mon atelier','adultes',now()+interval '10 days',90,5,1200);
do $$
begin
  assert public.studio_member_mail(repeat('f',64),'equipe@example.test',repeat('1',64),true)='skip';
  assert public.studio_member_mail(repeat('f',64),'inscription@example.test',repeat('1',64),false)='invite';
  assert public.studio_member_mail(repeat('f',64),'inscription@example.test',repeat('1',64),false)='skip';
  assert public.studio_member_mail(repeat('f',64),'camille@example.test',repeat('1',64),true)='recovery';
  assert not has_function_privilege('authenticated','public.studio_member_mail(text,text,text,boolean)','execute');
  assert not has_function_privilege('anon','public.studio_member_bookings(text)','execute');
end;
$$;
set local role anon;
do $$
begin
  assert public.studio_reserve_with_payment('preview','ab000000-0000-4000-8000-000000000041',
    'ca000000-0000-4000-8000-000000000001','Invité','Test','camille@example.test','',null,false,true,false,'sur_place')='booked';
end;
$$;
set local role authenticated;
do $$
declare
  uid text := 'da000000-0000-4000-8000-000000000001';
  other_id text := 'da000000-0000-4000-8000-000000000002';
  req uuid := 'ca000000-0000-4000-8000-000000000001';
begin
  perform set_config('request.jwt.claim.sub','da000000-0000-4000-8000-000000000003',true);
  assert not public.studio_save_member('preview','Non','Confirmé',true);
  perform set_config('request.jwt.claim.sub','da000000-0000-4000-8000-000000000004',true);
  assert not public.studio_save_member('preview','Équipe','Test',false);
  assert public.studio_save_member('preview','Équipe','Test',true);
  assert public.studio_is_contact_admin();
  perform set_config('request.jwt.claim.sub',uid,true);
  assert not public.studio_save_member('preview','Camille','Exemple',false);
  assert public.studio_save_member('preview','Camille','Exemple',true);
  assert not public.studio_is_contact_admin();
  assert public.studio_save_member('preview','Lou','Exemple',false);
  assert public.studio_member_profile('preview')->>'first'='Lou';
  assert public.studio_member_profile('production') is null;
  assert public.studio_member_bookings('preview')='[]'::jsonb;
  assert public.studio_reserve_with_payment('preview','ab000000-0000-4000-8000-000000000041',
    gen_random_uuid(),'Lou','Test','camille@example.test','',null,false,true,false,'sur_place')='booked';
  assert jsonb_array_length(public.studio_member_bookings('preview'))=1;
  perform set_config('request.jwt.claim.sub',other_id,true);
  assert public.studio_save_member('preview','Paul','Test',true);
  assert not public.studio_claim_registration('preview',req);
  assert public.studio_member_bookings('preview')='[]'::jsonb;
  perform set_config('request.jwt.claim.sub',uid,true);
  assert not public.studio_claim_registration('production',req);
  assert public.studio_claim_registration('preview',req);
  assert public.studio_claim_registration('preview',req);
  assert jsonb_array_length(public.studio_member_bookings('preview'))=2;
end;
$$;
rollback;
