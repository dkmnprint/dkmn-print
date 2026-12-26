const client=window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu");
const grid=document.getElementById("favGrid"),status=document.getElementById("favStatus");
let generation=0;
function node(tag,cls,txt){const e=document.createElement(tag);e.className=cls;if(txt!=null)e.textContent=txt;return e;}
async function render(){
 const current=++generation, ids=window.dkmnFavorites.read().filter(x=>/^\d+$/.test(x));
 grid.replaceChildren();
 if(!ids.length){status.textContent="Henüz favori ürününüz yok. Ürünler sayfasından ekleyebilirsiniz.";return;}
 status.textContent="Favoriler yükleniyor…";
 const {data,error}=await client.from("products").select("id,name,price,stock,image_url").eq("is_active",true).in("id",ids);
 if(current!==generation)return;
 if(error){status.textContent="Favoriler yüklenemedi. Sayfayı yenileyin.";return;}
 status.textContent=(data||[]).length?"":"Favori ürünler artık satışta olmayabilir.";
 for(const p of data||[]){
  const card=node("article","collection-card");
  if(p.image_url){const img=node("img","collection-image");img.src=p.image_url;img.alt=p.name||"Ürün";img.loading="lazy";card.append(img);}
  const body=node("div","collection-body");body.append(node("h3","",p.name||"Ürün"),node("div","collection-price",Number(p.price).toLocaleString("tr-TR",{style:"currency",currency:"TRY"})));
  const remove=node("button","favorite-button","♥ Favorilerden çıkar");remove.type="button";remove.onclick=()=>window.dkmnFavorites.toggle(p.id);body.append(remove);
  const link=node("a","collection-more","Ürün kataloğuna git →");link.href="urunler.html";body.append(link);card.append(body);grid.append(card);
 }
}
window.addEventListener("dkmn-favorites",render);window.addEventListener("storage",render);render();
