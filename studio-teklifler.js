(() => {
const el=id=>document.getElementById(id),key="dkmn_local_quotes",statuses=["Yeni","İnceleniyor","Teklif hazır","Kapandı"];
let records=[];
try{const a=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(a))records=a.filter(validRecord);}catch{}
function validRecord(r){return r && r.format==="dkmn-quote-v1" && r.fields && typeof r.fields==="object" && typeof r.fields.project==="string";}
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
el("import").onchange=async()=>{const file=el("import").files[0];if(!file)return;try{
 if(file.size>1024*1024)throw Error();
 const data=JSON.parse(await file.text()),arr=Array.isArray(data)?data:[data];
 if(!arr.every(validRecord))throw Error();
 records.push(...arr.map(r=>({...r,status:statuses.includes(r.status)?r.status:"Yeni"})));render();msg("Teklif içe aktarıldı. Tarayıcıda saklamak için kaydedin.");
}catch{msg("Geçerli bir DKMN teklif dosyası seçin.");}finally{el("import").value="";}};
el("save").onclick=()=>{try{localStorage.setItem(key,JSON.stringify(records));msg("Teklifler bu tarayıcıya kaydedildi.");}catch{msg("Tarayıcıya kaydedilemedi.");}};
el("export").onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:"application/json"}));const a=node("a");a.href=url;a.download="DKMN-studio-teklifler.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
el("filter").onchange=render;render();
})();