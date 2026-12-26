-- Private, minimal customer-facing repair receipts and owner-managed appointment slots.
create table public.repair_receipts (
 request_id uuid primary key references public.repair_requests(id) on delete cascade,
 owner_id uuid not null,
 created_at timestamptz not null,
 status text not null check(status in ('new','review','quoted','confirmed','in_service','completed','cancelled')),
 preferred_slot timestamp without time zone,
 confirmed_slot timestamp without time zone,
 quote_price numeric(12,2) check(quote_price>=0),
 approved_price numeric(12,2),
 approved_at timestamptz,
 check ((approved_price is null and approved_at is null) or (approved_price is not null and approved_at is not null and approved_price=quote_price))
);
alter table public.repair_receipts enable row level security;
revoke all on public.repair_receipts from public, anon, authenticated;
grant select (request_id,created_at,status,preferred_slot,confirmed_slot,quote_price,approved_price,approved_at) on public.repair_receipts to authenticated;
grant update (approved_price) on public.repair_receipts to authenticated;
create index repair_receipts_owner_date_idx on public.repair_receipts(owner_id,created_at desc);
create policy receipt_own_read on public.repair_receipts for select to authenticated using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy receipt_admin_read on public.repair_receipts for select to authenticated using ((select public.is_admin()));
create policy receipt_own_approval on public.repair_receipts for update to authenticated using (owner_id=(select auth.uid()) and status='quoted' and quote_price is not null and approved_price is null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false') with check (owner_id=(select auth.uid()) and status='quoted' and approved_price=quote_price);
create function dkmn_private.receipt_approval_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if current_user='authenticated' then
   if old.owner_id is distinct from auth.uid() or old.status<>'quoted' or old.approved_price is not null or old.quote_price is null or new.approved_price is distinct from old.quote_price then raise exception 'Quote not available'; end if;
   new.approved_at=now();
 end if;
 return new;
end; $$;
revoke all on function dkmn_private.receipt_approval_guard() from public,anon,authenticated;
create trigger receipt_approval_guard before update of approved_price on public.repair_receipts for each row execute function dkmn_private.receipt_approval_guard();
create function dkmn_private.sync_repair_receipt() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.repair_receipts(request_id,owner_id,created_at,status,preferred_slot,confirmed_slot,quote_price)
 values(new.id,new.user_id,new.created_at,new.status,new.preferred_slot,new.confirmed_slot,new.quote_price)
 on conflict(request_id) do update set status=excluded.status,preferred_slot=excluded.preferred_slot,confirmed_slot=excluded.confirmed_slot,quote_price=excluded.quote_price,
 approved_price=case when public.repair_receipts.quote_price is distinct from excluded.quote_price or excluded.status='cancelled' then null else public.repair_receipts.approved_price end,
 approved_at=case when public.repair_receipts.quote_price is distinct from excluded.quote_price or excluded.status='cancelled' then null else public.repair_receipts.approved_at end;
 return new;
end; $$;
revoke all on function dkmn_private.sync_repair_receipt() from public,anon,authenticated;
create trigger sync_repair_receipt after insert or update of status,quote_price,preferred_slot,confirmed_slot on public.repair_requests for each row execute function dkmn_private.sync_repair_receipt();
insert into public.repair_receipts(request_id,owner_id,created_at,status,preferred_slot,confirmed_slot,quote_price)
select id,user_id,created_at,status,preferred_slot,confirmed_slot,quote_price from public.repair_requests;
create table public.repair_slots (
 slot_at timestamp without time zone primary key check(extract(minute from slot_at) in (0,30) and extract(second from slot_at)=0),
 enabled boolean not null default true,
 booked boolean not null default false
);
alter table public.repair_slots enable row level security;
revoke all on public.repair_slots from public,anon,authenticated;
grant select on public.repair_slots to authenticated;
grant insert(slot_at) on public.repair_slots to authenticated;
grant update(enabled) on public.repair_slots to authenticated;
create policy repair_slots_customer_read on public.repair_slots for select to authenticated using (enabled and not booked and slot_at>now() at time zone 'Europe/Istanbul' and slot_at<=(now() at time zone 'Europe/Istanbul')+interval '90 days' and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy repair_slots_admin_read on public.repair_slots for select to authenticated using ((select public.is_admin()));
create policy repair_slots_admin_add on public.repair_slots for insert to authenticated with check ((select public.is_admin()) and slot_at>now() at time zone 'Europe/Istanbul' and slot_at<=(now() at time zone 'Europe/Istanbul')+interval '90 days' and not booked);
create policy repair_slots_admin_update on public.repair_slots for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create function dkmn_private.repair_slot_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare old_booked boolean=false; new_booked boolean=false;
begin
 if tg_op='INSERT' then
   if new.preferred_slot is not null and not exists (select 1 from public.repair_slots s where s.slot_at=new.preferred_slot and s.enabled and not s.booked) then raise exception 'Appointment slot unavailable'; end if;
   return new;
 end if;
 old_booked=old.status in ('confirmed','in_service') and old.confirmed_slot is not null;
 new_booked=new.status in ('confirmed','in_service') and new.confirmed_slot is not null;
 if new_booked and (not old_booked or new.confirmed_slot is distinct from old.confirmed_slot) then
   update public.repair_slots set booked=true where slot_at=new.confirmed_slot and enabled and not booked and slot_at>now() at time zone 'Europe/Istanbul';
   if not found then raise exception 'Appointment slot unavailable'; end if;
 end if;
 if old_booked and (not new_booked or old.confirmed_slot is distinct from new.confirmed_slot) then
   update public.repair_slots set booked=false where slot_at=old.confirmed_slot;
 end if;
 return new;
end; $$;
revoke all on function dkmn_private.repair_slot_guard() from public,anon,authenticated;
create trigger repair_slot_guard before insert or update of status,confirmed_slot on public.repair_requests for each row execute function dkmn_private.repair_slot_guard();
create table public.studio_activity (
 id uuid primary key default gen_random_uuid(),
 occurred_at timestamptz not null default now(),
 source text not null check(source in ('products','Katagori','orders','repair_requests','storefront_settings','repair_slots')),
 operation text not null check(operation in ('INSERT','UPDATE','DELETE'))
);
alter table public.studio_activity enable row level security;
revoke all on public.studio_activity from public,anon,authenticated;
grant select on public.studio_activity to authenticated;
create policy studio_activity_owner_read on public.studio_activity for select to authenticated using ((select public.is_admin()));
create index studio_activity_date_idx on public.studio_activity(occurred_at desc);
create function dkmn_private.log_studio_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (select public.is_admin()) or (tg_table_name='repair_requests' and tg_op='INSERT') then
  insert into public.studio_activity(source,operation) values(tg_table_name,tg_op);
 end if;
 if tg_op='DELETE' then return old; else return new; end if;
end; $$;
revoke all on function dkmn_private.log_studio_activity() from public,anon,authenticated;
create trigger studio_activity_products after insert or update or delete on public.products for each row execute function dkmn_private.log_studio_activity();
create trigger studio_activity_categories after insert or update or delete on public."Katagori" for each row execute function dkmn_private.log_studio_activity();
create trigger studio_activity_orders after insert or update or delete on public.orders for each row execute function dkmn_private.log_studio_activity();
create trigger studio_activity_repairs after insert or update or delete on public.repair_requests for each row execute function dkmn_private.log_studio_activity();
create trigger studio_activity_settings after insert or update or delete on public.storefront_settings for each row execute function dkmn_private.log_studio_activity();
create trigger studio_activity_slots after insert or update or delete on public.repair_slots for each row execute function dkmn_private.log_studio_activity();