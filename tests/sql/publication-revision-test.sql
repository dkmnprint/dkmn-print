-- Only disposable synthetic records are used.
DO $$
BEGIN
 if has_function_privilege('anon','public.save_storefront_publication(bigint,jsonb)','execute') then raise exception 'anon RPC grant'; end if;
 if has_column_privilege('authenticated','public.storefront_settings','checkout_enabled','update') then raise exception 'direct checkout grant retained'; end if;
END $$;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
SELECT set_config('request.jwt.claims','{"aal":"aal1"}',false);
DO $$ BEGIN
 begin
  perform public.save_storefront_publication(0,'{"transactions_ready":false}');
  raise exception 'aal1 save accepted';
 exception when insufficient_privilege then null; end;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
SELECT set_config('request.jwt.claims','{"aal":"aal2"}',false);
DO $$ BEGIN
 begin
  perform public.save_storefront_publication(0,'{"transactions_ready":false}');
  raise exception 'nonadmin save accepted';
 exception when insufficient_privilege then null; end;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
DO $$
DECLARE result jsonb;
BEGIN
 begin
  update public.storefront_settings set checkout_enabled=false where id=1;
  raise exception 'legacy direct write accepted';
 exception when insufficient_privilege then null; end;
 result:=public.save_storefront_publication(0,'{"transactions_ready":false}');
 if result->>'publication_revision' <> '1' or result->>'checkout_enabled'<>'false' or result->>'repair_intake_enabled'<>'false' or result->>'quote_enabled'<>'false' then raise exception 'pause not atomic'; end if;
END $$;
DO $$ BEGIN
 begin
  perform public.save_storefront_publication(0,'{"module_visibility":{"reviews":true}}');
  raise exception 'stale display edit accepted';
 exception when serialization_failure then null; end;
 if (select checkout_enabled or repair_intake_enabled or quote_enabled or transactions_ready from public.storefront_settings where id=1) then raise exception 'stale reopen'; end if;
 if (select module_visibility->>'reviews' from public.storefront_settings where id=1)<>'false' then raise exception 'stale partial write'; end if;
END $$;
-- A separate settings writer also invalidates the revision.
UPDATE public.storefront_settings SET checkout_shipping_fee=20 WHERE id=1;
DO $$
DECLARE result jsonb;
BEGIN
 begin
  perform public.save_storefront_publication(1,'{"show_new":false}');
  raise exception 'other writer did not invalidate stale tab';
 exception when serialization_failure then null; end;
 begin
  perform public.save_storefront_publication(2,'{"checkout_enabled":true}');
  raise exception 'locked checkout accepted';
 exception when raise_exception then if SQLERRM <> 'Önce güvenlik kilidini açın.' then raise; end if; end;
 result:=public.save_storefront_publication(2,'{"module_visibility":{"reviews":true}}');
 if result->'module_visibility'->>'reviews'<>'true' or result->'module_visibility'->>'future_module'<>'true' then raise exception 'visibility merge failed'; end if;
 result:=public.save_storefront_publication(3,'{"transactions_ready":true,"checkout_enabled":true}');
 if result->>'checkout_enabled'<>'true' or result->>'repair_intake_enabled'<>'false' then raise exception 'fresh explicit reopen failed'; end if;
 result:=public.save_storefront_publication(4,'{"transactions_ready":false}');
 if result->>'checkout_enabled'<>'false' or result->>'transactions_ready'<>'false' then raise exception 'final pause failed'; end if;
END $$;
RESET ROLE;
SELECT 'publication revision assertions passed';
