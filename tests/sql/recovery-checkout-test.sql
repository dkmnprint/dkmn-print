-- Fresh restored fixture, transaction gates closed. Test with synthetic records only.
DO $$
BEGIN
 IF (SELECT count(*) FROM public.admin_users)<>1 OR (SELECT count(*) FROM public.studio_quote_vault)<>1 THEN RAISE EXCEPTION 'Auth FK rows not restored'; END IF;
 IF (SELECT count(*) FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid WHERE c.contype='f' AND c.convalidated AND t.relname IN ('admin_users','studio_quote_vault'))<>2 THEN RAISE EXCEPTION 'Auth FKs not validated'; END IF;
 IF has_function_privilege('anon','public.place_store_order(jsonb,jsonb)','EXECUTE') OR NOT has_function_privilege('authenticated','public.place_store_order(jsonb,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'RPC grants failed'; END IF;
 IF dkmn_private.storefront_display_settings()->>'checkout_enabled'<>'false' OR dkmn_private.storefront_display_settings()->>'checkout_iban' IS NOT NULL THEN RAISE EXCEPTION 'initial checkout or bank mask failed'; END IF;
END $$;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
SELECT set_config('request.jwt.claims','{"is_anonymous":false,"aal":"aal1"}',false);
DO $$ BEGIN
 IF NOT row_security_active('public.storefront_settings') OR EXISTS(SELECT 1 FROM public.storefront_settings) THEN RAISE EXCEPTION 'nonadmin settings visible'; END IF;
 BEGIN
  PERFORM public.place_store_order('{"customer_email":"customer@example.invalid"}','[]');
  RAISE EXCEPTION 'closed order accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Sipariş ödemesi henüz etkin değil.' THEN RAISE; END IF; END;
 BEGIN
  INSERT INTO public.repair_requests(customer_name,phone,device_type,device_model,service_type,description) VALUES ('Synthetic Customer','123456789','3d_printer','Synthetic','repair','Synthetic request');
  RAISE EXCEPTION 'closed repair accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
-- Synthetic admin authenticates with mocked AAL2; save bank and transaction flags.
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
SELECT set_config('request.jwt.claims','{"is_anonymous":false,"aal":"aal2"}',false);
UPDATE storefront_settings SET checkout_shipping_fee=10,checkout_bank_name='Synthetic bank',checkout_account_holder='Synthetic holder',checkout_iban='TR000000000000000000000000' WHERE id=1;
SELECT public.save_storefront_publication(1,'{"transactions_ready":true,"checkout_enabled":true}');
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
SELECT set_config('request.jwt.claims','{"is_anonymous":false,"aal":"aal1"}',false);
DO $$
DECLARE details jsonb := '{"customer_name":"Synthetic","customer_email":"customer@example.invalid","customer_phone":"123456789","shipping_address":"Synthetic","invoice_type":"individual","invoice_name":"Synthetic","invoice_address":"Synthetic","expected_total":110}';
result jsonb;
BEGIN
 BEGIN
  PERFORM public.place_store_order(details || '{"customer_email":"other@example.invalid"}','[{"id":1,"quantity":2}]');
  RAISE EXCEPTION 'mismatched email accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Doğrulanmış e-posta gerekli.' THEN RAISE; END IF; END;
 BEGIN
  PERFORM public.place_store_order(details || '{"expected_total":1}','[{"id":1,"quantity":2}]');
  RAISE EXCEPTION 'wrong total accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Sipariş tutarı değişti. Sepeti yenileyin.' THEN RAISE; END IF; END;
 result:=public.place_store_order(details,'[{"id":1,"quantity":2}]');
 IF result->>'reference' IS NULL OR (result->>'total')::numeric<>110 THEN RAISE EXCEPTION 'order result incorrect'; END IF;
 IF EXISTS(SELECT 1 FROM public.orders) OR EXISTS(SELECT 1 FROM public.order_items) THEN RAISE EXCEPTION 'nonadmin orders exposed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
SELECT set_config('request.jwt.claims','{"is_anonymous":false,"aal":"aal2"}',false);
SELECT public.save_storefront_publication(2,'{"transactions_ready":false}');
RESET ROLE;
DO $$ BEGIN
 IF (SELECT stock FROM public.products WHERE id=1)<>2 OR (SELECT count(*) FROM public.orders)<>1 OR (SELECT count(*) FROM public.order_items)<>1 THEN RAISE EXCEPTION 'reserved stock or line item incorrect'; END IF;
 IF dkmn_private.storefront_display_settings()->>'checkout_iban' IS NOT NULL OR (SELECT checkout_enabled OR repair_intake_enabled OR quote_enabled FROM public.storefront_settings WHERE id=1) THEN RAISE EXCEPTION 'final closure failed'; END IF;
END $$;
SELECT 'RESTORED_SYNTHETIC_SCHEMA_CHECKOUT_AND_RLS_PASSED';
