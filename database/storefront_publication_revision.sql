-- Run after storefront_publication_controls.sql. No readiness or intake flags are opened.
-- Every settings writer advances the revision; transaction flags can only be changed by the CAS RPC.
begin;
alter table public.storefront_settings add column publication_revision bigint not null default 0;
create function dkmn_private.bump_publication_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.publication_revision := old.publication_revision + 1;
  return new;
end;
$$;
revoke all on function dkmn_private.bump_publication_revision() from public,anon,authenticated;
create trigger storefront_publication_revision before update on public.storefront_settings
for each row execute function dkmn_private.bump_publication_revision();

create function dkmn_private.save_storefront_publication(p_expected_revision bigint,p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  cfg public.storefront_settings%rowtype;
  entry record;
  ready boolean;
  checkout boolean;
  repair boolean;
  quote boolean;
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'aal','') <> 'aal2'
    or not coalesce(dkmn_private.is_admin(),false) then
    raise insufficient_privilege using message='Güvenli yönetici oturumu gerekli.';
  end if;
  if p_expected_revision is null or p_expected_revision < 0 or p_patch is null
     or jsonb_typeof(p_patch) <> 'object' or octet_length(p_patch::text) > 2048
     or p_patch = '{}'::jsonb then
    raise exception 'Geçersiz ayarlar.';
  end if;
  for entry in select key,value from jsonb_each(p_patch) loop
    if entry.key = 'module_visibility' then
      if jsonb_typeof(entry.value) <> 'object' then raise exception 'Geçersiz görünürlük.'; end if;
      if exists(select 1 from jsonb_each(entry.value) as m(k,v)
          where m.k not in ('catalog','categories','preview','favorites','compare','highlights','reviews')
             or jsonb_typeof(m.v) <> 'boolean') then raise exception 'Geçersiz görünürlük.'; end if;
    elsif entry.key not in ('transactions_ready','checkout_enabled','repair_intake_enabled','quote_enabled','show_popular','show_new','estimate_enabled')
       or jsonb_typeof(entry.value) <> 'boolean' then raise exception 'Geçersiz ayar.'; end if;
  end loop;
  select * into cfg from public.storefront_settings where id=1 for update;
  if not found or cfg.publication_revision <> p_expected_revision then
    raise exception using errcode='40001',message='Ayarlar başka bir sekmede değişti. Yenileyip tekrar deneyin.';
  end if;
  ready := coalesce((p_patch->>'transactions_ready')::boolean,cfg.transactions_ready);
  checkout := ready and coalesce((p_patch->>'checkout_enabled')::boolean,cfg.checkout_enabled);
  repair := ready and coalesce((p_patch->>'repair_intake_enabled')::boolean,cfg.repair_intake_enabled);
  quote := ready and coalesce((p_patch->>'quote_enabled')::boolean,cfg.quote_enabled);
  if not ready and (coalesce((p_patch->>'checkout_enabled')::boolean,false)
      or coalesce((p_patch->>'repair_intake_enabled')::boolean,false)
      or coalesce((p_patch->>'quote_enabled')::boolean,false)) then
    raise exception 'Önce güvenlik kilidini açın.';
  end if;
  if coalesce((p_patch->>'estimate_enabled')::boolean,cfg.estimate_enabled)
    and (cfg.estimate_price_per_gram is null or cfg.estimate_price_per_hour is null or cfg.estimate_setup_fee is null
      or cfg.estimate_price_per_gram<0 or cfg.estimate_price_per_hour<0 or cfg.estimate_setup_fee<0) then
    raise exception 'Önce fiyat tahmini oranlarını kaydedin.';
  end if;
  update public.storefront_settings set
    transactions_ready=ready,checkout_enabled=checkout,repair_intake_enabled=repair,quote_enabled=quote,
    show_popular=coalesce((p_patch->>'show_popular')::boolean,cfg.show_popular),
    show_new=coalesce((p_patch->>'show_new')::boolean,cfg.show_new),
    estimate_enabled=coalesce((p_patch->>'estimate_enabled')::boolean,cfg.estimate_enabled),
    module_visibility=cfg.module_visibility || coalesce(p_patch->'module_visibility','{}'::jsonb)
  where id=1 and publication_revision=p_expected_revision returning * into cfg;
  if not found then raise exception using errcode='40001',message='Ayarlar başka bir sekmede değişti. Yenileyip tekrar deneyin.'; end if;
  return to_jsonb(cfg);
end;
$$;
revoke all on function dkmn_private.save_storefront_publication(bigint,jsonb) from public,anon,authenticated;
grant execute on function dkmn_private.save_storefront_publication(bigint,jsonb) to authenticated;
create function public.save_storefront_publication(p_expected_revision bigint,p_patch jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
  select dkmn_private.save_storefront_publication(p_expected_revision,p_patch);
$$;
revoke all on function public.save_storefront_publication(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.save_storefront_publication(bigint,jsonb) to authenticated;
-- Retire direct transaction writes, including from old cached Studio tabs. Other settings pages keep their existing grants.
revoke update(transactions_ready,checkout_enabled,repair_intake_enabled,quote_enabled) on public.storefront_settings from public,anon,authenticated;
commit;
