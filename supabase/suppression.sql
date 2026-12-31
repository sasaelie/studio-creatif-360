-- À appliquer après planning.sql. Seule la confirmation supprime des données.
begin;

create index workshops_series on studio_classes.workshops(scope, series_id);

-- Inclure les dates anciennes, même celles qui ne figurent plus dans l’agenda.
-- Les identifiants des inscrits servent au contrôle de version et restent privés.
create function studio_classes.series_summary(p_scope text, p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' set timezone = 'UTC' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  return (
    with sessions as (
      select w.id, w.starts_at, w.minutes, to_jsonb(w) as workshop,
        count(r.id) as bookings, count(*) filter (where r.paid) as paid,
        jsonb_agg(jsonb_build_array(r.id,r.payment,r.paid) order by r.id)
          filter (where r.id is not null) as roster
      from studio_classes.workshops anchor
      join studio_classes.workshops w on w.scope = anchor.scope and w.series_id = anchor.series_id
      left join studio_classes.registrations r on r.workshop_id = w.id
      where anchor.id = p_id and anchor.scope = p_scope
      group by w.id
    )
    select jsonb_build_object(
      'version', encode(sha256(convert_to(
        jsonb_agg(jsonb_build_array(workshop,roster) order by id)::text,'UTF8')), 'hex'),
      'dates', jsonb_agg(jsonb_build_object(
        'starts_at', starts_at, 'minutes', minutes, 'bookings', bookings, 'paid', paid
      ) order by starts_at,id)
    ) from sessions having count(*) > 0
  );
end;
$$;

create function studio_classes.delete_series(p_scope text, p_id uuid, p_version text, p_confirm boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  series uuid;
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  if p_confirm is not true or coalesce(p_version,'') !~ '^[0-9a-f]{64}$'
    or coalesce(p_scope,'') not in ('preview','production') then return 'invalid'; end if;

  -- Même ordre de verrouillage que les modifications du planning. La réservation
  -- verrouille sa séance et la validation d’un paiement verrouille l’inscription.
  perform pg_advisory_xact_lock(360,case when p_scope = 'production' then 1 else 2 end);
  select series_id into series from studio_classes.workshops where id = p_id and scope = p_scope;
  if not found then return 'invalid'; end if;

  perform 1 from studio_classes.workshops w
    where w.scope = p_scope and w.series_id = series order by w.id for update;
  perform 1 from studio_classes.registrations r
    join studio_classes.workshops w on w.id = r.workshop_id
    where w.scope = p_scope and w.series_id = series order by r.id for update of r;
  if (studio_classes.series_summary(p_scope,p_id)->>'version') is distinct from p_version
    then return 'changed'; end if;

  -- Retirer les inscriptions révoque leurs billets. Les deux opérations
  -- s’exécutent dans la même transaction, sans effet sur les paiements externes.
  delete from studio_classes.registrations r using studio_classes.workshops w
    where r.workshop_id = w.id and w.scope = p_scope and w.series_id = series;
  delete from studio_classes.workshops w where w.scope = p_scope and w.series_id = series;
  return 'deleted';
end;
$$;

create function public.studio_series_summary(p_scope text, p_id uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_classes.series_summary(p_scope,p_id);
$$;

create function public.studio_delete_series(p_scope text, p_id uuid, p_version text, p_confirm boolean)
returns text language sql security invoker set search_path = '' as $$
  select studio_classes.delete_series(p_scope,p_id,p_version,p_confirm);
$$;

revoke all on function studio_classes.series_summary, public.studio_series_summary,
  studio_classes.delete_series, public.studio_delete_series from public, anon, authenticated;
grant execute on function studio_classes.series_summary, public.studio_series_summary,
  studio_classes.delete_series, public.studio_delete_series to authenticated;

commit;
