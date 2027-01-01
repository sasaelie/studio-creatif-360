-- À appliquer après gestion.sql. Le réglage et les instructions de paiement
-- ne font partie ni du contact public ni des données du calendrier.
begin;

create function studio_private.valid_iban(iban text)
returns boolean language plpgsql immutable strict security invoker set search_path = '' as $$
declare
  rearranged text := substr(iban, 5) || left(iban, 4);
  digit int;
  remainder int := 0;
  national bigint;
begin
  if iban collate "C" !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$' then return false; end if;
  if substr(iban,3,2)::int not between 2 and 98 then return false; end if;
  if left(iban,2) = 'BE' then
    if iban collate "C" !~ '^BE[0-9]{14}$' then return false; end if;
    national := substr(iban,5,10)::bigint;
    if national = 0 or (national - 1) % 97 + 1 <> right(iban,2)::int then return false; end if;
  end if;
  for i in 1..length(rearranged) loop
    digit := ascii(substr(rearranged,i,1)) - ascii('0');
    if digit >= 10 then
      remainder := (remainder * 100 + digit - 7) % 97;
    else
      remainder := (remainder * 10 + digit) % 97;
    end if;
  end loop;
  return remainder = 1;
end;
$$;
revoke all on function studio_private.valid_iban from public, anon, authenticated;

create table studio_private.bank_settings (
  scope text primary key check (scope in ('preview','production')),
  beneficiary text check (
    char_length(beneficiary) between 1 and 100 and trim(beneficiary) = beneficiary
    and beneficiary !~ '[[:cntrl:]<>]' and beneficiary ~ '[[:alnum:]]'
  ),
  iban text check (studio_private.valid_iban(iban)),
  revision uuid not null default gen_random_uuid(),
  check ((iban is null) = (beneficiary is null))
);
alter table studio_private.bank_settings enable row level security;
revoke all on studio_private.bank_settings from public, anon, authenticated;
insert into studio_private.bank_settings (scope) values ('preview'), ('production');

-- Chaque ouverture du formulaire charge une version, y compris au premier enregistrement.
create function studio_private.admin_bank(p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('beneficiary',beneficiary,'iban',iban,'revision',revision)
  from studio_private.bank_settings
  where scope = p_scope and studio_private.is_contact_admin();
$$;

create function studio_private.save_bank(p_scope text, p_beneficiary text, p_iban text, p_revision uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  if p_beneficiary is null or p_iban is null then
    raise invalid_parameter_value using message = 'Compte incomplet';
  end if;
  update studio_private.bank_settings
    set beneficiary = p_beneficiary, iban = p_iban, revision = gen_random_uuid()
    where scope = p_scope and revision = p_revision;
  return found;
end;
$$;

create function public.studio_admin_bank(p_scope text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select studio_private.admin_bank(p_scope);
$$;
create function public.studio_save_bank(p_scope text, p_beneficiary text, p_iban text, p_revision uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select studio_private.save_bank(p_scope,p_beneficiary,p_iban,p_revision);
$$;
revoke all on function studio_private.admin_bank, studio_private.save_bank,
  public.studio_admin_bank, public.studio_save_bank from public, anon, authenticated;
grant execute on function studio_private.admin_bank, studio_private.save_bank,
  public.studio_admin_bank, public.studio_save_bank to authenticated;

-- Conserver le destinataire d’un virement en cours dans la transaction de réservation.
-- La validation et le retrait de l’inscription suppriment la copie.
create table studio_private.bank_instructions (
  registration_id uuid primary key references studio_classes.registrations(id) on delete cascade,
  beneficiary text not null,
  iban text not null
);
alter table studio_private.bank_instructions enable row level security;
revoke all on studio_private.bank_instructions from public, anon, authenticated;

create function studio_private.keep_bank_instructions() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.paid then
    delete from studio_private.bank_instructions where registration_id = new.id;
  else
    insert into studio_private.bank_instructions(registration_id,beneficiary,iban)
      select new.id,b.beneficiary,b.iban from studio_private.bank_settings b
      join studio_classes.workshops w on w.scope = b.scope
      where w.id = new.workshop_id and w.price_cents > 0 and b.iban is not null;
  end if;
  return new;
end;
$$;
revoke all on function studio_private.keep_bank_instructions from public, anon, authenticated;
create trigger keep_bank_instructions after insert or update of paid on studio_classes.registrations
  for each row when (new.payment = 'virement') execute function studio_private.keep_bank_instructions();

create function studio_classes.bank_enabled(p_scope text) returns boolean
language sql stable security definer set search_path = '' as $$
  select iban is not null from studio_private.bank_settings where scope = p_scope;
$$;

-- Un seul contexte. Le billet porte le compte de l’inscription et non le compte actuel.
-- Une paire de champs nuls correspond à la configuration historique côté serveur.
-- Une réponse SQL nulle interdit d’afficher des instructions, y compris historiques.
create function studio_classes.bank_details(p_scope text, p_workshop uuid, p_request uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if p_workshop is not null and p_request is null then
    return (
      select jsonb_build_object('beneficiary',b.beneficiary,'iban',b.iban)
      from studio_classes.workshops w join studio_private.bank_settings b on b.scope = w.scope
      where w.id = p_workshop and w.scope = p_scope and not w.closed and w.starts_at > now()
        and w.price_cents > 0 and 'virement' = any(w.payments)
        and w.capacity > (select count(*) from studio_classes.registrations where workshop_id = w.id)
    );
  end if;
  if p_request is not null and p_workshop is null and studio_classes.ticket(p_scope,p_request) is not null then
    return (
      select jsonb_build_object('beneficiary',i.beneficiary,'iban',i.iban)
      from studio_classes.registrations r join studio_classes.workshops w on w.id = r.workshop_id
      left join studio_private.bank_instructions i on i.registration_id = r.id
      where r.request_id = p_request and w.scope = p_scope and w.price_cents > 0
        and r.payment = 'virement' and not r.paid
    );
  end if;
  return null;
end;
$$;

create function public.studio_bank_enabled(p_scope text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select studio_classes.bank_enabled(p_scope);
$$;
create function public.studio_bank_details(p_scope text,p_workshop uuid,p_request uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select studio_classes.bank_details(p_scope,p_workshop,p_request);
$$;
revoke all on function studio_classes.bank_enabled, studio_classes.bank_details,
  public.studio_bank_enabled, public.studio_bank_details from public, anon, authenticated;
grant execute on function studio_classes.bank_enabled, studio_classes.bank_details,
  public.studio_bank_enabled, public.studio_bank_details to anon, authenticated;
commit;
