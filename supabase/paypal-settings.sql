-- À appliquer après gestion.sql. PayPal reste désactivé jusqu’à la validation
-- du profil de l’ASBL dans l’administration de chaque environnement.
begin;

create table studio_private.paypal_settings (
  scope text primary key check (scope in ('preview','production')),
  handle text check (handle collate "C" ~ '^[A-Za-z0-9]{1,20}$'),
  revision uuid not null default gen_random_uuid()
);
alter table studio_private.paypal_settings enable row level security;
revoke all on studio_private.paypal_settings from public, anon, authenticated;
insert into studio_private.paypal_settings (scope) values ('preview'), ('production');

create function studio_private.admin_paypal(p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('handle',handle,'revision',revision)
  from studio_private.paypal_settings
  where scope = p_scope and studio_private.is_contact_admin();
$$;

-- Une valeur nulle désactive les nouvelles demandes. Une révision obsolète
-- laisse le réglage intact, y compris si un autre administrateur vient de le vider.
create function studio_private.save_paypal(p_scope text, p_handle text, p_revision uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not studio_private.is_contact_admin() then
    raise insufficient_privilege using message = 'Accès administrateur requis';
  end if;
  update studio_private.paypal_settings
    set handle = p_handle, revision = gen_random_uuid()
    where scope = p_scope and revision = p_revision;
  return found;
end;
$$;

create function public.studio_admin_paypal(p_scope text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select studio_private.admin_paypal(p_scope);
$$;
create function public.studio_save_paypal(p_scope text, p_handle text, p_revision uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select studio_private.save_paypal(p_scope,p_handle,p_revision);
$$;
revoke all on function studio_private.admin_paypal, studio_private.save_paypal,
  public.studio_admin_paypal, public.studio_save_paypal from public, anon, authenticated;
grant execute on function studio_private.admin_paypal, studio_private.save_paypal,
  public.studio_admin_paypal, public.studio_save_paypal to authenticated;

-- Seul le profil de l’ASBL est figé pour une demande en attente.
create table studio_private.paypal_instructions (
  registration_id uuid primary key references studio_classes.registrations(id) on delete cascade,
  handle text not null
);
alter table studio_private.paypal_instructions enable row level security;
revoke all on studio_private.paypal_instructions from public, anon, authenticated;

-- Les fonctions de réservation et de validation existantes effectuent ces
-- écritures dans leur transaction, sous les droits de leur propriétaire.
create function studio_private.keep_paypal_instructions() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  recipient text;
begin
  if new.paid then
    delete from studio_private.paypal_instructions where registration_id = new.id;
  elsif tg_op = 'INSERT' then
    -- Verrouiller le réglage le temps de réserver. Un ancien formulaire ne
    -- peut pas retenir une place payante après la désactivation du profil.
    select p.handle into recipient
      from studio_classes.workshops w
      join studio_private.paypal_settings p on p.scope = w.scope
      where w.id = new.workshop_id and w.price_cents > 0
      for share of p;
    if not found and exists (
      select 1 from studio_classes.workshops where id = new.workshop_id and price_cents = 0
    ) then return new; end if;
    if recipient is null then
      raise invalid_parameter_value using message = 'Règlement PayPal indisponible';
    end if;
    insert into studio_private.paypal_instructions(registration_id,handle)
      values (new.id,recipient);
  end if;
  return new;
end;
$$;
revoke all on function studio_private.keep_paypal_instructions from public, anon, authenticated;
create trigger keep_paypal_instructions after insert or update of paid on studio_classes.registrations
  for each row when (new.payment = 'paypal') execute function studio_private.keep_paypal_instructions();

create function studio_classes.paypal_enabled(p_scope text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from studio_private.paypal_settings where scope = p_scope and handle is not null
  );
$$;

-- Une demande antérieure à la migration peut avoir un profil historique
-- absent de la base. Ne jamais lui substituer le réglage courant.
create function studio_classes.paypal_details(p_scope text,p_request uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('handle',i.handle)
  from studio_classes.registrations r
  join studio_classes.workshops w on w.id = r.workshop_id
  left join studio_private.paypal_instructions i on i.registration_id = r.id
  where w.scope = p_scope and r.request_id = p_request and r.payment = 'paypal'
    and not r.paid and w.price_cents > 0
    and studio_classes.ticket(p_scope,p_request) is not null;
$$;

create function public.studio_paypal_enabled(p_scope text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select studio_classes.paypal_enabled(p_scope);
$$;
create function public.studio_paypal_details(p_scope text,p_request uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select studio_classes.paypal_details(p_scope,p_request);
$$;
revoke all on function studio_classes.paypal_enabled, studio_classes.paypal_details,
  public.studio_paypal_enabled, public.studio_paypal_details from public, anon, authenticated;
grant execute on function studio_classes.paypal_enabled, studio_classes.paypal_details,
  public.studio_paypal_enabled, public.studio_paypal_details to anon, authenticated;

commit;
