-- Uniquement pour la base locale jetable de tests/series.sql.
begin;
set local plpgsql.check_asserts = on;
set local role authenticated;
do $$
declare
  first_revision uuid;
  next_revision uuid;
  slot uuid;
  receipt uuid := gen_random_uuid();
  booking uuid;
  onsite uuid := gen_random_uuid();
  day_one text := ((now() at time zone 'Europe/Brussels')::date + 5)::text || 'T10:00';
begin
  assert not has_table_privilege('authenticated','studio_private.bank_settings','update');
  assert not has_table_privilege('anon','studio_private.bank_settings','select');
  assert not has_table_privilege('anon','studio_private.bank_instructions','select');
  assert not has_function_privilege('anon','public.studio_admin_bank(text)','execute');
  assert not has_function_privilege('anon','public.studio_save_bank(text,text,text,uuid)','execute');
  assert not public.studio_bank_enabled('preview');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  assert public.studio_admin_bank('preview') is null;
  begin
    perform public.studio_save_bank('preview','Test','BE68539007547034',gen_random_uuid());
    raise exception 'Modification non autorisée';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  first_revision := (public.studio_admin_bank('preview')->>'revision')::uuid;
  assert public.studio_save_bank('preview','Atelier Églantine','BE71096123456769',first_revision);
  assert public.studio_bank_enabled('preview') and not public.studio_bank_enabled('production');
  assert not public.studio_save_bank('preview','Test','BE68539007547034',first_revision);
  next_revision := (public.studio_admin_bank('preview')->>'revision')::uuid;
  assert next_revision <> first_revision;
  begin
    perform public.studio_save_bank('preview','Test','BE71096123456768',next_revision);
    raise exception 'IBAN erroné accepté';
  exception when check_violation then null;
  end;
  assert public.studio_create_series('preview','Couture','adultes',day_one,90,3,3000,1,false,array['virement','sur_place']) = 'created';
  slot := (public.studio_workshops('preview')->0->>'id')::uuid;
  assert public.studio_bank_details('preview',slot,null)->>'iban' = 'BE71096123456769';
  assert public.studio_bank_details('production',slot,null) is null;
  assert public.studio_bank_details('preview',null,receipt) is null;
  assert public.studio_reserve_with_payment('preview',slot,receipt,'Lou','Test','lou@example.test','','',false,true,false,'virement') = 'booked';
  assert public.studio_reserve_with_payment('preview',slot,onsite,'Camille','Test','camille@example.test','','',false,true,false,'sur_place') = 'booked';
  assert public.studio_save_bank('preview','Autre atelier','BE62510007547061',next_revision);
  assert public.studio_bank_details('preview',slot,null)->>'iban' = 'BE62510007547061';
  assert public.studio_bank_details('preview',null,receipt)->>'iban' = 'BE71096123456769';
  assert public.studio_bank_details('preview',null,onsite) is null;
  assert public.studio_bank_details('production',null,receipt) is null;
  assert public.studio_bank_details('preview',slot,receipt) is null;
  assert public.studio_ticket('preview',receipt)->>'iban' is null;
  assert public.studio_workshops('preview')::text not like '%BE6251%';
  booking := (select (b->>'id')::uuid from jsonb_array_elements(public.studio_admin_workshops('preview')->0->'bookings') b
    where b->>'payment' = 'virement');
  assert public.studio_mark_paid('preview',slot,booking) = 'updated';
  assert public.studio_bank_details('preview',null,receipt) is null;
end;
$$;
reset role;
do $$ begin
  assert not exists(select 1 from studio_private.bank_instructions);
end $$;
set local role anon;
do $$ begin
  assert public.studio_bank_enabled('preview');
  assert public.studio_bank_details('preview',(public.studio_workshops('preview')->0->>'id')::uuid,null)->>'beneficiary' = 'Autre atelier';
end $$;
rollback;
