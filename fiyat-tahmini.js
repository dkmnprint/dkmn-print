(() => {
const el=id=>document.getElementById(id);
const client=window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu");
const money=n=>n.toLocaleString("tr-TR",{style:"currency",currency:"TRY"});
let rates;
function calculate(){
 const form=el("estimate"),valid=form.checkValidity();
 if(!valid){el("amount").textContent="—";el("unit").textContent="Baskı bilgilerini girin.";el("quote").href="teklif.html";return;}
 const g=Number(el("grams").value),h=Number(el("hours").value),q=Number(el("qty").value);
 const total=(g*rates.gram+h*rates.hour)*q+rates.setup;
 if(!Number.isFinite(total)){el("amount").textContent="—";return;}
 el("amount").textContent=money(total);el("unit").textContent="Adet başına yaklaşık "+money(total/q);
 el("quote").href="teklif.html?"+new URLSearchParams({grams:g,hours:h,qty:q}).toString();
}
async function init(){
 const {data,error}=await client.from("storefront_settings").select("estimate_enabled,estimate_price_per_gram,estimate_price_per_hour,estimate_setup_fee").eq("id",1).maybeSingle();
 if(error){el("state").textContent="Tahmin ayarları şu anda alınamıyor ("+String(error.code||"veri") +").";return;}
 if(!data){el("state").textContent="Tahmin ayarları henüz bulunmuyor.";return;}
 const vals=[data.estimate_price_per_gram,data.estimate_price_per_hour,data.estimate_setup_fee];
 if(!data.estimate_enabled||vals.some(v=>v==null||!Number.isFinite(Number(v))||Number(v)<0)){
  el("state").textContent="Fiyat tahmini henüz etkin değil. Özel üretim talebi bağlantısından teklif isteyebilirsiniz.";return;
 }
 rates={gram:Number(vals[0]),hour:Number(vals[1]),setup:Number(vals[2])};
 el("state").hidden=true;el("layout").hidden=false;el("estimate").oninput=calculate;el("estimate").onsubmit=e=>e.preventDefault();calculate();
}
init().catch(()=>{el("state").textContent="Tahmin şu anda yüklenemiyor. Özel üretim talebi gönderebilirsiniz.";const a=document.createElement("a");a.href="teklif.html";a.textContent=" Teklif iste →";el("state").append(a);});
})();