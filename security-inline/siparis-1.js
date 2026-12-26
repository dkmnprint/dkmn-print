const el = id => document.getElementById(id);
const value = id => el(id).value.trim();
const money = n => Number(n).toLocaleString("tr-TR",{style:"currency",currency:"TRY"});
let cart = [];
try { const saved=JSON.parse(localStorage.getItem("dkmn_sepet") || "[]"); if(Array.isArray(saved)) cart=saved; } catch {}
cart=cart.filter(p=>Number.isSafeInteger(Number(p.id)) && Number(p.id)>0 && Number.isInteger(Number(p.quantity)) && Number(p.quantity)>0 && Number.isFinite(Number(p.price)) && Number(p.price)>=0);
let total=0, settings=null, client=null, busy=false, productsReady=false;
for(const p of cart) {
  const row=document.createElement("div"); row.className="line";
  const name=document.createElement("span"); name.textContent=String(p.name || "Ürün")+" × "+p.quantity;
  const amount=document.createElement("strong"); amount.textContent=money(Number(p.price)*Number(p.quantity));
  row.append(name,amount); el("items").append(row); total+=Number(p.price)*Number(p.quantity);
}
el("subtotal").textContent=money(total);
if(!cart.length){el("items").textContent="Sepetiniz boş.";el("continue").disabled=true;}
function toggleFields(){
  const company=el("invoiceType").value==="company";
  el("companyFields").hidden=!company;
  el("individualFields").hidden=company;
  el("identityField").hidden=company || !el("needIdentity").checked;
  el("identity").required=!company && el("needIdentity").checked;
  el("identity").disabled=company || !el("needIdentity").checked;
  for(const id of ["company","taxOffice","taxNumber"]) el(id).required=company;
  const separate=!el("same").checked;
  el("invoiceFields").hidden=!separate;
  for(const id of ["invoiceCity","invoiceDistrict","invoiceAddress"]) el(id).required=separate;
}
el("needIdentity").addEventListener("change",toggleFields);
el("invoiceType").addEventListener("change",toggleFields);
el("same").addEventListener("change",toggleFields);
toggleFields();
function showStep(payment){
  el("details").hidden=payment; el("payment").hidden=!payment;
  el("step1").classList.toggle("current",!payment);el("step2").classList.toggle("current",payment);
}
function deliveryAddress(){
  return [value("neighborhood"),value("address"),value("district"),value("city"),value("zip")].filter(Boolean).join(", ");
}
function invoiceAddress(){
  return el("same").checked?deliveryAddress():[value("invoiceAddress"),value("invoiceDistrict"),value("invoiceCity")].join(", ");
}
function invoiceName(){
  return el("invoiceType").value==="company"?value("company"):value("first")+" "+value("last");
}
function bankText(){
  return settings ? [settings.checkout_bank_name,settings.checkout_account_holder,settings.checkout_iban].filter(Boolean).join("\n") : "";
}
function ready(){
  return !!(client && productsReady && cart.length && settings && settings.checkout_enabled &&
    settings.checkout_shipping_fee!=null && Number(settings.checkout_shipping_fee)>=0 &&
    settings.checkout_bank_name && settings.checkout_account_holder && settings.checkout_iban);
}
async function loadSettings(){
  try{
    client=window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu");
    const {data,error}=await client.from("storefront_settings")
      .select("checkout_enabled,checkout_shipping_fee,checkout_bank_name,checkout_account_holder,checkout_iban")
      .eq("id",1).maybeSingle();
    if(error) throw error;
    settings=data;
    if(cart.length){
      const ids=[...new Set(cart.map(p=>Number(p.id)))];
      const result=await client.from("products").select("id,name,price,stock").eq("is_active",true).in("id",ids);
      if(result.error) throw result.error;
      const byId=new Map((result.data||[]).map(p=>[Number(p.id),p]));
      productsReady=cart.every(p=>byId.has(Number(p.id)) && Number(byId.get(Number(p.id)).stock)>=Number(p.quantity));
      if(productsReady){
        total=0;el("items").replaceChildren();
        for(const p of cart){
          const current=byId.get(Number(p.id));p.price=Number(current.price);p.name=current.name;
          const row=document.createElement("div");row.className="line";
          const name=document.createElement("span");name.textContent=p.name+" × "+p.quantity+(p.custom?[p.custom.color,p.custom.material,p.custom.name].filter(Boolean).map(x=>" · "+x).join(""):"");
          const amount=document.createElement("strong");amount.textContent=money(p.price*Number(p.quantity));
          row.append(name,amount);el("items").append(row);total+=p.price*Number(p.quantity);
        }
        el("subtotal").textContent=money(total);
      }
    }
  }catch{settings=null;productsReady=false;}
  if(settings && settings.checkout_shipping_fee!=null){
    el("shipping").textContent=money(settings.checkout_shipping_fee);
    if(productsReady) el("grandTotal").textContent=money(total+Number(settings.checkout_shipping_fee));
  }
  if(ready()){
    el("checkoutNotice").hidden=true;el("paymentNotice").hidden=true;
    el("bankInfo").textContent=bankText();el("placeOrder").disabled=false;
  }else{
    el("checkoutNotice").textContent=cart.length && !productsReady ? "Ürün fiyatı veya stok bilgisi doğrulanamadı. Sepetinizi kontrol edin." : "Sipariş alımı henüz etkin değil. Banka ve kargo ayarları tamamlanınca açılacak.";
  }
}
el("details").addEventListener("submit",event=>{
  event.preventDefault();
  el("deliverySummary").textContent=value("first")+" "+value("last")+"\n"+value("email")+" · "+value("phone")+"\n"+deliveryAddress();
  el("invoiceSummary").textContent=invoiceName()+"\n"+invoiceAddress();
  showStep(true);
});
el("back").addEventListener("click",()=>showStep(false));
el("placeOrder").addEventListener("click",async()=>{
  if(!ready() || busy) return;
  busy=true;el("placeOrder").disabled=true;el("back").disabled=true;
  el("orderMessage").textContent="Sipariş oluşturuluyor…";
  const company=el("invoiceType").value==="company";
  const customNotes=cart.filter(p=>p.custom&&(p.custom.color||p.custom.material||p.custom.name)).map(p=>
    [p.name+" × "+p.quantity,p.custom.color&&"Renk: "+p.custom.color,p.custom.material&&"Malzeme: "+p.custom.material,p.custom.name&&"Yazı: "+p.custom.name].filter(Boolean).join(" · ")
  ).join("\n");
  const details={
    customer_name:value("first")+" "+value("last"),customer_email:value("email"),customer_phone:value("phone"),
    shipping_address:deliveryAddress(),customer_note:[value("note"),customNotes&&"Ürün kişiselleştirmeleri:\n"+customNotes].filter(Boolean).join("\n\n"),invoice_type:value("invoiceType"),
    invoice_name:invoiceName(),invoice_address:invoiceAddress(),
    expected_total:(total+Number(settings.checkout_shipping_fee)).toFixed(2),
    invoice_tax_office:company?value("taxOffice"):"",
    invoice_tax_number:company?value("taxNumber"):(el("needIdentity").checked?value("identity"):"")
  };
  try{
    const {data,error}=await client.rpc("place_store_order",{
      p_details:details,p_items:cart.map(p=>({id:Number(p.id),quantity:Number(p.quantity)}))
    });
    if(error || !data || !data.reference) throw new Error("order");
    el("reference").textContent=data.reference;
    el("receiptBank").textContent=bankText();
    el("receiptTotal").textContent="Toplam "+money(data.total);
    el("payment").hidden=true;el("receipt").hidden=false;
    try{localStorage.removeItem("dkmn_sepet");}catch{}
    try{
      const old=JSON.parse(localStorage.getItem("dkmn_receipts")||"[]"),list=Array.isArray(old)?old:[];
      if(!list.some(r=>r.reference===data.reference))list.unshift({reference:data.reference,total:el("receiptTotal").textContent,date:new Date().toLocaleDateString("tr-TR")});
      localStorage.setItem("dkmn_receipts",JSON.stringify(list));
    }catch{}
    el("step2").textContent="02 · Sipariş oluşturuldu";
  }catch{
    el("orderMessage").textContent="Sipariş tamamlanamadı. Sepet ve stok durumunu kontrol edip tekrar deneyin.";
  }finally{
    busy=false;el("placeOrder").disabled=!ready();el("back").disabled=false;
  }
});
el("print").addEventListener("click",()=>window.print());
loadSettings();
