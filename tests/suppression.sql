-- Uniquement dans une base locale jetable après suppression.sql, avec l’admin de tests/planning.sql.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'UTC';

-- Deux dates réservables, une date fermée et une date sortie de l’agenda.
-- Les ateliers homonymes, dont un de même series_id dans l’autre périmètre, doivent rester.
insert into studio_classes.workshops(scope,series_id,title,audience,starts_at,minutes,capacity,price_cents,closed,payments)
select environment,series::uuid,'Dessin','adultes',current_date+offset_days+time '12:00',90,5,3000,closed,'{virement}'
from (values
  ('preview','00000000-0000-4000-8000-000000000001',-60,false),
  ('preview','00000000-0000-4000-8000-000000000001',  1,false),
  ('preview','00000000-0000-4000-8000-000000000001',  4,true),
  ('preview','00000000-0000-4000-8000-000000000001',  8,false),
  ('preview','00000000-0000-4000-8000-000000000002', 11,false),
  ('production','00000000-0000-4000-8000-000000000001',1,false)
) as fixture(environment,series,offset_days,closed);

set local role authenticated;
do $$
declare
  session_id uuid;
  sibling uuid;
  registration uuid;
  other uuid;
  ticket uuid := gen_random_uuid();
  previous_token text;
  summary jsonb;
  agenda jsonb;
begin
  assert not has_function_privilege('anon','public.studio_series_summary(text,uuid)','execute');
  assert not has_function_privilege('anon','public.studio_delete_series(text,uuid,text,boolean)','execute');
  assert not has_function_privilege('anon','studio_classes.series_summary(text,uuid)','execute');
  assert not has_function_privilege('anon','studio_classes.delete_series(text,uuid,text,boolean)','execute');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform public.studio_series_summary('preview',gen_random_uuid());
    raise exception 'Récapitulatif accessible sans autorisation';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.studio_delete_series('preview',gen_random_uuid(),repeat('0',64),true);
    raise exception 'Suppression accessible sans autorisation';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000360',true);
  agenda := public.studio_admin_workshops('preview');
  assert jsonb_array_length(agenda) = 4;
  session_id := (agenda->1->>'id')::uuid; -- partir de la séance fermée
  sibling := (agenda->2->>'id')::uuid;
  other := (agenda->3->>'id')::uuid;
  summary := public.studio_series_summary('preview',session_id);
  assert summary = public.studio_series_summary('preview',sibling);
  assert summary->>'version' ~ '^[0-9a-f]{64}$';
  assert jsonb_array_length(summary->'dates') = 4;
  assert (summary->'dates'->0->>'starts_at')::date = current_date-60;
  assert (summary->'dates'->3->>'starts_at')::date = current_date+8;
  assert summary->'dates'->0->>'minutes' = '90';
  assert public.studio_series_summary('production',session_id) is null;
  assert public.studio_delete_series('production',session_id,summary->>'version',true) = 'invalid';
  assert public.studio_delete_series('preview',session_id,summary->>'version',false) = 'invalid';
  assert public.studio_delete_series('preview',session_id,null,true) = 'invalid';
  assert public.studio_delete_series('preview',other,summary->>'version',true) = 'changed';

  assert public.studio_reserve_with_payment('preview',sibling,ticket,'Anne','Test','anne@example.test',
    '',null,false,true,false,'virement') = 'booked';
  assert public.studio_delete_series('preview',session_id,summary->>'version',true) = 'changed';
  summary := public.studio_series_summary('preview',session_id);
  assert summary->'dates'->3->>'bookings' = '1' and summary->'dates'->3->>'paid' = '0';
  registration := (public.studio_admin_workshops('preview')->2->'bookings'->0->>'id')::uuid;
  assert public.studio_manage_workshop('preview',sibling,'release',registration) = 'updated';
  assert public.studio_reserve_with_payment('preview',sibling,ticket,'Anne','Test','anne@example.test',
    '',null,false,true,false,'virement') = 'booked';
  -- Même personne, même effectif, nouvelle inscription.
  assert public.studio_delete_series('preview',session_id,summary->>'version',true) = 'changed';
  summary := public.studio_series_summary('preview',session_id);
  registration := (public.studio_admin_workshops('preview')->2->'bookings'->0->>'id')::uuid;
  assert public.studio_mark_paid('preview',sibling,registration) = 'updated';
  assert public.studio_delete_series('preview',session_id,summary->>'version',true) = 'changed';
  summary := public.studio_series_summary('preview',session_id);
  assert summary->'dates'->3->>'paid' = '1';
  assert summary::text not like '%example.test%' and summary::text not like '%' || ticket::text || '%';
  assert public.studio_ticket('preview',ticket) is not null;
  assert public.studio_delete_series('preview',session_id,summary->>'version',true) = 'deleted';
  assert public.studio_ticket('preview',ticket) is null;
  assert public.studio_admin_ticket('preview',sibling,registration) is null;
  assert public.studio_delete_series('preview',session_id,summary->>'version',true) = 'invalid';
  assert public.studio_series_summary('preview',sibling) is null;
  assert jsonb_array_length(public.studio_admin_workshops('preview')) = 1;
  assert jsonb_array_length(public.studio_workshops('production')) = 1;
  assert (public.studio_workshops('preview')->0->>'id')::uuid = other;
  previous_token := public.studio_series_summary('preview',other)->>'version';
  assert public.studio_delete_series('preview',other,previous_token,true) = 'deleted';
  assert public.studio_workshops('preview') = '[]'::jsonb;
end;
$$;

reset role;
do $$
begin
  assert not exists (select 1 from studio_classes.workshops where scope = 'preview');
  assert not exists (select 1 from studio_classes.registrations);
end;
$$;
rollback;
