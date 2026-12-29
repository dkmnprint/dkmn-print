(() => {
"use strict";
const root=document.getElementById("dashboard"),form=document.getElementById("publication-form"),status=document.getElementById("publication-status"),lock=document.getElementById("publication-lock"),save=document.getElementById("publication-save");
if(!root||!form)return;
const modules={catalog:"Ürün kataloğu",categories:"Kategori sayfaları",preview:"3D önizleme",favorites:"Favoriler",compare:"Ürün karşılaştırma",highlights:"Ana sayfa video vitrini",reviews:"Müşteri yorumları"};
const defaults={catalog:true,categories:true,preview:true,favorites:true,compare:true,highlights:false,reviews:false};
const fields=["transactions_ready","checkout_enabled","repair_intake_enabled","quote_enabled","show_popular","show_new","estimate_enabled"];
for(const [key,name] of Object.entries(modules)){const label=document.createElement("label");label.className="publication-switch";const input=document.createElement("input");input.type="checkbox";input.name="mod_"+key;label.append(input,document.createTextNode(name));document.getElementById("publication-modules").append(label);}
let original=null,loaded=false;
function gate(){
 const ready=form.elements.transactions_ready.checked;
 for(const key of ["checkout_enabled","repair_intake_enabled","quote_enabled"]){form.elements[key].disabled=!ready;if(!ready)form.elements[key].checked=false;}
 lock.textContent=ready?"İşlem açma seçimleri aktif. Sadece kaydettiğinde uygulanır.":"Güvenlik kilidi açık: yeni sipariş ve servis/teklif işlemleri kapalı.";
}
function fill(row){original=row;for(const key of fields)form.elements[key].checked=row[key]===true;for(const key of Object.keys(modules))form.elements["mod_"+key].checked=(row.module_visibility?.[key]??defaults[key])===true;gate();}
async function authorized(){const level=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();const a=await supabaseClient.rpc("is_admin");return !level.error&&level.data.currentLevel==="aal2"&&!a.error&&a.data===true;}
async function load(){if(root.hidden||loaded)return;try{if(!await authorized())throw Error("Güvenli yönetici oturumu gerekli.");const {data,error}=await supabaseClient.from("storefront_settings").select("transactions_ready,checkout_enabled,repair_intake_enabled,quote_enabled,show_popular,show_new,estimate_enabled,estimate_price_per_gram,estimate_price_per_hour,estimate_setup_fee,module_visibility,checkout_shipping_fee,checkout_bank_name,checkout_account_holder,checkout_iban").eq("id",1).single();if(error||!data)throw Error("Ayarlar yüklenemedi.");fill(data);loaded=true;form.hidden=false;status.textContent="Yayın ayarları doğrulandı.";}catch(e){status.textContent=e.message||"Ayarlar yüklenemedi.";}}
form.elements.transactions_ready.addEventListener("change",gate);
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!loaded||save.disabled)return;const patch={};for(const key of fields)patch[key]=form.elements[key].checked;
 patch.module_visibility={};for(const key of Object.keys(modules))patch.module_visibility[key]=form.elements["mod_"+key].checked;
 if(patch.estimate_enabled&&[original.estimate_price_per_gram,original.estimate_price_per_hour,original.estimate_setup_fee].some(v=>v==null||!Number.isFinite(Number(v))||Number(v)<0)){status.textContent="Önce Fiyat tahmini ekranında üç oranı da kaydet.";return;}
 if(patch.checkout_enabled&&(!original.checkout_bank_name||!original.checkout_account_holder||!/^TR[0-9]{24}$/.test(original.checkout_iban||"")||original.checkout_shipping_fee==null||Number(original.checkout_shipping_fee)<0)){status.textContent="Önce Havale / EFT bölümünde geçerli banka, alıcı, IBAN ve kargo ayarlarını kaydet.";return;}
 if(patch.transactions_ready&&!original.transactions_ready&&!window.confirm("İşletme, yasal metinler, ödeme ve gerçek geri yükleme testi tamamlandı mı? Bu onay işlem açılışına izin verir."))return;
 if(["checkout_enabled","repair_intake_enabled","quote_enabled"].some(k=>patch[k]&&!original[k])&&!window.confirm("Seçtiğin yeni müşteri işlemlerini açmayı onaylıyor musun?"))return;
 save.disabled=true;status.textContent="Kaydediliyor…";
 try{if(!await authorized())throw Error("Güvenli yönetici oturumu gerekli.");const {data,error}=await supabaseClient.from("storefront_settings").update(patch).eq("id",1).select("transactions_ready,checkout_enabled,repair_intake_enabled,quote_enabled,show_popular,show_new,estimate_enabled,estimate_price_per_gram,estimate_price_per_hour,estimate_setup_fee,module_visibility,checkout_shipping_fee,checkout_bank_name,checkout_account_holder,checkout_iban").single();if(error||!data)throw Error("Ayarlar kaydedilemedi.");if(fields.some(k=>data[k]!==patch[k])||Object.keys(modules).some(k=>data.module_visibility?.[k]!==patch.module_visibility[k]))throw Error("Kayıt doğrulanamadı.");fill(data);status.textContent="Ayarlar sunucuda kaydedildi ve doğrulandı.";}catch(e){status.textContent=e.message||"Ayarlar kaydedilemedi.";}finally{save.disabled=false;}
});
new MutationObserver(load).observe(root,{attributes:true,attributeFilter:["hidden"]});load();
})();
