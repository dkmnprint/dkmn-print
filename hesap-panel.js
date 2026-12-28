(() => {
const el=id=>document.getElementById(id),tabs=["siparisler","adres","hesap","kartlar"];
function read(key,fallback){try{const v=JSON.parse(localStorage.getItem(key));return v??fallback;}catch{return fallback;}}
function message(s){el("message").textContent=s;}
function switchTab(){
 const id=tabs.includes(location.hash.slice(1))?location.hash.slice(1):"siparisler";
 for(const t of tabs)el(t).hidden=t!==id;
 for(const a of document.querySelectorAll(".side a")){if(a.hash==="#"+id)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}
 message("");
}
function renderReceipts(){
 const box=el("receipts"),raw=read("dkmn_receipts",[]),list=Array.isArray(raw)?raw.filter(r=>r&&typeof r==="object"&&typeof r.reference==="string"):[];box.replaceChildren();
 if(!Array.isArray(list)||!list.length){box.textContent="Bu cihazda kayıtlı fiş yok.";return;}
 for(const r of list){
  const row=document.createElement("div");row.className="line";const text=document.createElement("span");
  text.textContent=[r.reference,r.total,r.date].filter(Boolean).join(" · ");const del=document.createElement("button");del.textContent="Fişi kaldır";
  del.onclick=()=>{if(confirm("Fişi bu cihazdan kaldırmak istiyor musunuz?")){try{localStorage.setItem("dkmn_receipts",JSON.stringify(list.filter(x=>x!==r)));renderReceipts();}catch{message("Fiş kaldırılamadı.");}}};
  row.append(text,del);box.append(row);
 }
}
try{localStorage.removeItem("dkmn_address");}catch{}
window.addEventListener("hashchange",switchTab);switchTab();renderReceipts();
})();