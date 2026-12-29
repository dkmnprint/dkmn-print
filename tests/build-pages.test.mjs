import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readdirSync,readFileSync,existsSync} from 'node:fs';
const pages=readdirSync('.').filter(p=>p.endsWith('.html'));
const publicPages=['index.html','hakkimizda.html','iletisim.html'];
const robots=/name="robots" content="noindex, nofollow"/;
const build=(vars={})=>execFileSync(process.execPath,['scripts/build-pages.mjs'],{env:{...process.env,PUBLIC_SITE_URL:'',TURNSTILE_SITE_KEY:'',ENABLE_SEARCH_INDEXING:'',CF_PAGES_BRANCH:'',SEARCH_SCOPE:'',...vars},stdio:'pipe'});
const read=p=>readFileSync(p,'utf8');
test('source and default builds disallow indexing, even if origin exists',()=>{
 for(const p of pages)assert.match(read(p),robots,p);
 build({PUBLIC_SITE_URL:'https://dkmnprint.pages.dev'});
 for(const p of pages)assert.match(read('dist/'+p),robots,p);
 assert.match(read('dist/_headers'),/X-Robots-Tag: noindex/);
 assert.equal(existsSync('dist/sitemap.xml'),false);
});
test('preview cannot enable indexing even with owner flag',()=>{
 build({PUBLIC_SITE_URL:'https://dkmnprint.pages.dev',ENABLE_SEARCH_INDEXING:'yes',CF_PAGES_BRANCH:'preview'});
 for(const p of pages)assert.match(read('dist/'+p),robots,p);
 assert.equal(existsSync('dist/sitemap.xml'),false);
});
test('approved promotional indexing is restricted to three informational pages',()=>{
 try {
 build({PUBLIC_SITE_URL:'https://dkmnprint.pages.dev',ENABLE_SEARCH_INDEXING:'yes',CF_PAGES_BRANCH:'main'});
 const sitemap=read('dist/sitemap.xml');
 assert.equal((sitemap.match(/<loc>/g)||[]).length,publicPages.length);
 for(const p of pages){
 const html=read('dist/'+p);
 if(publicPages.includes(p)){assert.doesNotMatch(html,robots,p);assert.match(html,/rel="canonical"/);}
 else{assert.match(html,robots,p);assert.ok(read('dist/_headers').includes('/'+p+'\n  X-Robots-Tag: noindex'));}
 }
 assert.match(read('dist/_headers'),/\/studio\.html\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store/);
 assert.match(read('dist/_headers'),/\/studio-yayin\.html\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store/);
 assert.throws(()=>build({ENABLE_SEARCH_INDEXING:'yes'}));
 assert.throws(()=>build({ENABLE_SEARCH_INDEXING:'yes',PUBLIC_SITE_URL:'https://example.com/path'}));
 }finally{build();}
});
test('public widget key is configured and versioned only in built assets',()=>{
 try {
   build({TURNSTILE_SITE_KEY:'public_test_key'});
   assert.match(read('dist/captcha-config.js'),/public_test_key/);
   assert.match(read('dist/studio.html'),/captcha-config\.js\?v=[a-f0-9]{12}/);
   assert.doesNotMatch(read('captcha-config.js'),/public_test_key/);
   assert.throws(()=>build({TURNSTILE_SITE_KEY:'bad key'}));
 }finally{build();}
});

test('Google ownership HTML tag is only in production builds, noindex remains',()=>{
 try{
 build();
 assert.match(read('dist/index.html'),/name="google-site-verification" content="[A-Za-z0-9_-]+"/);
 assert.match(read('dist/index.html'),robots);
 assert.doesNotMatch(read('index.html'),/name="google-site-verification"/);
 assert.equal(existsSync('dist/sitemap.xml'),false);
 build({CF_PAGES_BRANCH:'preview'});
 assert.doesNotMatch(read('dist/index.html'),/name="google-site-verification"/);
 }finally{build();}
});
