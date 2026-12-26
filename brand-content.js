(() => {
const defaults={name:"DKMN PRINT",aboutTitle:"Hakkımızda",aboutText:"Amacımız yaratıcı fikirleri ulaşılabilir, kaliteli ve özenli 3D baskı ürünlerine dönüştürmek.",contactTitle:"Birlikte üretelim.",contactText:"Özel ölçü, kişiselleştirme veya ürün taleplerin için teklif oluşturabilirsin.",email:"",phone:"",address:"",hours:"",logoData:""};
const sdk=()=>window.supabase?Promise.resolve():new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";s.onload=resolve;s.onerror=reject;document.head.append(s);});
let clientPromise;
function client(){return clientPromise ||= sdk().then(()=>typeof supabaseClient!=="undefined"?supabaseClient:window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu"));}
async function read(){const c=await client();const {data,error}=await c.from("storefront_settings").select("home_content").eq("id",1).maybeSingle();if(error)throw error;return data?.home_content||{};}
function apply(raw){
 const b={...defaults,...raw};
 document.querySelectorAll("[data-brand-text]").forEach(el=>{const k=el.dataset.brandText;if(typeof b[k]==="string")el.textContent=b[k];});
 document.querySelectorAll("[data-brand-contact]").forEach(el=>{const k=el.dataset.brandContact,v=String(b[k]||"").trim();el.hidden=!v;const t=el.querySelector("[data-value]");if(t){t.textContent=v;if(k==="email")t.href="mailto:"+v;if(k==="phone")t.href="tel:"+v.replace(/[^+0-9]/g,"");}});
 if(b.name){document.querySelectorAll(".shop-logo > span:last-child").forEach(el=>{if(el.firstChild?.nodeType===3)el.firstChild.textContent=b.name;});document.querySelectorAll(".shop-mobile-brand").forEach(el=>el.textContent=b.name);}
 document.querySelectorAll(".shop-logo-mark").forEach(el=>{const img=document.createElement("img");img.alt="";img.src=typeof b.logoData==="string"&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(b.logoData)?b.logoData:"dkmn-logo.svg";el.replaceChildren(img);});
}
window.DKMNBrand={defaults,client,read,apply};
if(!document.body?.hasAttribute("data-brand-editor"))read().then(x=>apply(x.brand)).catch(()=>apply());
})();