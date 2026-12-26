create table public.repair_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid(),
 created_at timestamptz not null default now(),
 customer_name text not null check (char_length(btrim(customer_name)) between 2 and 100),
 phone text not null check (phone ~ '^[+0-9 ()-]{7,25}$' and length(regexp_replace(phone,'[^0-9]','','g')) between 7 and 15),
 device_type text not null check (device_type in ('3d_printer','other')),
 device_model text not null check (char_length(btrim(device_model)) between 2 and 120),
 service_type text not null check (service_type in ('repair','quote','maintenance','appointment')),
 description text not null check (char_length(btrim(description)) between 10 and 2000),
 preferred_slot timestamp without time zone,
 confirmed_slot timestamp without time zone,
 status text not null default 'new' check (status in ('new','review','quoted','confirmed','in_service','completed','cancelled')),
 quote_price numeric(12,2) check (quote_price >= 0 and quote_price <= 10000000),
 admin_note text check (char_length(admin_note)<=2000),
 check (service_type <> 'appointment' or preferred_slot is not null),
 check (status <> 'confirmed' or confirmed_slot is not null)
);
alter table public.repair_requests enable row level security;
revoke all on public.repair_requests from public, anon, authenticated;
grant insert (customer_name,phone,device_type,device_model,service_type,description,preferred_slot) on public.repair_requests to authenticated;
grant select on public.repair_requests to authenticated;
grant update (status,quote_price,confirmed_slot,admin_note) on public.repair_requests to authenticated;
create policy repair_customer_insert on public.repair_requests for insert to authenticated with check (user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and status='new' and quote_price is null and confirmed_slot is null and admin_note is null);
create policy repair_owner_read on public.repair_requests for select to authenticated using ((select public.is_admin()));
create policy repair_owner_update on public.repair_requests for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create index repair_requests_user_created_idx on public.repair_requests(user_id,created_at);
create unique index repair_confirmed_slot_unique on public.repair_requests(confirmed_slot) where status in ('confirmed','in_service') and confirmed_slot is not null;
create function dkmn_private.repair_intake_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.user_id is distinct from auth.uid() or not exists (select 1 from auth.users u where u.id=new.user_id and u.email_confirmed_at is not null and u.email is not null) then raise exception 'Verified email required'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,8163));
 if (select count(*) from public.repair_requests where user_id=new.user_id and created_at > now()-interval '24 hours') >= 3 then raise exception 'Daily request limit reached'; end if;
 if new.preferred_slot is not null and (new.preferred_slot <= (now() at time zone 'Europe/Istanbul') or new.preferred_slot > (now() at time zone 'Europe/Istanbul')+interval '90 days') then raise exception 'Invalid appointment date'; end if;
 return new;
end; $$;
revoke all on function dkmn_private.repair_intake_guard() from public, anon, authenticated;
create trigger repair_intake_guard before insert on public.repair_requests for each row execute function dkmn_private.repair_intake_guard();