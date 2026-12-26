(() => {
const el=id=>document.getElementById(id),key="dkmn_local_quotes",statuses=["Yeni","İnceleniyor","Teklif hazır","Kapandı"];
let records=[],client=null,userId=null,ready=false,busy=false;
function setControls(enabled){for(const id of ["import","save","filter"])el(id).disabled=!enabled;}
setControls(false);
function validRecord(r){return r&&r.format==="dkmn-quote-v1"&&r.fields&&typeof r.fields==="object"&&typeof r.fields.project==="string"&&Object.values(r.fields).every(v=>typeof v==="string"&&v.length<=12000);}
async function verifyAdmin(){const {data:user,error}=await client.auth.getUser();if(error||!user.user||user.user.id!==userId)throw Error("Yönetici oturumu gerekli.");const {data,error:adminError}=await client.rpc("is_admin");if(adminError||data!==true)throw Error("Yönetici yetkisi gerekli.");}
async function loadCloud(){
 ready=false;setControls(false);records=[];render();
 try{
  client=await window.DKMNBrand.client();const {data,error}=await client.auth.getUser();if(error||!data.user)throw Error("Studio hesabınızla giriş yapın.");userId=data.user.id;
  await verifyAdmin();const result=await client.from("studio_quote_vault").select("records").eq("user_id",userId).maybeSingle();if(result.error)throw result.error;
  records=Array.isArray(result.data?.records)?result.data.records.filter(validRecord):[];
  let pending=[];try{const old=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(old))pending=old.filter(validRecord);}catch{}
  const seen=new Set(records.map(r=>JSON.stringify(r)));for(const old of pending){const encoded=JSON.stringify(old);if(!seen.has(encoded)){seen.add(encoded);records.push(old);}}
  ready=true;setControls(true);render();msg(pending.length?"Eski yerel teklifler bulundu. Buluta kaydet ile güvenli saklamaya taşıyın.":"Teklifler güvenli bulut alanından yüklendi.");
 }catch{records=[];render();msg("Yalnızca yetkili Studio hesabı tekliflere erişebilir. Giriş yapın veya bağlantıyı kontrol edin.");}
}
function node(tag,text){const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;}
function msg(s){el("message").textContent=s;}
function render(){
 const box=el("cards");box.replaceChildren();const filter=el("filter").value;
 const shown=records.filter(r=>!filter||r.status===filter);
 if(!shown.length){box.append(node("p","Görüntülenecek teklif yok."));return;}
 for(const r of shown){
  const card=node("article");card.className="card";card.append(node("h2",r.fields.project));
  const f=r.fields,detail=node("p",[["Çizim programı",f.designApp],["Referans resmi",f.referenceImageName],["Amaç",f.purpose],["Ölçüler",f.dimensions],["Adet",f.quantity],["Malzeme",f.material],["Renk",f.color],["Yüzey",f.finish],["Tolerans",f.tolerance],["Tarih",f.deadline],["Model",f.modelName],["İletişim",f.contact],["Not",f.notes]].filter(x=>x[1]).map(x=>x[0]+": "+x[1]).join("\n"));
  detail.className="detail";card.append(detail);
  const label=node("label","Durum"),select=node("select");for(const s of statuses){const o=node("option",s);o.value=s;select.append(o);}select.value=statuses.includes(r.status)?r.status:"Yeni";
  select.onchange=()=>{r.status=select.value;msg("Değişiklikleri saklamak için kaydedin.");};label.append(select);card.append(label);
  const priceLabel=node("label","Teklif tutarı (TL)"),price=node("input");price.type="number";price.min="0";price.step="0.01";price.value=r.price||"";price.oninput=()=>r.price=price.value;priceLabel.append(price);card.append(priceLabel);
  const noteLabel=node("label","Studio notu"),note=node("textarea");note.value=r.studioNote||"";note.oninput=()=>r.studioNote=note.value;noteLabel.append(note);card.append(noteLabel);
  const draftButton=node("button","Müşteri yanıtı hazırla");draftButton.type="button";
  const draft=node("div"),draftText=node("textarea"),copy=node("button","Yanıtı kopyala"),mail=node("a","E-posta taslağını aç →");
  draft.hidden=true;draftText.readOnly=true;copy.type="button";draft.append(draftText,copy,mail);
  draftButton.onclick=()=>{
    const amount=Number(r.price),hasPrice=r.price!=null && r.price!=="" && Number.isFinite(amount) && amount>=0;
    draftText.value="Merhaba,\n\n"+(f.project||"Projeniz")+" için özel üretim talebinizi aldık.\nDurum: "+(r.status||"Yeni")+
      (hasPrice?"\nTeklif tutarı: "+amount.toLocaleString("tr-TR",{style:"currency",currency:"TRY"}):"")+
      "\n\nDKMN PRINT";
    const address=typeof f.contact==="string"?f.contact.trim():"";
    const valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
    mail.hidden=!valid;
    if(valid)mail.href="mailto:"+address+"?subject="+encodeURIComponent("DKMN PRINT · "+f.project)+"&body="+encodeURIComponent(draftText.value);
    draft.hidden=false;
  };
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(draftText.value);msg("Yanıt kopyalandı.");}catch{draftText.focus();draftText.select();msg("Yanıtı seçip kopyalayabilirsiniz.");}};
  card.append(draftButton,draft);
  const del=node("button","Listeden kaldır");del.type="button";del.onclick=()=>{if(confirm("Bu teklifi listeden kaldırmak istiyor musunuz?")){records=records.filter(x=>x!==r);render();msg("Liste güncellendi. Kalıcılaştırmak için kaydedin.");}};card.append(del);box.append(card);
 }
}
el("import").onchange=async()=>{const file=el("import").files[0];if(!ready||!file)return;try{
 if(file.size>1024*1024)throw Error();
 const data=JSON.parse(await file.text()),arr=Array.isArray(data)?data:[data];
 if(arr.length>500||records.length+arr.length>1000||!arr.every(validRecord))throw Error();
 records.push(...arr.map(r=>({...r,status:statuses.includes(r.status)?r.status:"Yeni"})));render();msg("Teklif içe aktarıldı. Buluta kaydet ile saklayın.");
}catch{msg("Geçerli bir DKMN teklif dosyası seçin.");}finally{el("import").value="";}};
el("save").onclick=async()=>{if(!ready||busy)return;busy=true;setControls(false);try{await verifyAdmin();const payload=JSON.stringify(records);if(new Blob([payload]).size>900000||records.length>1000)throw Error("Kayıt sınırı aşıldı.");const {error}=await client.from("studio_quote_vault").upsert({user_id:userId,records,updated_at:new Date().toISOString()},{onConflict:"user_id"});if(error)throw error;
try{localStorage.removeItem(key);}catch{}msg("Teklifler güvenli bulut alanına kaydedildi.");
}catch{msg("Buluta kaydedilemedi. Yetki ve bağlantıyı kontrol edin; mevcut kayıtlar silinmedi.");}finally{busy=false;setControls(ready);}};
el("export").onclick=()=>{if(!busy&&confirm("Kaydedilmemiş değişiklikler kaldırılabilir. Buluttan yeniden yüklensin mi?"))loadCloud();};
el("filter").onchange=render;loadCloud();
})();