-- Après transfer-proofs.sql. La dernière validation d’une séance ancienne
-- peut la faire disparaître du planning avant l’envoi de la confirmation.
begin;

create function studio_classes.admin_confirmation(p_scope text, p_id uuid, p_booking uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  receipt uuid;
begin
  -- Même contrôle de l’équipe, du périmètre et de l’inscription qu’au partage manuel.
  receipt := studio_classes.admin_ticket(p_scope, p_id, p_booking);
  if receipt is null then return null; end if;
  return (
    select jsonb_build_object('request', receipt, 'email', r.email,
      'ticket', studio_classes.ticket(p_scope,receipt))
    from studio_classes.registrations r
    where r.id = p_booking and r.workshop_id = p_id and r.request_id = receipt and r.paid
  );
end;
$$;

create function public.studio_admin_confirmation(p_scope text, p_id uuid, p_booking uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_classes.admin_confirmation(p_scope,p_id,p_booking);
$$;

revoke all on function studio_classes.admin_confirmation, public.studio_admin_confirmation
  from public, anon, authenticated;
grant execute on function studio_classes.admin_confirmation, public.studio_admin_confirmation
  to authenticated;
commit;
