(() => {
const defaults={name:"DKMN PRINT",aboutTitle:"Hakkımızda",aboutText:"Amacımız yaratıcı fikirleri ulaşılabilir, kaliteli ve özenli 3D baskı ürünlerine dönüştürmek.",contactTitle:"Birlikte üretelim.",contactText:"Özel ölçü, kişiselleştirme veya ürün taleplerin için teklif oluşturabilirsin.",email:"",phone:"",address:"",hours:"",logoData:""};
const sdk=()=>window.supabase?Promise.resolve():new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0";s.onload=resolve;s.onerror=reject;document.head.append(s);});
let clientPromise;
function client(){return clientPromise ||= sdk().then(()=>typeof supabaseClient!=="undefined"?supabaseClient:window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu"));}
async function settings(){const c=await client();const {data,error}=await c.rpc("storefront_display_settings");if(error)throw error;return data||{};}
async function read(){return (await settings()).home_content||{};}
function apply(raw){
 const b={...defaults,...raw};
 document.querySelectorAll("[data-brand-text]").forEach(el=>{const k=el.dataset.brandText;if(typeof b[k]==="string")el.textContent=b[k];});
 document.querySelectorAll("[data-brand-contact]").forEach(el=>{const k=el.dataset.brandContact,v=String(b[k]||"").trim();el.hidden=!v;const t=el.querySelector("[data-value]");if(t){t.textContent=v;if(k==="email")t.href="mailto:"+v;if(k==="phone")t.href="tel:"+v.replace(/[^+0-9]/g,"");}});
 if(b.name){document.querySelectorAll(".shop-logo > span:last-child").forEach(el=>{if(el.firstChild?.nodeType===3)el.firstChild.textContent=b.name;});document.querySelectorAll(".shop-mobile-brand").forEach(el=>el.textContent=b.name);}
 document.querySelectorAll(".shop-logo-mark").forEach(el=>{const img=document.createElement("img");img.alt="";img.src=typeof b.logoData==="string"&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(b.logoData)?b.logoData:"dkmn-logo.svg";el.replaceChildren(img);});
}
function applyVisibility(data){
 const visibility={catalog:true,categories:true,preview:true,favorites:true,compare:true,highlights:false,reviews:false,...data?.module_visibility};
 const pages={urunler:"catalog","urun-detay":"catalog","populer-urunler":"catalog","yeni-urunler":"catalog",kategori:"categories","kategori-listesi":"categories",onizleme:"preview",favoriler:"favorites",karsilastir:"compare"};
 const enabled=page=>pages[page]?visibility[pages[page]]!==false:page==="teklif"?data?.quote_enabled===true:page==="teknik-servis"?data?.repair_intake_enabled===true:page==="fiyat-tahmini"?data?.estimate_enabled===true:true;
 const pageName=url=>url.pathname.split("/").pop().replace(/\.html$/,"");
 document.querySelectorAll("a[href]").forEach(a=>{try{const u=new URL(a.href,location.href);if(u.origin===location.origin&&!enabled(pageName(u)))a.hidden=true;}catch{}});
 for(const [id,key] of [["urun-katalogu","catalog"],["kategori-listesi","categories"],["urun-shortlar","highlights"],["musteri-yorumlari","reviews"]]){const el=document.getElementById(id);if(el&&visibility[key]===false)el.hidden=true;}
 const current=pageName(new URL(location.href));
 if(pages[current]&&!enabled(current)){const main=document.getElementById("shop-main")||document.querySelector("main");if(main){main.hidden=true;const notice=document.createElement("p");notice.setAttribute("role","status");notice.style.cssText="margin:40px auto;max-width:700px;padding:20px;color:#c3a8fa";notice.textContent="Bu bölüm şu anda yayına kapalı.";main.before(notice);}}
}
window.DKMNBrand={defaults,client,read,apply,settings,applyVisibility};
if(!document.body?.hasAttribute("data-brand-editor"))settings().then(x=>{apply(x.home_content?.brand);applyVisibility(x);}).catch(()=>{apply();applyVisibility({});});
})();