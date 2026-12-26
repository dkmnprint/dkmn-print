let cart = JSON.parse(localStorage.getItem("dkmn_sepet") || "[]");

const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartCount = document.getElementById("cartCount");
const checkout = document.getElementById("checkout");

function saveCart(){
  localStorage.setItem("dkmn_sepet",JSON.stringify(cart));
  renderCart();
}

function renderCart(){
  cartItems.replaceChildren();

  let total=0;
  let count=0;

  if(cart.length===0){
    const empty=document.createElement("p");
    empty.className="muted";
    empty.textContent="Sepetiniz henüz boş.";
    cartItems.appendChild(empty);
    checkout.style.pointerEvents="none";
    checkout.style.opacity=".5";
  }else{
    checkout.style.pointerEvents="auto";
    checkout.style.opacity="1";
  }

  cart.forEach(product=>{
    const item=document.createElement("div");
    item.className="item";

    const info=document.createElement("div");
    info.className="item-info";

    const name=document.createElement("strong");
    name.textContent=product.name;

    const price=document.createElement("p");
    price.className="muted";
    price.textContent=
      Number(product.price).toLocaleString("tr-TR")+" TL";

    info.append(name,price);
    const custom=product.custom;
    if(custom&&(custom.color||custom.material||custom.name)){
      const line=document.createElement("p");line.className="muted";
      line.textContent=[custom.color&&"Renk: "+custom.color,custom.material&&"Malzeme: "+custom.material,custom.name&&"Yazı: "+custom.name].filter(Boolean).join(" · ");info.append(line);
    }

    const controls=document.createElement("div");
    controls.className="controls";

    const minus=document.createElement("button");
    minus.textContent="−";
    minus.onclick=()=>{
      product.quantity--;
      if(product.quantity<=0){
        cart=cart.filter(p=>p.id!==product.id);
      }
      saveCart();
    };

    const quantity=document.createElement("span");
    quantity.textContent=product.quantity;

    const plus=document.createElement("button");
    plus.textContent="+";
    plus.disabled=product.quantity>=Number(product.stock);
    plus.onclick=()=>{
      if(product.quantity<Number(product.stock)){
        product.quantity++;
        saveCart();
      }
    };

    const remove=document.createElement("button");
    remove.textContent="Sil";
    remove.className="remove";
    remove.onclick=()=>{
      cart=cart.filter(p=>p.id!==product.id);
      saveCart();
    };

    controls.append(minus,quantity,plus,remove);
    item.append(info,controls);
    cartItems.appendChild(item);

    total+=Number(product.price)*product.quantity;
    count+=product.quantity;
  });

  cartTotal.textContent=total.toLocaleString("tr-TR")+" TL";
  cartCount.textContent=count+" ürün";
}

renderCart();
