(() => {
const el=id=>document.getElementById(id);let shorts=[],reviews=[],urls=new Map();
function msg(s){el("message").textContent=s;}
function node(tag,t){const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;}
function field(box,label,value,change,type="text"){
 const l=node("label",label),i=node(type==="textarea"?"textarea":"input");if(type!=="textarea")i.type=type;
 if(type==="checkbox")i.checked=!!value;else i.value=value??"";
 i.oninput=()=>change(type==="checkbox"?i.checked:i.value);l.append(i);box.append(l);return i;
}
function actions(box,list,i,render){
 const row=node("div");row.className="actions";
 for(const [label,d] of [["↑",-1],["↓",1],["Kaldır",0]]){
  const b=node("button",label);b.type="button";b.onclick=()=>{
   if(!d){if(urls.has(list[i])){URL.revokeObjectURL(urls.get(list[i]));urls.delete(list[i]);}list.splice(i,1);}
   else if(i+d>=0&&i+d<list.length)[list[i],list[i+d]]=[list[i+d],list[i]];
   render();
  };row.append(b);
 }box.append(row);
}
function renderShorts(){
 const box=el("shorts");box.replaceChildren();
 shorts.forEach((s,i)=>{
  const card=node("div");card.className="item";card.append(node("strong","Shorts "+(i+1)));
  const grid=node("div");grid.className="grid";
  for(const [key,label] of [["title","Başlık"],["product_id","Ürün ID (isteğe bağlı)"],["video_url","Yayınlanmış video bağlantısı"],["poster","Kapak bağlantısı (isteğe bağlı)"]])field(grid,label,s[key],v=>s[key]=v);
  card.append(grid);
  const l=node("label","Yerel video önizlemesi"),file=node("input"),video=node("video");file.type="file";file.accept="video/*";video.controls=true;video.playsInline=true;video.hidden=!urls.has(s);
  if(urls.has(s))video.src=urls.get(s);
  file.onchange=()=>{if(urls.has(s))URL.revokeObjectURL(urls.get(s));const f=file.files[0];if(!f){urls.delete(s);video.hidden=true;return;}const u=URL.createObjectURL(f);urls.set(s,u);video.src=u;video.hidden=false;};
  l.append(file);card.append(l,video);actions(card,shorts,i,renderShorts);box.append(card);
 });
}
function renderReviews(){
 const box=el("reviews");box.replaceChildren();
 reviews.forEach((r,i)=>{
  const card=node("div");card.className="item";card.append(node("strong","Yorum "+(i+1)));
  field(card,"Görünen ad",r.name,v=>r.name=v);field(card,"Yorum metni",r.text,v=>r.text=v,"textarea");
  const rating=field(card,"Puan (1–5)",r.rating,v=>r.rating=Number(v),"number");rating.min=1;rating.max=5;rating.step=1;
  field(card,"Yayına izin verildi",r.approved,v=>r.approved=v,"checkbox");
  field(card,"Öne çıkar",r.featured,v=>r.featured=v,"checkbox");
  actions(card,reviews,i,renderReviews);box.append(card);
 });
}
function setData(d){
 if(!d||!Array.isArray(d.shorts)||!Array.isArray(d.reviews)||d.shorts.length>100||d.reviews.length>500||[...d.shorts,...d.reviews].some(x=>!x||typeof x!=="object"||Array.isArray(x)))throw Error();
 for(const u of urls.values())URL.revokeObjectURL(u);urls.clear();
 shorts=d.shorts.map(x=>({...x}));reviews=d.reviews.map(x=>({...x}));renderShorts();renderReviews();
}
el("addShort").onclick=()=>{shorts.push({title:"",product_id:"",video_url:"",poster:""});renderShorts();};
el("addReview").onclick=()=>{reviews.push({name:"",text:"",rating:5,approved:false,featured:false});renderReviews();};
el("import").onchange=async()=>{const f=el("import").files[0];if(!f)return;try{if(f.size>1024*1024)throw Error();setData(JSON.parse(await f.text()));msg("Taslak açıldı.");}catch{msg("Geçerli bir vitrin JSON dosyası seçin.");}finally{el("import").value="";}};
el("reload").onclick=async()=>{if((shorts.length||reviews.length)&&!confirm("Mevcut taslak değiştirilsin mi?"))return;try{const r=await fetch("home-highlights.json",{cache:"no-store"});if(!r.ok)throw Error();setData(await r.json());msg("Yayındaki içerik yüklendi.");}catch{msg("İçerik yüklenemedi.");}};
el("export").onclick=()=>{
 if(shorts.some(s=>!String(s.video_url||"").trim())){msg("Her Shorts için yayınlanmış video bağlantısı girin.");return;}
 if(reviews.some(r=>!String(r.text||"").trim()||!Number.isInteger(Number(r.rating))||r.rating<1||r.rating>5)){msg("Yorum metinlerini ve puanları kontrol edin.");return;}
 const data={shorts:shorts.map(s=>({title:s.title||"",product_id:s.product_id||"",video_url:s.video_url,poster:s.poster||""})),reviews};
 const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
 const a=node("a");a.href=u;a.download="home-highlights.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);msg("Yayın dosyası indirildi. Canlı siteye henüz gönderilmedi.");
};
fetch("home-highlights.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(setData).catch(()=>msg("Mevcut içerik yüklenemedi."));
})();