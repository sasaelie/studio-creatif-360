-- Base locale jetable uniquement, après gestion.sql. Même admin fictif que tests/planning.sql.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'UTC';
set local role authenticated;

do $$
declare
  today date := (now() at time zone 'Europe/Brussels')::date;
  first_slot jsonb := jsonb_build_object('date',today+4,'time','10:00','minutes',90);
  second_slot jsonb := jsonb_build_object('date',today+8,'time','10:00','minutes',90);
begin
  assert not has_function_privilege('anon','public.studio_manage_series(text,uuid,text,jsonb,text)','execute');
  assert not has_function_privilege('anon','studio_classes.manage_series(text,uuid,text,jsonb,text)','execute');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.studio_manage_series('preview',gen_random_uuid(),'draft','{}',repeat('0',64));
    raise exception 'Modification accessible sans autorisation';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  assert public.studio_create_schedule('preview','Dessin','enfants',5,2000,true,'{virement}',
    jsonb_build_array(first_slot,second_slot)) = 'created';
  assert public.studio_workshops('preview') = '[]'::jsonb;
  -- Un atelier homonyme publié pendant la préparation de la deuxième date.
  assert public.studio_create_schedule('preview','Dessin','adultes',5,3000,false,'{virement}',
    jsonb_build_array(second_slot || '{"time":"10:15"}')) = 'created';
end;
$$;

-- Même série dans le passé, avec une inscription, et dans l’autre environnement.
reset role;
insert into studio_classes.workshops(scope,series_id,title,audience,starts_at,minutes,capacity,price_cents)
select fixture.scope, w.series_id, 'Historique','adultes',w.starts_at - fixture.days * interval '1 day',60,5,1000
from (select series_id,starts_at from studio_classes.workshops order by starts_at limit 1) w
cross join (values ('preview',10), ('production',0)) fixture(scope,days);
insert into studio_classes.registrations(workshop_id,request_id,first_name,last_name,email,phone)
select id,gen_random_uuid(),'Anne','Test','anne@example.test',''
from studio_classes.workshops where starts_at < now();

set local role authenticated;
do $$
declare
  today date := (now() at time zone 'Europe/Brussels')::date;
  agenda jsonb := public.studio_admin_workshops('preview');
  past uuid := (agenda->0->>'id')::uuid;
  first_id uuid := (agenda->1->>'id')::uuid;
  second_id uuid := (agenda->2->>'id')::uuid;
  other uuid := (agenda->3->>'id')::uuid;
  version text := public.studio_series_summary('preview',first_id)->>'version';
  changes jsonb := '{"title":"Flocage","audience":"adultes","capacity":4,"price_cents":2400,"payments":["sur_place","paypal"]}';
  move_to jsonb := jsonb_build_object('date',today+5,'time','15:30','minutes',120);
  invalid jsonb;
  ticket uuid := gen_random_uuid();
begin
  assert agenda->1 @> '{"closed":true,"draft":true}' and agenda->2 @> '{"closed":true,"draft":true}';
  assert agenda->3 @> '{"closed":false,"draft":false}';
  assert public.studio_manage_series('production',first_id,'publish','{}',version) = 'invalid';
  assert public.studio_manage_series('preview',first_id,'draft','{}',null) = 'invalid';
  assert public.studio_manage_series('preview',first_id,'delete','{}',version) = 'invalid';
  assert public.studio_manage_series('preview',first_id,'edit',null,version) = 'invalid';
  assert public.studio_manage_series('preview',first_id,'publish',changes,version) = 'invalid';
  assert public.studio_manage_series('preview',past,'adjust',move_to,version) = 'invalid';
  for invalid in select value from jsonb_array_elements('[
    {"title":false},{"title":" "},{"audience":"mixte"},{"capacity":6},{"capacity":"3"},{"price_cents":50001},
    {"price_cents":2.5},{"payments":["carte"]},{"payments":["paypal","paypal"]},{"payments":null},{"closed":false}
  ]') loop
    assert public.studio_manage_series('preview',first_id,'edit',changes || invalid,version) = 'invalid';
  end loop;
  for invalid in select value from jsonb_array_elements('[
    {"time":"07:59"},{"time":"21:01"},{"minutes":29},{"minutes":241},{"minutes":"120"},
    {"time":"21:00","minutes":180},{"date":"2030-02-30"},{"date":"2001-01-01"}
  ]') loop
    assert public.studio_manage_series('preview',first_id,'adjust',move_to || invalid,version) = 'invalid';
  end loop;
  assert public.studio_manage_series('preview',first_id,'adjust',move_to || jsonb_build_object('date',today+366),version) = 'invalid';

  -- Aucun effet partiel si une date est occupée. La fermeture simple ne crée pas de brouillon.
  assert public.studio_manage_series('preview',first_id,'publish','{}',version) = 'conflict';
  assert public.studio_admin_workshops('preview') = agenda;
  assert public.studio_manage_workshop('preview',other,'close',null) = 'updated';
  assert public.studio_admin_workshops('preview')->3 @> '{"closed":true,"draft":false}';
  assert public.studio_manage_series('preview',first_id,'adjust',
    jsonb_build_object('date',today+8,'time','10:30','minutes',60),version) = 'conflict';
  assert public.studio_manage_series('preview',first_id,'edit',changes,version) = 'updated';
  assert public.studio_manage_series('preview',first_id,'publish','{}',version) = 'changed';
  agenda := public.studio_admin_workshops('preview');
  assert agenda->1 @> changes and agenda->2 @> changes;
  assert agenda->0 @> '{"title":"Historique","draft":false,"closed":false}';
  assert public.studio_admin_workshops('production')->0->>'title' = 'Historique';
  assert public.studio_manage_workshop('preview',first_id,'open',null) = 'updated';
  assert public.studio_admin_workshops('preview')->1 @> '{"closed":false,"draft":false}';
  version := public.studio_series_summary('preview',second_id)->>'version';
  assert public.studio_manage_series('preview',second_id,'publish','{}',version) = 'updated';
  assert jsonb_array_length(public.studio_workshops('preview')) = 2;

  -- Un inscrit protège le contenu commun et son horaire. L’autre date reste déplaçable.
  version := public.studio_series_summary('preview',first_id)->>'version';
  assert public.studio_reserve_with_payment('preview',second_id,ticket,'Anne','Test','anne@example.test',
    '',null,false,true,false,'sur_place') = 'booked';
  assert public.studio_manage_series('preview',first_id,'edit',changes,version) = 'changed';
  version := public.studio_series_summary('preview',first_id)->>'version';
  assert public.studio_manage_series('preview',first_id,'edit',changes,version) = 'booked';
  assert public.studio_manage_series('preview',second_id,'adjust',move_to,version) = 'booked';
  assert public.studio_manage_series('preview',first_id,'adjust',move_to,version) = 'updated';
  agenda := public.studio_admin_workshops('preview');
  assert (agenda->1->>'starts_at')::timestamptz at time zone 'Europe/Brussels' = today+5+time '15:30';
  assert agenda->1->>'minutes' = '120' and agenda->2->>'minutes' = '90';

  version := public.studio_series_summary('preview',first_id)->>'version';
  assert public.studio_manage_series('preview',first_id,'draft','{}',version) = 'updated';
  assert public.studio_workshops('preview') = '[]'::jsonb;
  assert public.studio_ticket('preview',ticket) is not null;
  assert public.studio_reserve_with_payment('preview',second_id,gen_random_uuid(),'Lou','Test','lou@example.test',
    '',null,false,true,false,'sur_place') = 'closed';
  assert public.studio_manage_workshop('preview',other,'open',null) = 'invalid';
  agenda := public.studio_admin_workshops('preview');
  assert agenda->0 @> '{"title":"Historique","draft":false,"closed":false}';
  assert agenda->1 @> '{"draft":true,"closed":true}' and agenda->2 @> '{"draft":true,"closed":true}';
  assert agenda->3 @> '{"title":"Dessin","draft":false,"closed":true}';
  version := public.studio_series_summary('preview',first_id)->>'version';
  assert public.studio_manage_series('preview',first_id,'publish','{}',version) = 'updated';
  assert public.studio_workshops('preview')->1->>'remaining' = '3';
  assert jsonb_array_length(public.studio_workshops('production')) = 1;
end;
$$;
rollback;
