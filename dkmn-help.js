(() => {
const root=document.createElement("aside");root.id="dkmn-help";root.setAttribute("aria-label","DKMN otomatik yardımcı");
const panel=document.createElement("section");panel.className="help-panel";panel.hidden=true;
const head=document.createElement("div");head.className="help-head";
const title=document.createElement("div"),name=document.createElement("strong"),online=document.createElement("span"),dot=document.createElement("i");
name.textContent="DKMN Asistan";online.className="help-online";dot.className="help-dot";online.append(dot,document.createTextNode("Otomatik yardımcı"));title.append(name,online);
const close=document.createElement("button");close.type="button";close.className="help-close";close.textContent="×";close.setAttribute("aria-label","Kapat");head.append(title,close);
const log=document.createElement("div");log.className="help-log";log.setAttribute("role","log");log.setAttribute("aria-live","polite");
const form=document.createElement("form");form.className="help-form";const input=document.createElement("input");input.placeholder="Sorunu yaz…";input.setAttribute("aria-label","Mesajınız");input.maxLength=500;
const send=document.createElement("button");send.type="submit";send.textContent="Gönder";form.append(input,send);
const toggle=document.createElement("button");toggle.type="button";toggle.className="help-toggle";toggle.textContent="✦ DKMN Asistan";toggle.setAttribute("aria-expanded","false");
panel.append(head,log,form);root.append(panel,toggle);document.body.append(root);
function scroll(){log.scrollTop=log.scrollHeight;}
function bubble(t,user=false){const b=document.createElement("div");b.className="help-bubble"+(user?" help-user":"");b.textContent=t;log.append(b);scroll();return b;}
function options(){const row=document.createElement("div");row.className="help-options";
 for(const [label,key] of [["Sipariş takibi","track"],["Özel üretim","quote"],["Ürünler","products"],["İletişim","contact"]]){
  const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>answer(key,label);row.append(b);
 }log.append(row);scroll();
}
const replies={
 track:["Kaydettiğin sipariş fişlerini müşteri panelinde görebilirsin. Canlı kargo sorgusu henüz bağlı değil.","hesap.html","Müşteri panelini aç"],
 quote:["Ölçü, malzeme ve referans resmini özel üretim formunda hazırlayabilirsin.","teklif.html","Teklif formunu aç"],
 products:["Katalogda ürünleri, fiyatları ve stok durumunu inceleyebilirsin.","urunler.html","Ürünleri aç"],
 contact:["İletişim sayfasından özel üretim talebi hazırlayabilirsin. Canlı temsilci bağlantısı henüz etkin değil.","iletisim.html","İletişim sayfasını aç"]
};
let busy=false;
function answer(key,label){
 if(busy)return;busy=true;bubble(label,true);
 const wait=bubble("Asistan yanıt hazırlıyor…");
 setTimeout(()=>{wait.remove();const r=replies[key];bubble(r?r[0]:"Bu soruya otomatik yanıt veremiyorum. Aşağıdaki seçeneklerden birini seçebilirsin.");
  if(r){const a=document.createElement("a");a.className="help-link";a.href=r[1];a.textContent=r[2]+" →";log.append(a);}
  busy=false;options();
 },350);
}
function open(on){panel.hidden=!on;toggle.setAttribute("aria-expanded",String(on));if(on){input.focus();scroll();}else toggle.focus();}
toggle.onclick=()=>open(panel.hidden);close.onclick=()=>open(false);
root.addEventListener("keydown",e=>{if(e.key==="Escape")open(false);});
form.onsubmit=e=>{e.preventDefault();const t=input.value.trim();if(!t||busy)return;input.value="";
 const s=t.toLocaleLowerCase("tr-TR"),key=/sipariş|kargo|takip/.test(s)?"track":/özel|üretim|tasarım|teklif/.test(s)?"quote":/ürün|katalog|fiyat/.test(s)?"products":/iletişim|temsilci|yardım/.test(s)?"contact":"";
 answer(key,t);
};
bubble("Merhaba! Ben DKMN’nin otomatik asistanıyım. Nasıl yardımcı olabilirim?");options();
})();