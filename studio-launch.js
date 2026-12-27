(() => {
"use strict";
const root=document.getElementById("studio-launch"),dashboard=document.getElementById("dashboard");if(!root||!dashboard)return;
const list=document.getElementById("studio-launch-list"),summary=document.getElementById("studio-launch-summary"),button=document.getElementById("studio-launch-refresh");
let busy=false;
const make=(tag,text)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;return x;};
const add=(name,ok,detail,href,label)=>{const row=make("li");row.style.cssText="padding:12px 0;border-bottom:1px solid #393651;list-style:none";const title=make("strong",(ok===true?"Hazır":ok===false?"Gerekli":"Kontrol gerekli")+" · "+name);title.style.color=ok===true?"#82e5ae":ok===false?"#ffc28c":"#c9b4fb";row.append(title,make("p",detail));if(href){const a=make("a",label||"Ayarları aç →");a.href=href;a.style.color="#d0b6ff";row.append(a);}list.append(row);};
async function refresh(){
 if(busy||dashboard.hidden)return;busy=true;button.disabled=true;list.replaceChildren();summary.textContent="Kontrol ediliyor…";
 try{const a=await supabaseClient.rpc("is_admin");if(a.error||a.data!==true)throw Error("Yetki");
 const [products,slots,cfg,mfa]=await Promise.all([
 supabaseClient.from("products").select("id",{count:"exact",head:true}).eq("is_active",true).gt("stock",0),
 supabaseClient.from("repair_slots").select("slot_at",{count:"exact",head:true}).eq("enabled",true).eq("booked",false).gt("slot_at",new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date()).replace(" ","T")),
 supabaseClient.from("storefront_settings").select("checkout_enabled,checkout_bank_name,checkout_account_holder,checkout_iban,home_content").eq("id",1).maybeSingle(),
 supabaseClient.auth.mfa.listFactors()]);
 if(dashboard.hidden)return;
 const bank=cfg.data,brand=bank?.home_content||{};
 const available=products.error?null:(products.count||0)>0,open=slots.error?null:(slots.count||0)>0,contact=cfg.error?null:!!(String(brand.email||"").trim()||String(brand.phone||"").trim()),hasBank=cfg.error?null:!!(String(bank?.checkout_bank_name||"").trim()&&String(bank?.checkout_account_holder||"").trim()&&String(bank?.checkout_iban||"").trim()),hasMfa=mfa.error?null:!!mfa.data?.totp?.some(f=>f.status==="verified");
 add("Satışa hazır ürünler",available,products.error?"Ürünler kontrol edilemedi.":products.count+" aktif ve stoklu ürün.","studio-urunler.html","Ürünleri yönet →");
 add("Müşteri iletişim kanalı",contact,"Yayınlanmış işletme telefonu veya e-posta adresi gerekir.","studio-markam.html","Marka ve iletişim ayarları →");
 add("Servis randevu saatleri",open,slots.error?"Randevu saatleri kontrol edilemedi.":slots.count+" açık gelecek saat.","studio-servis.html","Müsait saatleri ekle →");
 add("Yönetici iki aşamalı giriş",hasMfa,"Doğrulayıcı uygulamasıyla giriş güvenliğini tamamlayın.","studio-guvenlik.html","Studio giriş güvenliği →");
 add("Havale yapılandırması",hasBank,"Banka, alıcı ve IBAN değerleri yalnızca yetkili panelde tutulur.","studio-odeme.html","Ödeme ayarlarını kontrol et →");
 add("Canlı sipariş alımı",false,"Satış, güvenli sunucu akışı ve bot koruması doğrulanana kadar kapalı tutulur.","studio-odeme.html","Sipariş hazırlığı →");
 add("Müşteri doğrulama e-postası",null,"SMTP ve bağlantı yönlendirmesi gerçek müşteri hesabıyla doğrulanmalıdır.");
 add("Yasal metinler ve işletme bilgileri",null,"Resmî işletme bilgileri ve geçerli satış koşulları doğrulanmadan satış açılmamalıdır.");
 summary.textContent="Bu kontrol ekranı yalnızca açılış hazırlığını gösterir; otomatik olarak satış veya ödeme başlatmaz.";
 }catch{summary.textContent="Hazırlık durumu yüklenemedi. Yönetici oturumunu kontrol edin.";}finally{busy=false;button.disabled=false;}
}
button.addEventListener("click",refresh);new MutationObserver(()=>{if(!dashboard.hidden)refresh();else{list.replaceChildren();summary.textContent="";}}).observe(dashboard,{attributes:true,attributeFilter:["hidden"]});if(!dashboard.hidden)refresh();
})();