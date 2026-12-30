import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync as read} from 'node:fs';
const sql=read('database/storefront_publication_controls.sql','utf8'),admin=read('studio-publication.js','utf8'),checkout=read('security-inline/siparis-1.js','utf8');
test('default transactions are locked, direct order writes require verified email and authenticated role',()=>{
 assert.match(sql,/transactions_ready boolean not null default false/);
 assert.match(sql,/transactions_ready or not \(checkout_enabled or repair_intake_enabled or quote_enabled\)/);
 assert.match(sql,/auth\.uid\(\) is null/);
 assert.match(sql,/email_confirmed_at is not null/);
 assert.match(sql,/lower\(verified_email\)/);
 assert.match(sql,/for share/);
 assert.match(sql,/not cfg\.transactions_ready/);
 assert.match(sql,/revoke all on function public\.place_store_order\(jsonb,jsonb\) from public,anon,authenticated/);
 assert.match(sql,/grant execute on function public\.place_store_order\(jsonb,jsonb\) to authenticated/);
 assert.match(sql,/as restrictive for insert/);
 assert.match(sql,/'checkout_bank_name',case when transactions_ready and checkout_enabled/);
});
test('owner panel requires MFA, explicit readiness and verify-after-save',()=>{
 assert.match(admin,/currentLevel==="aal2"/);
 assert.match(admin,/if\(!ready\)form\.elements\[key\]\.checked=false/);
 assert.match(admin,/window\.confirm\("İşletme/);
 assert.match(admin,/data\[k\]!==draft\[k\]/);
 assert.match(read('studio-merkez.html','utf8'),/href="studio-yayin.html"/);
 assert.match(checkout,/checkoutOpen\(\)&&!!verifiedEmail/);
 assert.match(checkout,/DKMNCaptcha.options\(btn,"checkout_email"\)/);
 assert.match(checkout,/client.auth.verifyOtp/);
});
test('public visibility uses server settings, not user-supplied HTML',()=>{
 const hiddenLink={href:'https://dkmnprint.pages.dev/teklif.html',hidden:false};
 const visibleLink={href:'https://dkmnprint.pages.dev/hakkimizda.html',hidden:false};
 const reviews={hidden:false};
 const window={},document={body:{hasAttribute:()=>true},querySelectorAll:()=>[hiddenLink,visibleLink],getElementById:id=>id==='musteri-yorumlari'?reviews:null};
 vm.runInNewContext(read('brand-content.js','utf8'),{window,document,URL,location:new URL('https://dkmnprint.pages.dev/')});
 window.DKMNBrand.applyVisibility({module_visibility:{reviews:false},quote_enabled:false});
 assert.equal(hiddenLink.hidden,true);assert.equal(visibleLink.hidden,false);assert.equal(reviews.hidden,true);
});

const revisionSql=read('database/storefront_publication_revision.sql','utf8');
test('publication server uses an atomic expected revision and retires stale direct writes',()=>{
 assert.match(revisionSql,/before update on public\.storefront_settings/i);
 assert.match(revisionSql,/new\.publication_revision := old\.publication_revision \+ 1/);
 assert.match(revisionSql,/where id=1 for update/);
 assert.match(revisionSql,/cfg\.publication_revision <> p_expected_revision/);
 assert.match(revisionSql,/where id=1 and publication_revision=p_expected_revision returning/);
 assert.match(revisionSql,/auth\.jwt\(\)->>'aal',''\) <> 'aal2'/);
 assert.match(revisionSql,/dkmn_private\.is_admin\(\)/);
 assert.match(revisionSql,/revoke update\(transactions_ready,checkout_enabled,repair_intake_enabled,quote_enabled\)/);
 assert.match(revisionSql,/revoke all on function public\.save_storefront_publication\(bigint,jsonb\) from public,anon,authenticated/);
});
function mockPanel(shared, confirmResult=true){
 const fields=['transactions_ready','checkout_enabled','repair_intake_enabled','quote_enabled','show_popular','show_new','estimate_enabled'];
 const keys=['catalog','categories','preview','favorites','compare','highlights','reviews'];
 const callbacks={},confirmations=[],writes=[];
 const elements=Object.fromEntries([...fields,...keys.map(k=>'mod_'+k)].map(k=>[k,{checked:false,disabled:false,addEventListener(name,fn){callbacks[k+'_'+name]=fn;}}]));
 const form={elements,hidden:true,addEventListener(name,fn){callbacks[name]=fn;}};
 const status={},save={disabled:false};
 const nodes={'dashboard':{hidden:false},'publication-form':form,'publication-status':status,'publication-lock':{},'publication-save':save,'publication-modules':{append(){}}};
 const document={getElementById:k=>nodes[k],createElement:()=>({append(){}}),createTextNode:t=>t};
 const client={
  auth:{mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:'aal2'}})}},
  from:()=>({select:()=>({eq:()=>({single:async()=>({data:structuredClone(shared.row)})})})}),
  rpc:async(name,args)=>{
   if(name==='is_admin')return {data:true};
   assert.equal(name,'save_storefront_publication');writes.push(structuredClone(args));
   if(args.p_expected_revision!==shared.row.publication_revision)return {data:null,error:{code:'40001'}};
   const patch=args.p_patch, {module_visibility,...rest}=patch;
   shared.row={...shared.row,...rest,module_visibility:{...shared.row.module_visibility,...module_visibility},publication_revision:shared.row.publication_revision+1};
   if(!shared.row.transactions_ready)Object.assign(shared.row,{checkout_enabled:false,repair_intake_enabled:false,quote_enabled:false});
   return {data:structuredClone(shared.row)};
  }
 };
 vm.runInNewContext(admin,{document,supabaseClient:client,window:{confirm:m=>{confirmations.push(m);return confirmResult;}},MutationObserver:class{observe(){}}});
 return {elements,form,status,save,writes,confirmations,change(key,value){elements[key].checked=value;callbacks[key+'_change']?.();},submit:()=>callbacks.submit({preventDefault(){}})};
}
const waitLoad=()=>new Promise(resolve=>setImmediate(resolve));
function settingsFixture(){return {row:{publication_revision:0,transactions_ready:true,checkout_enabled:true,repair_intake_enabled:true,quote_enabled:true,show_popular:true,show_new:true,estimate_enabled:false,module_visibility:{catalog:true,categories:true,preview:true,favorites:true,compare:true,highlights:false,reviews:false},checkout_bank_name:'Synthetic bank',checkout_account_holder:'Synthetic',checkout_iban:'TR'+'0'.repeat(24),checkout_shipping_fee:10}};}
test('two administrator tabs: unrelated stale edit cannot reopen transactions',async()=>{
 const shared=settingsFixture(),first=mockPanel(shared),second=mockPanel(shared);
 await waitLoad();assert.equal(first.form.hidden,false);assert.equal(second.form.hidden,false);
 first.change('transactions_ready',false);await first.submit();
 assert.equal(shared.row.transactions_ready,false);assert.equal(shared.row.checkout_enabled,false);assert.equal(shared.row.repair_intake_enabled,false);assert.equal(shared.row.quote_enabled,false);
 second.change('mod_reviews',true);await second.submit();
 assert.deepEqual(second.writes[0].p_patch,{module_visibility:{reviews:true}});
 assert.equal(shared.row.checkout_enabled,false);assert.equal(shared.row.repair_intake_enabled,false);assert.equal(shared.row.quote_enabled,false);
 assert.equal(shared.row.module_visibility.reviews,false);
 assert.match(second.status.textContent,/başka bir sekmede değişti/);assert.equal(second.save.disabled,true);assert.equal(second.confirmations.length,0);
 await second.submit();assert.equal(second.writes.length,1);
});
test('fresh deliberate reopen prompts; canceled reopen does not write',async()=>{
 const shared=settingsFixture();
 Object.assign(shared.row,{transactions_ready:false,checkout_enabled:false,repair_intake_enabled:false,quote_enabled:false});
 const canceled=mockPanel(shared,false);await waitLoad();
 canceled.change('transactions_ready',true);canceled.change('checkout_enabled',true);await canceled.submit();
 assert.equal(canceled.confirmations.length,1);assert.equal(canceled.writes.length,0);assert.equal(shared.row.checkout_enabled,false);
 const fresh=mockPanel(shared);await waitLoad();
 fresh.change('transactions_ready',true);fresh.change('checkout_enabled',true);await fresh.submit();
 assert.equal(fresh.confirmations.length,2);assert.deepEqual(fresh.writes[0].p_patch,{transactions_ready:true,checkout_enabled:true});
 assert.equal(shared.row.checkout_enabled,true);assert.equal(shared.row.repair_intake_enabled,false);
 assert.match(fresh.status.textContent,/doğrulandı/);
});
test('unrelated current edit preserves unknown visibility keys and no-op does not write',async()=>{
 const shared=settingsFixture();shared.row.module_visibility.future_module=true;
 const panel=mockPanel(shared);await waitLoad();await panel.submit();assert.equal(panel.writes.length,0);
 panel.change('mod_reviews',true);await panel.submit();
 assert.deepEqual(panel.writes[0].p_patch,{module_visibility:{reviews:true}});
 assert.equal(shared.row.module_visibility.future_module,true);assert.equal(shared.row.checkout_enabled,true);assert.equal(panel.confirmations.length,0);
});
