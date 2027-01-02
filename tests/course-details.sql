-- Base locale jetable uniquement, après course-details.sql et avec l’admin fictif de tests/gestion.sql.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'UTC';
set local role authenticated;

do $$
declare
  today date := (now() at time zone 'Europe/Brussels')::date;
  monday jsonb := jsonb_build_object('date',today+4,'time','10:00','minutes',90);
  week_later jsonb := monday || jsonb_build_object('date',today+11);
  slots jsonb := jsonb_build_array(monday,week_later);
  single_slot jsonb := jsonb_build_array(monday || jsonb_build_object('date',today+15));
  details jsonb := jsonb_build_object(
    'description',E'  Placer le patron.\r\nCouper.\rAssembler. \n', 'materials',E'\n Tissu\nFil  ');
  normalized jsonb := jsonb_build_object(
    'description',E'Placer le patron.\nCouper.\nAssembler.', 'materials',E'Tissu\nFil');
  defaults jsonb := '{"title":"Kimono","audience":"adultes","capacity":4,"price_cents":4500,"payments":["sur_place"]}';
  limits jsonb := jsonb_build_object('description',repeat('é',2000),'materials',repeat('🧵',1000));
  invalid jsonb;
  agenda jsonb;
  first_id uuid;
  version text;
  previous_version text;
begin
  assert not has_function_privilege('anon','public.studio_create_course(text,text,text,int,int,boolean,text[],jsonb,jsonb)','execute');
  assert not has_function_privilege('anon','studio_classes.create_course(text,text,text,int,int,boolean,text[],jsonb,jsonb)','execute');
  assert not has_table_privilege('authenticated','studio_classes.workshops','insert');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.studio_create_course('preview','Kimono','adultes',4,4500,true,'{sur_place}',slots,details);
    raise exception 'Création sans autorisation';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  foreach invalid in array array[null::jsonb,'null','[]','"texte"'] loop
    assert public.studio_create_course('preview','Kimono','adultes',4,4500,false,'{sur_place}',slots,invalid) = 'invalid';
  end loop;

  -- Un seul brouillon pour deux dates, avec les mêmes informations sur chaque séance.
  assert public.studio_create_course('preview','Kimono','adultes',4,4500,true,'{sur_place}',slots,details) = 'created';
  agenda := public.studio_admin_workshops('preview');
  assert jsonb_array_length(agenda) = 2 and agenda->0->>'series_id' = agenda->1->>'series_id';
  assert agenda->0 @> normalized and agenda->1 @> normalized;
  assert agenda->0 @> '{"draft":true,"closed":true}' and public.studio_workshops('preview') = '[]'::jsonb;
  first_id := (agenda->0->>'id')::uuid;
  version := public.studio_series_summary('preview',first_id)->>'version';

  -- Mêmes refus en création et en modification. Aucune valeur invalide n’est convertie en texte.
  foreach invalid in array array[
    '{"description":null}'::jsonb,'{"materials":true}','{"description":24}','{"materials":{}}',
    '{"description":[]}','{"champ_inconnu":""}',jsonb_build_object('materials',E'a\tb'),
    jsonb_build_object('description',U&'x\007Fy'),jsonb_build_object('materials',U&'x\0085y'),
    jsonb_build_object('description',repeat('a',2001)),jsonb_build_object('materials',repeat('a',1001))
  ] loop
    assert public.studio_create_course('preview','Test','adultes',4,4500,false,'{sur_place}',single_slot,invalid) = 'invalid';
    assert public.studio_manage_series('preview',first_id,'edit',defaults || invalid,version) = 'invalid';
  end loop;
  assert public.studio_admin_workshops('preview') = agenda;

  -- Une modification du seul texte suffit pour rendre l’ancienne version obsolète.
  assert public.studio_manage_series('preview',first_id,'edit',defaults || '{"description":"  Revers  "}',version) = 'updated';
  previous_version := version;
  version := public.studio_series_summary('preview',first_id)->>'version';
  assert version <> previous_version;
  assert public.studio_manage_series('preview',first_id,'edit',defaults || details,previous_version) = 'changed';
  -- Un ancien client conserve les textes en changeant le tarif.
  assert public.studio_manage_series('preview',first_id,'edit',defaults || '{"price_cents":4900}',version) = 'updated';
  version := public.studio_series_summary('preview',first_id)->>'version';
  assert public.studio_manage_series('preview',first_id,'publish','{}',version) = 'updated';
  agenda := public.studio_workshops('preview');
  normalized := normalized || '{"description":"Revers","price_cents":4900}';
  assert jsonb_array_length(agenda) = 2 and agenda->0 @> normalized and agenda->1 @> normalized;
  assert public.studio_workshops('production') = '[]'::jsonb;

  -- Effacement explicite. Une réservation protège ensuite toute la série.
  version := public.studio_series_summary('preview',first_id)->>'version';
  assert public.studio_manage_series('preview',first_id,'edit',defaults || '{"materials":""}',version) = 'updated';
  assert public.studio_reserve_with_payment('preview',first_id,gen_random_uuid(),'Anne','Test','anne@example.test',
    '',null,false,true,false,'sur_place') = 'booked';
  version := public.studio_series_summary('preview',first_id)->>'version';
  assert public.studio_manage_series('preview',first_id,'edit',defaults || details,version) = 'booked';

  -- Aucun ajout partiel en cas de conflit. Une date seule accepte les longueurs limites.
  assert public.studio_create_course('preview','Test','adultes',4,4500,false,'{sur_place}',single_slot || slots,details) = 'conflict';
  assert jsonb_array_length(public.studio_admin_workshops('preview')) = 2;
  assert public.studio_create_course('preview','Test','adultes',4,4500,false,'{sur_place}',single_slot,limits) = 'created';
  assert public.studio_workshops('preview')->2 @> limits;
  assert public.studio_create_schedule('preview','Ancien cours','adultes',5,3000,false,'{sur_place}',
    jsonb_build_array(monday || jsonb_build_object('date',today+20))) = 'created';
  assert public.studio_workshops('preview')->3 @> '{"description":"","materials":""}';
end;
$$;

set local role anon;
do $$
declare
  agenda jsonb := public.studio_workshops('preview');
begin
  assert agenda->0 @> '{"description":"Revers","materials":"","remaining":3}';
  assert agenda->1 @> '{"description":"Revers","materials":"","remaining":4}';
  assert not (agenda->0 ?| array['bookings','scope','draft']) and agenda::text not like '%example.test%';
end;
$$;

rollback;
