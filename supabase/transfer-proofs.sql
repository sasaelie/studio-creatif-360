-- À appliquer après live-proof.sql. La consultation se fait désormais en différé.
begin;

revoke all on function studio_classes.admin_live_proof, public.studio_admin_live_proof
  from public, anon, authenticated;

-- Configurer uniquement l’empreinte SHA-256 du jeton serveur de chaque environnement.
-- Sans empreinte, aucun dépôt n’est accepté.
create table studio_private.proof_writers (
  scope text primary key check (scope in ('preview','production')),
  digest text not null check (digest collate "C" ~ '^[0-9a-f]{64}$')
);
create table studio_private.transfer_proofs (
  registration_id uuid primary key references studio_classes.registrations(id) on delete cascade,
  ciphertext text not null check (octet_length(ciphertext) between 64 and 300000)
);
alter table studio_private.proof_writers enable row level security;
alter table studio_private.transfer_proofs enable row level security;
revoke all on studio_private.proof_writers, studio_private.transfer_proofs from public, anon, authenticated;

-- L’effacement fait partie de la validation, y compris si elle est faite manuellement.
create function studio_private.delete_paid_proof() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from studio_private.transfer_proofs where registration_id = new.id;
  return new;
end;
$$;
revoke all on function studio_private.delete_paid_proof from public, anon, authenticated;
create trigger delete_paid_proof after update of paid on studio_classes.registrations
  for each row when (new.paid) execute function studio_private.delete_paid_proof();

-- ticket vérifie le format de la référence et son unicité dans cet environnement.
create view studio_private.pending_transfers with (security_invoker = true) as
  select w.scope, w.id as workshop_id, r.id as registration_id, r.request_id
  from studio_classes.workshops w join studio_classes.registrations r on r.workshop_id = w.id
  where w.price_cents > 0 and r.payment = 'virement' and not r.paid
    and studio_classes.ticket(w.scope,r.request_id) is not null;
revoke all on studio_private.pending_transfers from public, anon, authenticated;

create function studio_classes.proof_status(p_scope text, p_request uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when p.registration_id is not null then 'received'
      when exists (select 1 from studio_private.proof_writers where scope = p_scope) then 'empty'
      else 'unavailable'
    end
    from studio_private.pending_transfers t
    left join studio_private.transfer_proofs p using (registration_id)
    where t.scope = p_scope and t.request_id = p_request
  ), 'unavailable');
$$;

create function studio_classes.submit_proof(p_scope text, p_request uuid, p_writer text, p_ciphertext text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  booking uuid;
begin
  if coalesce(octet_length(p_writer),0) <> 64
    or coalesce(octet_length(p_ciphertext),0) not between 64 and 300000
    or octet_length(p_ciphertext) % 4 <> 0 then return 'unavailable'; end if;
  if p_writer collate "C" !~ '^[0-9a-fA-F]{64}$' or not exists (
    select 1 from studio_private.proof_writers
    where scope = p_scope and digest = encode(sha256(convert_to(p_writer,'UTF8')),'hex')
  ) then return 'unavailable'; end if;
  if p_ciphertext collate "C" !~ '^[A-Za-z0-9+/]+={0,2}$' then return 'unavailable'; end if;

  -- Verrouiller la séance puis l’inscription comme pour un retrait. Après une
  -- validation concurrente, la condition « non réglée » doit encore être vraie.
  select registration_id into booking from studio_private.pending_transfers
    where scope = p_scope and request_id = p_request for update;
  if not found then return 'unavailable'; end if;
  insert into studio_private.transfer_proofs(registration_id,ciphertext)
    values (booking,p_ciphertext) on conflict (registration_id) do nothing;
  if found then return 'saved'; end if;
  return 'received';
end;
$$;

create function studio_classes.admin_proof(p_scope text, p_id uuid, p_booking uuid)
returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  -- Le serveur lie le déchiffrement à la demande sans exposer son identifiant privé.
  return (
    select encode(sha256(convert_to(t.request_id::text,'UTF8')),'hex') || ':' || p.ciphertext
    from studio_private.transfer_proofs p
    join studio_private.pending_transfers t using (registration_id)
    where t.scope = p_scope and t.workshop_id = p_id and t.registration_id = p_booking
  );
end;
$$;

create function studio_classes.admin_proofs(p_scope text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  return (
    select coalesce(jsonb_agg(p.registration_id order by p.registration_id),'[]'::jsonb)
    from studio_private.transfer_proofs p join studio_private.pending_transfers t using (registration_id)
    where t.scope = p_scope
  );
end;
$$;

-- Après les 30 jours habituels, ne garder à l’écran que les inscriptions
-- dont l’équipe doit encore consulter le justificatif. Conserver les droits
-- et le format de la liste de series.sql, y compris les séances sans inscrit.
create or replace function studio_classes.admin_list(p_scope text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  return (
    select coalesce(jsonb_agg(item order by starts_at),'[]'::jsonb) from (
      select w.starts_at, (to_jsonb(w) - 'scope') || jsonb_build_object('bookings',
        coalesce(jsonb_agg(jsonb_build_object('id',r.id,'first_name',r.first_name,'last_name',r.last_name,
            'email',r.email,'phone',r.phone,'guardian',r.guardian,'payment',r.payment,'paid',r.paid,
            'reference','SC-' || upper(left(r.request_id::text,8)))
            order by r.privacy_at) filter (where r.id is not null), '[]'::jsonb)
      ) as item
      from studio_classes.workshops w left join studio_classes.registrations r on r.workshop_id = w.id
      where w.scope = p_scope and (
        w.starts_at + make_interval(mins => w.minutes) > now() - interval '30 days'
        or r.id in (
          select p.registration_id from studio_private.transfer_proofs p
          join studio_private.pending_transfers t using (registration_id) where t.scope = p_scope
        )
      )
      group by w.id
    ) visible
  );
end;
$$;

create function public.studio_proof_status(p_scope text, p_request uuid)
returns text language sql stable security invoker set search_path = '' as $$
  select studio_classes.proof_status(p_scope,p_request);
$$;
create function public.studio_submit_proof(p_scope text, p_request uuid, p_writer text, p_ciphertext text)
returns text language sql security invoker set search_path = '' as $$
  select studio_classes.submit_proof(p_scope,p_request,p_writer,p_ciphertext);
$$;
create function public.studio_admin_proof(p_scope text, p_id uuid, p_booking uuid)
returns text language sql stable security invoker set search_path = '' as $$
  select studio_classes.admin_proof(p_scope,p_id,p_booking);
$$;
create function public.studio_admin_proofs(p_scope text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select studio_classes.admin_proofs(p_scope);
$$;

revoke all on function studio_classes.proof_status, public.studio_proof_status,
  studio_classes.submit_proof, public.studio_submit_proof,
  studio_classes.admin_proof, public.studio_admin_proof,
  studio_classes.admin_proofs, public.studio_admin_proofs from public, anon, authenticated;
grant execute on function studio_classes.proof_status, public.studio_proof_status,
  studio_classes.submit_proof, public.studio_submit_proof to anon, authenticated;
grant execute on function studio_classes.admin_proof, public.studio_admin_proof,
  studio_classes.admin_proofs, public.studio_admin_proofs to authenticated;

commit;
