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
 const box=el("receipts"),list=read("dkmn_receipts",[]);box.replaceChildren();
 if(!Array.isArray(list)||!list.length){box.textContent="Bu cihazda kayıtlı fiş yok.";return;}
 for(const r of list){
  const row=document.createElement("div");row.className="line";const text=document.createElement("span");
  text.textContent=[r.reference,r.total,r.date].filter(Boolean).join(" · ");const del=document.createElement("button");del.textContent="Fişi kaldır";
  del.onclick=()=>{if(confirm("Fişi bu cihazdan kaldırmak istiyor musunuz?")){try{localStorage.setItem("dkmn_receipts",JSON.stringify(list.filter(x=>x!==r)));renderReceipts();}catch{message("Fiş kaldırılamadı.");}}};
  row.append(text,del);box.append(row);
 }
}
const a=read("dkmn_address",{});for(const k of ["city","district","street"])el(k).value=a[k]||"";
el("addressForm").onsubmit=e=>{e.preventDefault();const a={city:el("city").value.trim(),district:el("district").value.trim(),street:el("street").value.trim()};
 try{localStorage.setItem("dkmn_address",JSON.stringify(a));message("Adres bu tarayıcıya kaydedildi.");}catch{message("Adres kaydedilemedi.");}};
el("clearAddress").onclick=()=>{try{localStorage.removeItem("dkmn_address");el("addressForm").reset();message("Yerel adres kaldırıldı.");}catch{message("Adres kaldırılamadı.");}};
window.addEventListener("hashchange",switchTab);switchTab();renderReceipts();
})();