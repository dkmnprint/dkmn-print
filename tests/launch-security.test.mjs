import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,readdirSync} from 'node:fs';
const evalScript=(file,window,extra={})=>vm.runInNewContext(readFileSync(file,'utf8'),{window,...extra});
test('captcha configuration disabled is safe, no script is loaded',async()=>{
 const window={DKMNCaptchaSiteKey:""};
 evalScript('captcha-auth.js',window);
 assert.deepEqual(Object.keys(await window.DKMNCaptcha.options(null,'studio_login')),[]);
});
test('configured CAPTCHA returns only a fresh token and destroys each challenge',async()=>{
 let count=0,removed=0,domRemoved=0;
 const window={DKMNCaptchaSiteKey:'public_test_key',turnstile:{render(_node,opts){assert.equal(opts.sitekey,'public_test_key');assert.equal(opts.action,'studio_login');opts.callback('token-'+(++count));return count;},remove(){removed++;}}};
 const document={createElement:()=>({setAttribute(){},style:{},remove(){domRemoved++;}})};
 evalScript('captcha-auth.js',window,{document,setTimeout,clearTimeout});
 const anchor={before(){}};
 assert.equal((await window.DKMNCaptcha.options(anchor,'studio_login')).captchaToken,'token-1');
 assert.equal((await window.DKMNCaptcha.options(anchor,'studio_login')).captchaToken,'token-2');
 assert.equal(removed,2);assert.equal(domRemoved,2);
});
test('captcha failure rejects without permitting request and resets for retry',async()=>{
 let bad=true;
 const window={DKMNCaptchaSiteKey:'public_test_key',turnstile:{render(_node,opts){bad?opts['error-callback']():opts.callback('ok');return 0;},remove(){}}};
 const document={createElement:()=>({setAttribute(){},style:{},remove(){}})};
 evalScript('captcha-auth.js',window,{document,setTimeout,clearTimeout});
 const anchor={before(){}};
 await assert.rejects(window.DKMNCaptcha.options(anchor,'studio_reset'),/CAPTCHA_UNAVAILABLE/);
 bad=false;assert.equal((await window.DKMNCaptcha.options(anchor,'studio_reset')).captchaToken,'ok');
});
test('only auth pages ship captcha integration with restricted source',()=>{
 let n=0;
 for(const p of readdirSync('.').filter(p=>p.endsWith('.html'))){
  const html=readFileSync(p,'utf8');
  if(html.includes('studio-1.js')||p==='teknik-servis.html'||p==='siparis.html'){
   n++;assert.match(html,/captcha-config\.js/);assert.match(html,/captcha-auth\.js/);assert.match(html,/frame-src 'self' https:\/\/challenges\.cloudflare\.com/);
  } else assert.doesNotMatch(html,/captcha-auth\.js/);
 }
 assert.equal(n,16);
});
const file=(name,type,bytes,size=bytes.length)=>({name,type,size,slice:()=>({arrayBuffer:async()=>Uint8Array.from(bytes).buffer})});
const window={};evalScript('quote-files.js',window);
const f=window.DKMNQuoteFiles;
test('model selections enforce extension, size and safe file names',()=>{
 assert.equal(f.modelError({name:'part.stl',size:200}),"");
 assert.notEqual(f.modelError({name:'part.stl.exe',size:200}),"");
 assert.notEqual(f.modelError({name:'part.stl',size:26*1024*1024}),"");
 assert.equal(f.safeName({name:'a\nb.stl'}),'a b.stl');
});
test('images enforce declared format, magic bytes, and size',async()=>{
 assert.equal(await f.imageError(file('x.png','image/png',[137,80,78,71,13,10,26,10])),'');
 assert.notEqual(await f.imageError(file('x.svg','image/svg+xml',[1,2,3])),'');
 assert.notEqual(await f.imageError(file('x.png','image/png',[1,2,3])),'');
 assert.notEqual(await f.imageError(file('x.png','image/png',[137,80,78,71,13,10,26,10],6000000)),'');
 assert.equal(await f.imageError(file('x.webp','image/webp',[82,73,70,70,0,0,0,0,87,69,66,80])),'');
});
test('mailto recipient cannot inject another recipient or header',()=>{
 assert.equal(f.emailOk('shop@example.com'),true);
 assert.equal(f.emailOk('shop@example.com?bcc=evil@example.com'),false);
 assert.equal(f.emailOk('shop@example.com\nevil@example.com'),false);
});
