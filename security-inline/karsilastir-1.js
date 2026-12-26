const client=window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu");
const box=document.getElementById("table"),status=document.getElementById("status");let generation=0;
function node(tag,txt){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e;}
async function render(){
 const current=++generation,ids=window.dkmnCompare.read().filter(x=>/^\d+$/.test(x));box.hidden=true;box.replaceChildren();
 if(!ids.length){status.textContent="Henüz ürün seçilmedi.";return;}
 status.textContent="Ürünler yükleniyor…";
 try{
  const {data,error}=await client.from("products").select("id,name,description,price,stock,image_url").eq("is_active",true).in("id",ids);
  if(current!==generation)return;if(error)throw error;
  const products=ids.map(id=>(data||[]).find(p=>String(p.id)===id)).filter(Boolean);
  if(!products.length){status.textContent="Seçilen ürünler şu anda satışta değil.";return;}
  const table=node("table"),body=node("tbody");
  const rows=[["Ürün",p=>p.name],["Görsel",p=>p.image_url],["Fiyat",p=>Number(p.price).toLocaleString("tr-TR",{style:"currency",currency:"TRY"})],["Stok",p=>String(p.stock)+" adet"],["Açıklama",p=>p.description||"—"],["Seçim",p=>""]];
  for(const [label,get] of rows){
   const row=node("tr");row.append(node("th",label));
   for(const p of products){const cell=node("td");
    if(label==="Görsel"&&get(p)){const img=node("img");img.src=get(p);img.alt=p.name||"Ürün";cell.append(img);}
    else if(label==="Seçim"){const b=node("button","Kaldır");b.onclick=()=>window.dkmnCompare.toggle(p.id);cell.append(b);}
    else cell.textContent=label==="Görsel"?"—":get(p);
    row.append(cell);
   }body.append(row);
  }table.append(body);box.append(table);box.hidden=false;status.textContent=products.length+" ürün karşılaştırılıyor.";
 }catch{status.textContent="Ürünler yüklenemedi. Sayfayı yenileyin.";}
}
window.addEventListener("dkmn-compare",render);window.addEventListener("storage",render);render();
