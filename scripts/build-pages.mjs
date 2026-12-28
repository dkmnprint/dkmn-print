// Cloudflare Pages build: explicitly allowlist public web assets.
import { mkdir, readFile, writeFile, rm, realpath, lstat } from "node:fs/promises";
import { resolve, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const dist=resolve(root,"dist");
const files=[
  "brand-content.css",
  "brand-content.js",
  "brand.css",
  "cart-state.js",
  "captcha-config.js",
  "captcha-auth.js",
  "category-tiles.svg",
  "collection.css",
  "collections.js",
  "compare.js",
  "dkmn-help.css",
  "dkmn-help.js",
  "dkmn-logo.svg",
  "estimate-rates.json",
  "favoriler.html",
  "favorites.js",
  "fis-kaydet.js",
  "fiyat-tahmini.html",
  "fiyat-tahmini.js",
  "hakkimizda.html",
  "hero-vase.svg",
  "hesap-panel.js",
  "hesap.html",
  "hesaplayici.html",
  "hesaplayici.js",
  "home-highlights.css",
  "home-highlights.js",
  "home-highlights.json",
  "iletisim.html",
  "index.html",
  "karsilastir.html",
  "kategori-listesi.html",
  "kategori.html",
  "onizleme.html",
  "populer-urunler.html",
  "product-placeholder.svg",
  "security-inline/favoriler-1.js",
  "security-inline/index-1.js",
  "security-inline/index-2.js",
  "security-inline/karsilastir-1.js",
  "security-inline/kategori-1.js",
  "security-inline/kategori-listesi-1.js",
  "security-inline/onizleme-1.js",
  "security-inline/onizleme-2.js",
  "security-inline/populer-urunler-1.js",
  "security-inline/populer-urunler-2.js",
  "security-inline/sepet-1.js",
  "security-inline/siparis-1.js",
  "security-inline/studio-1.js",
  "security-inline/studio-shorts-taslak-1.js",
  "security-inline/taksit-analiz-1.js",
  "security-inline/urunler-1.js",
  "security-inline/yeni-urunler-1.js",
  "security-inline/yeni-urunler-2.js",
  "sepet.html",
  "siparis.html",
  "storefront-navigation.css",
  "storefront.css",
  "storefront.js",
  "studio-3d.html",
  "studio-acilis.html",
  "studio-activity.js",
  "studio-brand.css",
  "studio-brand.js",
  "studio-center.css",
  "studio-center.js",
  "studio-collections.js",
  "studio-fiyat.html",
  "studio-gecmis.html",
  "studio-guvenlik.html",
  "studio-icerik-taslak.html",
  "studio-icerik-taslak.js",
  "studio-kategoriler.html",
  "studio-launch.js",
  "studio-markam.html",
  "studio-merkez.html",
  "studio-odeme.html",
  "studio-production.js",
  "studio-repair.js",
  "studio-route.js",
  "studio-satis.html",
  "studio-servis.html",
  "studio-shorts-taslak.html",
  "studio-siparisler.html",
  "studio-teklifler.html",
  "studio-teklifler.js",
  "studio-uretim.html",
  "studio-urunler.html",
  "studio-workspace.css",
  "studio-workspace.js",
  "studio.html",
  "taksit-analiz.html",
  "teklif.html",
  "teklif.js",
  "quote-files.js",
  "teknik-servis.css",
  "teknik-servis.html",
  "teknik-servis.js",
  "urun-detay.html",
  "urun-detay.js",
  "urunler.html",
  "viewer.js",
  "yeni-urunler.html"
];
const verificationFile="googlebb0b653cdcc9b2f5.html";
const privatePages=["favoriler.html","hesap.html","hesaplayici.html","karsilastir.html","onizleme.html","sepet.html","siparis.html","studio-3d.html","studio-acilis.html","studio-fiyat.html","studio-gecmis.html","studio-guvenlik.html","studio-icerik-taslak.html","studio-kategoriler.html","studio-markam.html","studio-merkez.html","studio-odeme.html","studio-satis.html","studio-servis.html","studio-shorts-taslak.html","studio-siparisler.html","studio-teklifler.html","studio-uretim.html","studio-urunler.html","studio.html","taksit-analiz.html"];
const indexPages=["index.html","urunler.html","kategori-listesi.html","hakkimizda.html","iletisim.html","teknik-servis.html","teklif.html","fiyat-tahmini.html"];
const captchaSiteKey=process.env.TURNSTILE_SITE_KEY||"";
if(captchaSiteKey&&!/^[A-Za-z0-9_-]{10,128}$/.test(captchaSiteKey))throw new Error("TURNSTILE_SITE_KEY must be a public widget key");
const input=process.env.PUBLIC_SITE_URL||"";
const production=!process.env.CF_PAGES_BRANCH||process.env.CF_PAGES_BRANCH==="main";
const indexingApproved=process.env.ENABLE_SEARCH_INDEXING==="yes";
let origin="";
if(indexingApproved&&production){
 if(!input)throw new Error("PUBLIC_SITE_URL required when indexing is enabled");
 const u=new URL(input);
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.pathname!=="/"||u.search||u.hash)throw new Error("PUBLIC_SITE_URL must be a bare HTTPS origin");
 origin=u.origin;
}
const cleanPath=p=>p==="index.html"?"/":"/"+p.replace(/\.html$/,"");
const baseHeaders="/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'none'\n"+(!origin?"  X-Robots-Tag: noindex, nofollow\n":"");
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
for(const name of files){
 const src=resolve(root,name);
 const target=resolve(dist,name);
 if(!src.startsWith(root+sep)||!target.startsWith(dist+sep)||(await lstat(src)).isSymbolicLink()||await realpath(src)!==src)throw new Error("Unsafe source: "+name);
 let content=await readFile(src);
 if(name==="captcha-config.js")content=Buffer.from("window.DKMNCaptchaSiteKey = "+JSON.stringify(captchaSiteKey)+";\n");
 if(name.endsWith(".html")){
  let html=content.toString("utf8");
  const captchaVersion=createHash("sha256").update(captchaSiteKey).digest("hex").slice(0,12);
  html=html.replaceAll("captcha-config.js?v=1","captcha-config.js?v="+captchaVersion);
  const robots=/<meta[^>]*name=["']robots["'][^>]*>/gi;
  html=html.replace(robots,"");
  if(!origin||!indexPages.includes(name))html=html.replace(/<head(?:\s[^>]*)?>/i,x=>x+'\n<meta name="robots" content="noindex, nofollow">');
  if(origin&&indexPages.includes(name)&&!/<link[^>]*rel=["']canonical["']/i.test(html))html=html.replace(/<head(?:\s[^>]*)?>/i,x=>x+'\n<link rel="canonical" href="'+origin+cleanPath(name)+'">');
  content=Buffer.from(html);
 }
 await mkdir(dirname(target),{recursive:true});
 await writeFile(target,content);
}
const restrictedPages=files.filter(p=>p.endsWith(".html")&&!indexPages.includes(p));
const rules=restrictedPages.flatMap(name=>["/"+name,cleanPath(name)].map(p=>p+"\n  X-Robots-Tag: noindex, nofollow\n"+(privatePages.includes(name)?"  Cache-Control: no-store\n":""))).join("\n");
const verificationData=await readFile(resolve(root,"verification",verificationFile));
if(verificationData.toString("utf8").trim()!=="google-site-verification: "+verificationFile)throw new Error("Invalid Google verification file");
await writeFile(resolve(dist,verificationFile),verificationData);
await writeFile(resolve(dist,"_headers"),baseHeaders+"\n"+rules+"\n/"+verificationFile+"\n  X-Robots-Tag: noindex, nofollow\n");
await writeFile(resolve(dist,"robots.txt"),"User-agent: *\nAllow: /\n"+(origin?"Sitemap: "+origin+"/sitemap.xml\n":""));
if(origin)await writeFile(resolve(dist,"sitemap.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+indexPages.map(p=>"  <url><loc>"+origin+cleanPath(p)+"</loc></url>").join("\n")+'\n</urlset>\n');
console.log("Published static assets: "+files.length+"; search indexing: "+(origin?"configured":"disabled pending verified hostname"));
