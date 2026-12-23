(() => {
const root=document.getElementById("dashboard");if(!root)return;
const client=supabaseClient;
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const style=make("style");style.textContent=`
.production-tools{margin:24px 0;padding:20px;border:1px solid #42405d;border-radius:16px;background:#171a2d}
.production-tools details{margin:14px 0;padding:14px;border:1px solid #393651;border-radius:12px}
.production-tools summary{cursor:pointer;font-weight:800;color:#d5baff}
.production-tools label{display:block;margin:12px 0 5px}
.production-tools input,.production-tools select{width:100%;padding:10px;background:#101426;color:#fff;border:1px solid #48445e;border-radius:8px}
.production-tools input[type=checkbox]{width:auto}
.production-tools button{cursor:pointer;padding:9px 12px;border-radius:8px;border:1px solid #675381;background:#302640;color:#f1e5ff}
.production-tools .cal-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:14px 0}
.production-tools .cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.production-tools .cal-day{min-height:68px;padding:6px;border:1px solid #393651;border-radius:7px;overflow-wrap:anywhere}
.production-tools .cal-day button{display:block;width:100%;padding:4px;margin-top:4px;font-size:12px}
.production-tools .cal-week{text-align:center;font-size:12px;color:#c6b4df}
.production-tools .tool-note{color:#c3b5d5;font-size:14px}
@media(max-width:600px){.production-tools{padding:10px}.production-tools .cal-day{min-height:48px;padding:3px}.production-tools .cal-day button{font-size:10px}}
`;document.head.append(style);
const section=make("section",null,"production-tools");section.append(make("h2","Üretim ve ürün araçları"));root.prepend(section);
const productPanel=make("details"),calendarPanel=make("details");
productPanel.append(make("summary","3D model ve kişiselleştirme ayarları"));
calendarPanel.append(make("summary","Üretim takvimi"));
section.append(productPanel,calendarPanel);
const profit=make("a","Maliyet ve kâr hesaplayıcıyı aç →");profit.href="hesaplayici.html";section.append(profit);
function field(parent,label,type="text"){
 const l=make("label",label),input=make("input");input.type=type;l.append(input);parent.append(l);return input;
}
async function all(table,columns){
 const rows=[];for(let start=0;;start+=500){
  const {data,error}=await client.from(table).select(columns).order("id").range(start,start+499);
  if(error)throw error;rows.push(...(data||[]));if(!data||data.length<500)return rows;
 }
}
const productForm=make("form"),productSelect=make("select"),pLabel=make("label","Ürün");pLabel.append(productSelect);productForm.append(pLabel);
const model=field(productForm,"Herkese açık STL model adresi","url");
const colors=field(productForm,"Renkler, virgülle ayırın");
const materials=field(productForm,"Malzemeler, virgülle ayırın");
const days=field(productForm,"Tahmini üretim süresi (gün)","number");days.min="1";days.max="365";days.step="1";
const allow=field(productForm,"İsim yazısına izin ver","checkbox");
const saveProduct=make("button","Ürün ayarlarını kaydet");saveProduct.type="submit";productForm.append(saveProduct);
const pNote=make("p","","tool-note");pNote.setAttribute("role","status");productPanel.append(productForm,pNote);
let products=[],pLoaded=false;
function fillProduct(){
 const p=products.find(x=>String(x.id)===productSelect.value);
 model.value=p?.model_url||"";colors.value=(p?.customization_colors||[]).join(", ");
 materials.value=(p?.customization_materials||[]).join(", ");days.value=p?.estimated_production_days||"";
 allow.checked=!!p?.allow_name_customization;saveProduct.disabled=!p;
}
productSelect.onchange=fillProduct;
productPanel.addEventListener("toggle",async()=>{
 if(!productPanel.open||pLoaded)return;
 pNote.textContent="Ürünler yükleniyor…";
 try{
  products=await all("products","id,name,model_url,customization_colors,customization_materials,allow_name_customization,estimated_production_days");
  productSelect.replaceChildren();for(const p of products){const o=make("option",p.name);o.value=String(p.id);productSelect.append(o);}
  fillProduct();pLoaded=true;pNote.textContent=products.length?"":"Henüz ürün yok.";
 }catch{pNote.textContent="Ürünler yüklenemedi. Tekrar açarak deneyin.";}
});
const list=s=>[...new Set(s.split(",").map(x=>x.trim()).filter(Boolean))];
productForm.onsubmit=async e=>{
 e.preventDefault();const p=products.find(x=>String(x.id)===productSelect.value);if(!p)return;
 saveProduct.disabled=true;pNote.textContent="Kaydediliyor…";
 const values={model_url:model.value.trim()||null,customization_colors:list(colors.value),customization_materials:list(materials.value),allow_name_customization:allow.checked,estimated_production_days:days.value?Number(days.value):null};
 try{const {error}=await client.from("products").update(values).eq("id",p.id);if(error)throw error;Object.assign(p,values);pNote.textContent="Ürün ayarları kaydedildi.";}
 catch{pNote.textContent="Ürün ayarları kaydedilemedi.";}finally{saveProduct.disabled=false;}
};
const calHead=make("div",null,"cal-head"),prev=make("button","←"),monthName=make("strong"),next=make("button","→"),grid=make("div",null,"cal-grid");
calHead.append(prev,monthName,next);calendarPanel.append(calHead,grid);
const unplanned=make("div"),edit=make("form"),editTitle=make("h3","Sipariş seçin");edit.append(editTitle);
const date=field(edit,"Üretim tarihi","date"),stageLabel=make("label","Üretim aşaması"),stage=make("select");
for(const [v,t] of [["planned","Planlandı"],["design","Tasarım"],["printing","Baskı"],["quality","Kalite kontrol"],["ready","Hazır"]]){const o=make("option",t);o.value=v;stage.append(o);}
stageLabel.append(stage);edit.append(stageLabel);
const save=make("button","Planı kaydet");save.type="submit";edit.append(save);
const note=make("p","","tool-note");note.setAttribute("role","status");calendarPanel.append(unplanned,edit,note);
let orders=[],loaded=false,selected=null,month=new Date();month=new Date(month.getFullYear(),month.getMonth(),1);
const stamp=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function choose(o){selected=o;editTitle.textContent="Sipariş #"+o.id;date.value=o.production_date||"";stage.value=o.production_stage||"planned";save.disabled=false;}
function orderButton(o){const b=make("button","#"+o.id);b.type="button";b.onclick=()=>choose(o);return b;}
function render(){
 monthName.textContent=month.toLocaleDateString("tr-TR",{month:"long",year:"numeric"});
 grid.replaceChildren();for(const w of ["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"])grid.append(make("div",w,"cal-week"));
 const offset=(month.getDay()+6)%7,last=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
 for(let i=0;i<offset;i++)grid.append(make("div"));
 for(let d=1;d<=last;d++){
  const key=stamp(new Date(month.getFullYear(),month.getMonth(),d)),cell=make("div",String(d),"cal-day");
  for(const o of orders.filter(x=>x.production_date===key))cell.append(orderButton(o));grid.append(cell);
 }
 unplanned.replaceChildren(make("h3","Tarihi belirlenmemiş siparişler"));
 const pending=orders.filter(o=>!o.production_date);
 if(!pending.length)unplanned.append(make("p","Bekleyen sipariş yok.","tool-note"));
 else for(const o of pending)unplanned.append(orderButton(o));
}
save.disabled=true;
prev.onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);render();};
next.onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);render();};
calendarPanel.addEventListener("toggle",async()=>{
 if(!calendarPanel.open||loaded)return;note.textContent="Siparişler yükleniyor…";
 try{orders=(await all("orders","id,status,production_date,production_stage")).filter(o=>!["delivered","cancelled"].includes(o.status));loaded=true;render();note.textContent=orders.length?"":"Planlanacak açık sipariş yok.";}
 catch{note.textContent="Siparişler yüklenemedi. Tekrar açarak deneyin.";}
});
edit.onsubmit=async e=>{
 e.preventDefault();if(!selected)return;save.disabled=true;note.textContent="Kaydediliyor…";
 const values={production_date:date.value||null,production_stage:stage.value};
 try{const {error}=await client.from("orders").update(values).eq("id",selected.id);if(error)throw error;
 Object.assign(selected,values);if(values.production_date){const [y,m]=values.production_date.split("-").map(Number);month=new Date(y,m-1,1);}render();note.textContent="Üretim planı kaydedildi.";
 }catch{note.textContent="Üretim planı kaydedilemedi.";}finally{save.disabled=false;}
};
const estimatePanel=make("details");estimatePanel.append(make("summary","Özel üretim fiyat tahmini ayarları"));section.append(estimatePanel);
const ef=make("form"),enabled=field(ef,"Müşteriye tahmin göster","checkbox");
const perGram=field(ef,"Satış tahmini · TL/gram","number"),perHour=field(ef,"Satış tahmini · TL/baskı saati","number"),setup=field(ef,"Sipariş başına başlangıç bedeli (TL)","number");
for(const input of [perGram,perHour,setup]){input.min="0";input.step="any";}
const es=make("button","Tahmin ayarlarını kaydet");es.type="submit";ef.append(es);
const exportRates=make("button","Yayın dosyasını indir");exportRates.type="button";ef.append(exportRates);
exportRates.onclick=()=>{
 const inputs=[perGram,perHour,setup];
 if(enabled.checked&&inputs.some(x=>x.value===""||!Number.isFinite(Number(x.value))||Number(x.value)<0)){en.textContent="Üç satış tutarını da girin.";return;}
 const value=x=>x.value===""?null:Number(x.value);
 const data={enabled:enabled.checked,price_per_gram:value(perGram),price_per_hour:value(perHour),setup_fee:value(setup)};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+"\\n"],{type:"application/json"}));
 const a=make("a");a.href=url;a.download="estimate-rates.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 en.textContent="Dosya indirildi. Canlıya almak için GitHub’daki estimate-rates.json dosyasını bununla güncelleyin.";
};
const en=make("p","","tool-note");en.setAttribute("role","status");estimatePanel.append(ef,en);
const estimateLink=make("a","Müşteri tahmin ekranını aç →");estimateLink.href="fiyat-tahmini.html";estimatePanel.append(estimateLink);
let estimateLoaded=false;es.disabled=true;
estimatePanel.addEventListener("toggle",async()=>{
 if(!estimatePanel.open||estimateLoaded)return;
 try{
  const {data,error}=await client.from("storefront_settings").select("estimate_enabled,estimate_price_per_gram,estimate_price_per_hour,estimate_setup_fee").eq("id",1).single();
  if(error)throw error;enabled.checked=!!data.estimate_enabled;perGram.value=data.estimate_price_per_gram??"";perHour.value=data.estimate_price_per_hour??"";setup.value=data.estimate_setup_fee??"";
  estimateLoaded=true;es.disabled=false;
 }catch{en.textContent="Ayarlar yüklenemedi.";}
});
ef.onsubmit=async e=>{
 e.preventDefault();
 if(enabled.checked&&[perGram,perHour,setup].some(x=>x.value===""||!Number.isFinite(Number(x.value))||Number(x.value)<0)){en.textContent="Etkinleştirmek için üç tutarı da girin.";return;}
 const val=x=>x.value===""?null:Number(x.value);es.disabled=true;
 try{const {error}=await client.from("storefront_settings").update({estimate_enabled:enabled.checked,estimate_price_per_gram:val(perGram),estimate_price_per_hour:val(perHour),estimate_setup_fee:val(setup)}).eq("id",1);
 if(error)throw error;en.textContent="Tahmin ayarları kaydedildi.";
 }catch{en.textContent="Tahmin ayarları kaydedilemedi.";}finally{es.disabled=false;}
};
})();