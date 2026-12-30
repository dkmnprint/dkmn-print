-- Isolated synthetic fixture; never run against a production database.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create schema dkmn_private;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb) $$;
create function dkmn_private.is_admin() returns boolean language sql stable as $$ select auth.uid()='00000000-0000-4000-8000-000000000001'::uuid $$;
grant usage on schema auth,dkmn_private to anon,authenticated;
create table public.storefront_settings(
 id integer primary key,
 transactions_ready boolean not null default false,
 checkout_enabled boolean not null default false,
 repair_intake_enabled boolean not null default false,
 quote_enabled boolean not null default false,
 show_popular boolean not null default true,
 show_new boolean not null default true,
 estimate_enabled boolean not null default false,
 estimate_price_per_gram numeric, estimate_price_per_hour numeric, estimate_setup_fee numeric,
 checkout_shipping_fee numeric, checkout_bank_name text, checkout_account_holder text, checkout_iban text,
 module_visibility jsonb not null default '{"reviews":false,"future_module":true}'::jsonb,
 check (transactions_ready or not(checkout_enabled or repair_intake_enabled or quote_enabled)),
 check (not checkout_enabled or (checkout_shipping_fee is not null and checkout_shipping_fee>=0 and nullif(trim(checkout_bank_name),'') is not null and nullif(trim(checkout_account_holder),'') is not null and checkout_iban ~ '^TR[0-9]{24}$'))
);
alter table public.storefront_settings enable row level security;
grant select on public.storefront_settings to authenticated;
grant update(transactions_ready,checkout_enabled,repair_intake_enabled,quote_enabled,show_popular,show_new,estimate_enabled,checkout_shipping_fee,module_visibility) on public.storefront_settings to authenticated;
create policy admin_read on public.storefront_settings for select to authenticated using (dkmn_private.is_admin());
create policy admin_update on public.storefront_settings for update to authenticated using (dkmn_private.is_admin()) with check (dkmn_private.is_admin());
insert into public.storefront_settings(id,transactions_ready,checkout_enabled,repair_intake_enabled,quote_enabled,checkout_shipping_fee,checkout_bank_name,checkout_account_holder,checkout_iban)
values(1,true,true,true,true,10,'Synthetic bank','Synthetic owner','TR000000000000000000000000');
