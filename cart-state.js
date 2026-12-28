/* Cart data is untrusted display data. Order prices and availability must be checked by the server. */
(() => {
  "use strict";
  const key="dkmn_sepet", limit=100, maxQuantity=1000;
  const number=v=>typeof v==="number"||typeof v==="string"&&v.trim()!==""?Number(v):NaN;
  const integer=(v,min,max)=>Number.isSafeInteger(number(v))&&number(v)>=min&&number(v)<=max;
  const str=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
  function normalize(items){
    if(!Array.isArray(items))return [];
    const result=[],seen=new Set();
    for(const p of items.slice(0,limit)){
      if(!p||typeof p!=="object"||!integer(p.id,1,Number.MAX_SAFE_INTEGER)||!integer(p.stock,1,2147483647)||!integer(p.quantity,1,maxQuantity))continue;
      const id=number(p.id),price=number(p.price),stock=number(p.stock),quantity=number(p.quantity);
      if(seen.has(id)||!Number.isFinite(price)||price<0||price>1e9||quantity>stock)continue;
      seen.add(id);
      const item={id,name:str(p.name,180)||"Ürün",price,stock,quantity};
      const color=str(p.custom?.color,80),material=str(p.custom?.material,80);
      if(color||material)item.custom={color,material};
      result.push(item);
    }
    return result;
  }
  function read(){
    try{const raw=localStorage.getItem(key);if(!raw)return [];
      let items;try{items=JSON.parse(raw);}catch{items=[];}
      const clean=normalize(items),serialized=JSON.stringify(clean);
      if(raw!==serialized)try{localStorage.setItem(key,serialized);}catch{}
      return clean;
    }catch{return [];}
  }
  function save(items){
    try{localStorage.setItem(key,JSON.stringify(normalize(items)));window.dispatchEvent(new Event("dkmn-cart"));return true;}
    catch{return false;}
  }
  function add(product,custom){
    const item=normalize([{...product,quantity:1,custom}])[0];
    if(!item)return "Ürün şu anda sepete eklenemiyor.";
    const cart=read(),existing=cart.find(x=>x.id===item.id);
    const signature=x=>JSON.stringify([x?.color||"",x?.material||""]);
    if(existing){
      if(signature(existing.custom)!==signature(item.custom))return "Bu ürün farklı seçimlerle sepetinizde. Önce mevcut ürünü kaldırın.";
      if(existing.quantity>=Math.min(item.stock,maxQuantity))return "Stok veya adet sınırına ulaştınız.";
      Object.assign(existing,item,{quantity:existing.quantity+1});
    }else{
      if(cart.length>=limit)return "Sepet ürün sınırına ulaştınız.";
      cart.push(item);
    }
    return save(cart)?"":"Tarayıcı sepeti kaydedemedi. Depolama izninizi kontrol edin.";
  }
  function count(){return read().reduce((sum,p)=>sum+p.quantity,0);}
  // Older versions stored an address; it must not persist in this app.
  try{localStorage.removeItem("dkmn_address");}catch{}
  window.dkmnCart=Object.freeze({read,save,add,count,normalize,maxQuantity});
})();
