(() => {
const b=document.getElementById("saveReceipt");if(!b)return;
b.onclick=()=>{
 const reference=document.getElementById("reference").textContent.trim(),total=document.getElementById("receiptTotal").textContent.trim();
 if(!reference)return;
 try{
  const saved=JSON.parse(localStorage.getItem("dkmn_receipts")||"[]"),list=Array.isArray(saved)?saved:[];
  if(!list.some(r=>r.reference===reference))list.unshift({reference,total,date:new Date().toLocaleDateString("tr-TR")});
  localStorage.setItem("dkmn_receipts",JSON.stringify(list));b.textContent="Fiş bu cihaza kaydedildi";b.disabled=true;
 }catch{b.textContent="Fiş kaydedilemedi";}
};
const use=document.getElementById("useAddress");if(use)use.hidden=true;
try{localStorage.removeItem("dkmn_address");}catch{}
})();