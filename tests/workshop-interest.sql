-- Base locale jetable avec contact-settings.sql et l'administrateur fictif des tests.
begin;
set local plpgsql.check_asserts = on;
set local role anon;
do $$
declare
  attempt uuid := gen_random_uuid();
begin
  assert not has_table_privilege('anon', 'studio_interest.entries', 'select,update,delete');
  assert not has_function_privilege('anon','public.studio_interest_totals(text)','execute');
  assert public.studio_record_interest('preview','anniversaire',attempt);
  assert public.studio_record_interest('preview','anniversaire',attempt);
  assert public.studio_record_interest('preview','kimono',gen_random_uuid());
  assert public.studio_record_interest('preview','kimono',gen_random_uuid());
  assert public.studio_record_interest('preview','training',gen_random_uuid());
  assert public.studio_record_interest('production','djellaba',attempt);
  begin
    perform public.studio_record_interest('preview','inconnu',gen_random_uuid());
    raise exception 'Projet sans bouton accepté';
  exception when insufficient_privilege or check_violation then null;
  end;
  begin
    perform public.studio_record_interest('autre','training',gen_random_uuid());
    raise exception 'Portée invalide acceptée';
  exception when insufficient_privilege or check_violation then null;
  end;
  begin
    perform public.studio_record_interest('preview','kimono','00000000-0000-0000-0000-000000000000');
    raise exception 'Identifiant invalide accepté';
  exception when check_violation then null;
  end;
end $$;

set local role authenticated;
do $$
begin
  assert not has_column_privilege('authenticated', 'studio_interest.entries', 'entry_id', 'select');
  assert not has_function_privilege('authenticated','public.studio_record_interest(text,text,uuid)','execute');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  assert not exists(select 1 from public.studio_interest_totals('preview'));
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  assert (select jsonb_object_agg(project,total) from public.studio_interest_totals('preview'))
    = '{"anniversaire":1,"kimono":2,"training":1}'::jsonb;
  assert (select jsonb_object_agg(project,total) from public.studio_interest_totals('production'))
    = '{"djellaba":1}'::jsonb;
end $$;
rollback;
