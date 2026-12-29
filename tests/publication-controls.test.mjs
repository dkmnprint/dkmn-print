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
 assert.match(admin,/data\[k\]!==patch\[k\]/);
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
