(() => {
"use strict";
const root=document.getElementById("studio-repair"),list=document.getElementById("repair-list"),notice=document.getElementById("repair-notice"),load=document.getElementById("repair-load"),more=document.getElementById("repair-more");if(!root||!list)return;
const labels={new:"Yeni",review:"İnceleniyor",quoted:"Teklif hazır",confirmed:"Randevu onaylandı",in_service:"Tamirde",completed:"Tamamlandı",cancelled:"İptal"};
const kinds={repair:"Tamir",quote:"Fiyat teklifi",maintenance:"Bakım",appointment:"Randevu"};
const el=(tag,text)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;return x;};
const field=(parent,title,type,value)=>{const label=el("label",title),input=el("input");input.type=type;input.value=value??"";label.append(input);parent.append(label);return input;};
const fmt=t=>t?String(t).replace("T"," ").slice(0,16):"Belirtilmedi";
let offset=0,active=false;
async function allowed(){const {data,error}=await supabaseClient.rpc("is_admin");return !error&&data===true;}
function card(r){
 const item=el("article");item.style.cssText="border:1px solid #48445e;border-radius:12px;padding:16px;margin:14px 0;overflow-wrap:anywhere";
 item.append(el("h3",r.device_model),el("p",(r.device_type==="3d_printer"?"3D yazıcı":"Diğer cihaz")+" · "+(kinds[r.service_type]||r.service_type)+" · "+(labels[r.status]||r.status)),el("p","Müşteri: "+r.customer_name),el("p","Telefon: "+r.phone),el("p","Talep zamanı: "+new Date(r.created_at).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})),el("p","Tercih edilen saat: "+fmt(r.preferred_slot)),el("p",r.description));
 const form=el("form"),label=el("label","Durum"),select=el("select");for(const [v,title] of Object.entries(labels)){const o=el("option",title);o.value=v;select.append(o);}select.value=r.status;label.append(select);form.append(label);
 const price=field(form,"Fiyat teklifi (TL)","number",r.quote_price);price.min="0";price.max="10000000";price.step="0.01";
 const slot=field(form,"Onaylanan randevu (Türkiye saati)","datetime-local",r.confirmed_slot?.slice(0,16));slot.step="1800";
 const noteLabel=el("label","Yönetici notu"),note=el("textarea");note.maxLength=2000;note.value=r.admin_note||"";note.style.cssText="display:block;width:100%;min-height:90px;background:#0e1427;color:white;padding:10px;border:1px solid #48445e;border-radius:8px";noteLabel.append(note);form.append(noteLabel);
 const save=el("button","Kaydet");save.type="submit";const result=el("p");result.setAttribute("role","status");form.append(save,result);
 form.addEventListener("submit",async e=>{
 e.preventDefault();if(select.value==="confirmed"&&!slot.value){result.textContent="Randevu onaylamak için tarih ve saat seçin.";return;}
 save.disabled=true;try{if(!await allowed())throw Error("Yetki");
 const {data,error}=await supabaseClient.from("repair_requests").update({status:select.value,quote_price:price.value===""?null:Number(price.value),confirmed_slot:slot.value||null,admin_note:note.value.trim()||null}).eq("id",r.id).select("id");
 if(error)throw error;if(data?.length!==1)throw Error("Yetki");result.textContent="Kaydedildi. Fiyat ve randevu bilgisini müşteriye telefonla iletin.";}
 catch(err){result.textContent=err?.code==="23505"?"Bu randevu saati zaten dolu.":"Değişiklik kaydedilemedi.";}finally{save.disabled=false;}
 });item.append(form);return item;
}
async function fetchPage(reset){
 if(active)return;active=true;load.disabled=true;more.disabled=true;if(reset){offset=0;list.replaceChildren();}notice.textContent="Yükleniyor…";
 try{if(!await allowed())throw Error("Yetki");const {data,error}=await supabaseClient.from("repair_requests").select("id,created_at,customer_name,phone,device_type,device_model,service_type,description,preferred_slot,confirmed_slot,status,quote_price,admin_note").order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+49);if(error)throw error;for(const r of data||[])list.append(card(r));offset+=data?.length||0;more.hidden=(data?.length||0)<50;notice.textContent=offset?offset+" talep gösteriliyor.":"Henüz servis talebi yok.";}
 catch{notice.textContent="Talepler yüklenemedi. Yönetici oturumunu kontrol edin.";more.hidden=true;}finally{active=false;load.disabled=false;more.disabled=false;}
}
load.addEventListener("click",()=>fetchPage(true));more.addEventListener("click",()=>fetchPage(false));
supabaseClient.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){list.replaceChildren();offset=0;more.hidden=true;}});
})();