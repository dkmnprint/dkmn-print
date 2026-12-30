(() => {
"use strict";
const root=document.getElementById("dashboard"),form=document.getElementById("publication-form"),status=document.getElementById("publication-status"),lock=document.getElementById("publication-lock"),save=document.getElementById("publication-save");
if(!root||!form)return;
const modules={catalog:"Ürün kataloğu",categories:"Kategori sayfaları",preview:"3D önizleme",favorites:"Favoriler",compare:"Ürün karşılaştırma",highlights:"Ana sayfa video vitrini",reviews:"Müşteri yorumları"};
const defaults={catalog:true,categories:true,preview:true,favorites:true,compare:true,highlights:false,reviews:false};
const fields=["transactions_ready","checkout_enabled","repair_intake_enabled","quote_enabled","show_popular","show_new","estimate_enabled"];
for(const [key,name] of Object.entries(modules)){const label=document.createElement("label");label.className="publication-switch";const input=document.createElement("input");input.type="checkbox";input.name="mod_"+key;label.append(input,document.createTextNode(name));document.getElementById("publication-modules").append(label);}
let original=null,loaded=false,stale=false;
function gate(){
 const ready=form.elements.transactions_ready.checked;
 for(const key of ["checkout_enabled","repair_intake_enabled","quote_enabled"]){form.elements[key].disabled=!ready;if(!ready)form.elements[key].checked=false;}
 lock.textContent=ready?"İşlem açma seçimleri aktif. Sadece kaydettiğinde uygulanır.":"Güvenlik kilidi açık: yeni sipariş ve servis/teklif işlemleri kapalı.";
}
function fill(row){original=row;for(const key of fields)form.elements[key].checked=row[key]===true;for(const key of Object.keys(modules))form.elements["mod_"+key].checked=(row.module_visibility?.[key]??defaults[key])===true;gate();}
async function authorized(){const level=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();const a=await supabaseClient.rpc("is_admin");return !level.error&&level.data.currentLevel==="aal2"&&!a.error&&a.data===true;}
async function load(){if(root.hidden||loaded)return;try{if(!await authorized())throw Error("Güvenli yönetici oturumu gerekli.");const {data,error}=await supabaseClient.from("storefront_settings").select("publication_revision,transactions_ready,checkout_enabled,repair_intake_enabled,quote_enabled,show_popular,show_new,estimate_enabled,estimate_price_per_gram,estimate_price_per_hour,estimate_setup_fee,module_visibility,checkout_shipping_fee,checkout_bank_name,checkout_account_holder,checkout_iban").eq("id",1).single();if(error||!data||!Number.isSafeInteger(data.publication_revision))throw Error("Ayarlar yüklenemedi.");fill(data);loaded=true;form.hidden=false;status.textContent="Yayın ayarları doğrulandı.";}catch(e){status.textContent=e.message||"Ayarlar yüklenemedi.";}}
form.elements.transactions_ready.addEventListener("change",gate);
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!loaded||stale||save.disabled)return;
 const draft={};for(const key of fields)draft[key]=form.elements[key].checked;
 const patch={};for(const key of fields)if(draft[key]!==original[key])patch[key]=draft[key];
 const visibility={};for(const key of Object.keys(modules)){const checked=form.elements["mod_"+key].checked;if(checked!==((original.module_visibility?.[key]??defaults[key])===true))visibility[key]=checked;}
 if(Object.keys(visibility).length)patch.module_visibility=visibility;
 if(!Object.keys(patch).length){status.textContent="Değişiklik yok.";return;}
 if(draft.estimate_enabled&&[original.estimate_price_per_gram,original.estimate_price_per_hour,original.estimate_setup_fee].some(v=>v==null||!Number.isFinite(Number(v))||Number(v)<0)){status.textContent="Önce Fiyat tahmini ekranında üç oranı da kaydet.";return;}
 if(draft.checkout_enabled&&(!original.checkout_bank_name||!original.checkout_account_holder||!/^TR[0-9]{24}$/.test(original.checkout_iban||"")||original.checkout_shipping_fee==null||Number(original.checkout_shipping_fee)<0)){status.textContent="Önce Havale / EFT bölümünde geçerli banka, alıcı, IBAN ve kargo ayarlarını kaydet.";return;}
 if(patch.transactions_ready===true&&!window.confirm("İşletme, yasal metinler, ödeme ve gerçek geri yükleme testi tamamlandı mı? Bu onay işlem açılışına izin verir."))return;
 if(["checkout_enabled","repair_intake_enabled","quote_enabled"].some(k=>patch[k]===true)&&!window.confirm("Seçtiğin yeni müşteri işlemlerini açmayı onaylıyor musun?"))return;
 save.disabled=true;for(const key of [...fields,...Object.keys(modules).map(k=>"mod_"+k)])form.elements[key].disabled=true;status.textContent="Kaydediliyor…";
 const expected=original.publication_revision;
 try{
  if(!await authorized())throw Error("Güvenli yönetici oturumu gerekli.");
  const {data,error}=await supabaseClient.rpc("save_storefront_publication",{p_expected_revision:expected,p_patch:patch});
  if(error?.code==="40001"){stale=true;throw Error("Ayarlar başka bir sekmede değişti. Yenileyip tekrar deneyin.");}
  if(error||!data)throw Error("Ayarlar kaydedilemedi.");
  if(data.publication_revision!==expected+1||fields.some(k=>data[k]!==draft[k])||Object.keys(visibility).some(k=>data.module_visibility?.[k]!==visibility[k])){stale=true;throw Error("Kayıt doğrulanamadı. Sayfayı yenileyin.");}
  fill(data);status.textContent="Ayarlar sunucuda kaydedildi ve doğrulandı.";
 }catch(e){status.textContent=e.message||"Ayarlar kaydedilemedi.";}finally{save.disabled=stale;for(const key of [...fields,...Object.keys(modules).map(k=>"mod_"+k)])form.elements[key].disabled=stale;if(!stale)gate();}

});
new MutationObserver(load).observe(root,{attributes:true,attributeFilter:["hidden"]});load();
})();
