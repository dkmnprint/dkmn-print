-- Owner-controlled publication switches. No transactions enabled by this migration.
alter table public.storefront_settings
 add column if not exists transactions_ready boolean not null default false,
 add column if not exists repair_intake_enabled boolean not null default false,
 add column if not exists quote_enabled boolean not null default false,
 add column if not exists module_visibility jsonb not null default '{"catalog":true,"categories":true,"preview":true,"favorites":true,"compare":true,"highlights":false,"reviews":false}'::jsonb;
alter table public.storefront_settings
 add constraint dkmn_module_visibility_object check (jsonb_typeof(module_visibility)='object' and octet_length(module_visibility::text)<2048),
 add constraint dkmn_transaction_ready_check check (transactions_ready or not (checkout_enabled or repair_intake_enabled or quote_enabled)),
 add constraint dkmn_checkout_ready_check check (not checkout_enabled or (checkout_shipping_fee is not null and checkout_shipping_fee>=0 and nullif(trim(checkout_bank_name),'') is not null and nullif(trim(checkout_account_holder),'') is not null and checkout_iban is not null and checkout_iban ~ '^TR[0-9]{24}$'));
grant update(transactions_ready,repair_intake_enabled,quote_enabled,module_visibility) on public.storefront_settings to authenticated;
CREATE OR REPLACE FUNCTION dkmn_private.storefront_display_settings()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select jsonb_build_object('id',id,'show_popular',show_popular,'show_new',show_new,'popular_position',popular_position,'new_position',new_position,
 'checkout_enabled',transactions_ready and checkout_enabled,'checkout_shipping_fee',checkout_shipping_fee,
 'checkout_bank_name',case when transactions_ready and checkout_enabled then checkout_bank_name end,
 'checkout_account_holder',case when transactions_ready and checkout_enabled then checkout_account_holder end,
 'checkout_iban',case when transactions_ready and checkout_enabled then checkout_iban end,
 'repair_intake_enabled',transactions_ready and repair_intake_enabled,'quote_enabled',transactions_ready and quote_enabled,
 'module_visibility',module_visibility,
 'home_content',home_content,'estimate_enabled',estimate_enabled,'estimate_price_per_gram',estimate_price_per_gram,'estimate_price_per_hour',estimate_price_per_hour,'estimate_setup_fee',estimate_setup_fee)
 from public.storefront_settings where id=1;
$function$;

CREATE OR REPLACE FUNCTION dkmn_private.place_store_order(p_details jsonb, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cfg public.storefront_settings%rowtype;
  product public.products%rowtype;
  item record;
  line jsonb;
  snapshots jsonb := '[]'::jsonb;
  subtotal_amount numeric := 0;
  order_id_value bigint;
  reference_value text;
  verified_email text;
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'E-posta doğrulaması gerekli.'; end if;
  select u.email into verified_email from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null;
  if verified_email is null or lower(trim(coalesce(p_details->>'customer_email','')))<>lower(verified_email) then raise exception 'Doğrulanmış e-posta gerekli.'; end if;
  if octet_length(p_details::text)>24000 or octet_length(p_items::text)>16000 then raise exception 'Sipariş çok uzun.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,8152));
  if (select count(*) from public.orders where lower(customer_email)=lower(verified_email) and created_at>now()-interval '24 hours')>=5 then raise exception 'Günlük sipariş sınırı.'; end if;
  select * into cfg from public.storefront_settings where id = 1 for share;
  if not found or not coalesce(cfg.checkout_enabled,false) or not cfg.transactions_ready
    or cfg.checkout_shipping_fee is null or cfg.checkout_shipping_fee < 0
    or nullif(trim(cfg.checkout_bank_name),'') is null
    or nullif(trim(cfg.checkout_account_holder),'') is null
    or nullif(trim(cfg.checkout_iban),'') is null then
    raise exception 'Sipariş ödemesi henüz etkin değil.';
  end if;
  if jsonb_typeof(p_details) is distinct from 'object'
    or nullif(trim(p_details->>'customer_name'),'') is null
    or nullif(trim(p_details->>'customer_phone'),'') is null
    or nullif(trim(p_details->>'customer_email'),'') is null
    or nullif(trim(p_details->>'shipping_address'),'') is null
    or nullif(trim(p_details->>'invoice_name'),'') is null
    or nullif(trim(p_details->>'invoice_address'),'') is null
    or coalesce(p_details->>'invoice_type','') not in ('individual','company') then
    raise exception 'Teslimat ve fatura bilgilerini tamamlayın.';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Sepet geçersiz.';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 100 then
    raise exception 'Sepet geçersiz.';
  end if;
  if exists(select 1 from jsonb_array_elements(p_items) e
    where coalesce(e->>'id','') !~ '^[0-9]{1,15}$'
       or coalesce(e->>'quantity','') !~ '^[0-9]{1,3}$') then
    raise exception 'Ürün veya adet geçersiz.';
  end if;
  for item in
    select (e->>'id')::bigint as product_id, sum((e->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) e
    group by (e->>'id')::bigint order by (e->>'id')::bigint
  loop
    if item.quantity < 1 or item.quantity > 100 then raise exception 'Adet geçersiz.'; end if;
    select * into product from public.products where id=item.product_id and is_active=true for update;
    if not found then raise exception 'Ürün bulunamadı.'; end if;
    if coalesce(product.stock,0) < item.quantity or product.price is null or product.price < 0 then
      raise exception 'Ürün stoğu veya fiyatı uygun değil.';
    end if;
    subtotal_amount := subtotal_amount + product.price * item.quantity;
    snapshots := snapshots || jsonb_build_array(jsonb_build_object(
      'id',product.id,'name',product.name,'price',product.price,'quantity',item.quantity));
  end loop;
  if (p_details->>'expected_total')::numeric is distinct from round(subtotal_amount+cfg.checkout_shipping_fee,2) then
    raise exception 'Sipariş tutarı değişti. Sepeti yenileyin.';
  end if;
  insert into public.orders(customer_name,customer_email,customer_phone,shipping_address,
    customer_note,invoice_type,invoice_name,invoice_address,invoice_tax_office,
    invoice_tax_number,payment_method,status,payment_status,subtotal,shipping_fee,total,stock_reserved)
  values(trim(p_details->>'customer_name'),trim(p_details->>'customer_email'),
    trim(p_details->>'customer_phone'),trim(p_details->>'shipping_address'),
    nullif(p_details->>'customer_note',''),p_details->>'invoice_type',p_details->>'invoice_name',
    p_details->>'invoice_address',nullif(p_details->>'invoice_tax_office',''),
    nullif(p_details->>'invoice_tax_number',''),'bank_transfer','pending','unpaid',
    subtotal_amount,cfg.checkout_shipping_fee,subtotal_amount+cfg.checkout_shipping_fee,true)
  returning id,order_reference into order_id_value,reference_value;
  for line in select value from jsonb_array_elements(snapshots) loop
    insert into public.order_items(order_id,product_id,product_name,unit_price,quantity)
    values(order_id_value,(line->>'id')::bigint,line->>'name',(line->>'price')::numeric,(line->>'quantity')::integer);
    update public.products set stock=stock-(line->>'quantity')::integer where id=(line->>'id')::bigint;
  end loop;
  return jsonb_build_object('reference',reference_value,'subtotal',subtotal_amount,
    'shipping_fee',cfg.checkout_shipping_fee,'total',subtotal_amount+cfg.checkout_shipping_fee);
end;
$function$;

revoke all on function dkmn_private.place_store_order(jsonb,jsonb) from public,anon,authenticated;
grant execute on function dkmn_private.place_store_order(jsonb,jsonb) to authenticated;
create or replace function public.place_store_order(p_details jsonb,p_items jsonb) returns jsonb language sql security invoker set search_path to ''
as $$ select dkmn_private.place_store_order(p_details,p_items); $$;
revoke all on function public.place_store_order(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.place_store_order(jsonb,jsonb) to authenticated;
-- Restrictive RLS: a verified customer still cannot create a new service request while closed.
create or replace function dkmn_private.repair_intake_open() returns boolean language sql stable security definer set search_path to ''
as $$ select coalesce((select transactions_ready and repair_intake_enabled from public.storefront_settings where id=1),false); $$;
revoke all on function dkmn_private.repair_intake_open() from public,anon,authenticated;
grant execute on function dkmn_private.repair_intake_open() to anon,authenticated;
drop policy if exists repair_promo_pause_insert on public.repair_requests;
create policy repair_promo_pause_insert on public.repair_requests as restrictive for insert to anon,authenticated with check ((select dkmn_private.repair_intake_open()));

