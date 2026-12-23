(() => {
const el=id=>document.getElementById(id);
const client=window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu");
const id=Number(new URLSearchParams(location.search).get("id"));
const money=n=>Number(n).toLocaleString("tr-TR",{style:"currency",currency:"TRY"});
function option(label,values,key){
 if(!Array.isArray(values)||!values.length)return;
 const wrap=document.createElement("label");wrap.textContent=label;
 const select=document.createElement("select");select.id=key;
 for(const value of values){const opt=document.createElement("option");opt.value=value;opt.textContent=value;select.append(opt);}
 wrap.append(select);el("choices").append(wrap);
}
function showModel(p,model){
 el("tabs").hidden=false;
 function switchView(isModel){
  el("photo").hidden=isModel;el("model").hidden=!isModel;
  el("photoTab").setAttribute("aria-pressed",String(!isModel));
  el("modelTab").setAttribute("aria-pressed",String(isModel));
  if(isModel&&!el("model").getAttribute("src"))el("model").src="onizleme.html?model="+encodeURIComponent(model);
 }
 el("photoTab").onclick=()=>switchView(false);el("modelTab").onclick=()=>switchView(true);
}
async function loadRelated(p){
 const {data,error}=await client.from("products").select("id,name,price,image_url").eq("is_active",true).eq("category_id",p.category_id).neq("id",p.id).limit(4);
 if(error||!data?.length)return;
 const list=el("relatedList");
 for(const item of data){
  const a=document.createElement("a");a.href="urun-detay.html?id="+encodeURIComponent(item.id);
  const img=document.createElement("img");img.src=item.image_url||"product-placeholder.svg";img.alt=item.name;img.loading="lazy";img.onerror=()=>{img.onerror=null;img.src="product-placeholder.svg";};
  const name=document.createElement("strong");name.textContent=item.name;
  const price=document.createElement("div");price.textContent=money(item.price);
  a.append(img,name,price);list.append(a);
 }
 el("related").hidden=false;
}
async function init(){
 if(!Number.isSafeInteger(id)||id<1)throw Error("Geçersiz ürün bağlantısı.");
 const {data:p,error}=await client.from("products").select("id,name,description,price,stock,image_url,model_url,customization_colors,customization_materials,allow_name_customization,estimated_production_days,category_id").eq("id",id).eq("is_active",true).maybeSingle();
 if(error)throw Error("Ürün bilgileri şu anda yüklenemiyor.");
 if(!p)throw Error("Ürün bulunamadı veya satışta değil.");
 document.title=p.name+" | DKMN PRINT";el("name").textContent=p.name;el("description").textContent=p.description||"";
 el("price").textContent=money(p.price);el("availability").textContent=Number(p.stock)>0?"Stokta · "+p.stock+" adet":"Stokta yok";
 el("lead").textContent=Number(p.estimated_production_days)>0?"Tahmini üretim süresi: "+p.estimated_production_days+" gün":"";
 const photo=el("photo");photo.alt=p.name;photo.src=p.image_url||"product-placeholder.svg";photo.onerror=()=>{photo.onerror=null;photo.src="product-placeholder.svg";};
 photo.onclick=()=>{el("zoomPhoto").src=photo.src;el("zoomPhoto").alt=p.name;el("zoom").showModal();};
 photo.tabIndex=0;photo.setAttribute("role","button");photo.setAttribute("aria-label","Ürün görselini büyüt");
 photo.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();photo.click();}};
 el("closeZoom").onclick=()=>el("zoom").close();
 if(p.model_url)showModel(p,p.model_url);
 if(p.category_id)loadRelated(p).catch(()=>{});
 option("Renk",p.customization_colors,"color");option("Malzeme",p.customization_materials,"material");
 if(p.allow_name_customization){
  const label=document.createElement("label");label.textContent="Ürüne yazılacak isim (isteğe bağlı)";
  const input=document.createElement("input");input.id="customName";input.maxLength=40;input.placeholder="İsim veya kısa yazı";label.append(input);el("choices").append(label);
 }
 if(el("choices").children.length){const note=document.createElement("p");note.className="muted";note.textContent="Seçimler mevcut ürün fiyatına dahildir.";el("choices").append(note);}
 el("add").disabled=Number(p.stock)<=0;
 el("options").onsubmit=e=>{
  e.preventDefault();let cart=[];
  try{const saved=JSON.parse(localStorage.getItem("dkmn_sepet")||"[]");if(Array.isArray(saved))cart=saved;}catch{}
  const custom={color:el("color")?.value||"",material:el("material")?.value||"",name:el("customName")?.value.trim()||""};
  const existing=cart.find(x=>String(x.id)===String(p.id));
  const signature=x=>JSON.stringify([x?.color||"",x?.material||"",x?.name||""]);
  if(existing&&signature(existing.custom)!==signature(custom)){el("notice").textContent="Bu ürün farklı seçimlerle sepetinizde. Değiştirmek için önce sepetten kaldırın.";return;}
  if(existing&&Number(existing.quantity)>=Number(p.stock)){el("notice").textContent="Stok sınırına ulaştınız.";return;}
  if(existing)existing.quantity=Number(existing.quantity)+1;
  else cart.push({id:p.id,name:p.name,price:Number(p.price),stock:Number(p.stock),quantity:1,custom});
  localStorage.setItem("dkmn_sepet",JSON.stringify(cart));el("notice").textContent="Ürün seçimlerinizle sepete eklendi.";
 };
 el("loading").hidden=true;el("detail").hidden=false;
}
init().catch(e=>{el("loading").textContent=e.message||"Ürün yüklenemedi.";});
})();