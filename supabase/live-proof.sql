-- À appliquer après planning.sql. Le canal est calculé à la demande.
-- Le Studio ne conserve ici ni justificatif ni identifiant de canal.
begin;

create function studio_classes.admin_live_proof(p_scope text, p_id uuid, p_booking uuid)
returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  return (
    select encode(sha256(convert_to('studio-proof/' || p_scope || '/' || r.request_id::text, 'UTF8')), 'hex')
    from studio_classes.registrations r
    join studio_classes.workshops w on w.id = r.workshop_id
    where w.scope = p_scope and w.id = p_id and r.id = p_booking
      and w.price_cents > 0 and r.payment = 'virement' and not r.paid
      and studio_classes.ticket(p_scope,r.request_id) is not null
  );
end;
$$;

create function public.studio_admin_live_proof(p_scope text, p_id uuid, p_booking uuid)
returns text language sql stable security invoker set search_path = '' as $$
  select studio_classes.admin_live_proof(p_scope,p_id,p_booking);
$$;

revoke all on function studio_classes.admin_live_proof, public.studio_admin_live_proof
  from public, anon, authenticated;
grant execute on function studio_classes.admin_live_proof, public.studio_admin_live_proof
  to authenticated;

commit;
