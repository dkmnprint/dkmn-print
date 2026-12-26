(() => {
const sidebar=document.getElementById("shopSidebar"),toggle=document.querySelector(".shop-drawer-toggle"),close=sidebar?.querySelector(".shop-sidebar-close"),backdrop=document.querySelector(".shop-sidebar-backdrop");
if(!sidebar||!toggle||!close||!backdrop)return;
document.documentElement.classList.add("shop-ready");
if(!sidebar.querySelector('a[href="teknik-servis.html"]')){const link=document.createElement("a");link.className="shop-side-link";link.href="teknik-servis.html";const title=document.createElement("span");title.textContent="Teknik servis";link.append(title);sidebar.querySelector('a[href="teklif.html"]')?.after(link);}
const footer=document.querySelector(".shop-footer-links");if(footer&&!footer.querySelector('a[href="teknik-servis.html"]')){const link=document.createElement("a");link.href="teknik-servis.html";link.textContent="Teknik servis";footer.querySelector('a[href="teklif.html"]')?.after(link);}
const mobile=matchMedia("(max-width:820px)");let open=false,previousFocus=null;
function closeMenu(restore=true){
 const wasOpen=open;open=false;document.body.classList.remove("drawer-open");backdrop.hidden=true;
 toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Menüyü aç");
 sidebar.removeAttribute("role");sidebar.removeAttribute("aria-modal");
 sidebar.inert=mobile.matches;
 if(mobile.matches)sidebar.setAttribute("aria-hidden","true");else sidebar.removeAttribute("aria-hidden");
 if(wasOpen&&restore)(previousFocus?.isConnected?previousFocus:toggle).focus();
}
function openMenu(){
 if(!mobile.matches||open)return;
 previousFocus=document.activeElement;open=true;sidebar.inert=false;sidebar.removeAttribute("aria-hidden");
 sidebar.setAttribute("role","dialog");sidebar.setAttribute("aria-modal","true");
 document.body.classList.add("drawer-open");backdrop.hidden=false;
 toggle.setAttribute("aria-expanded","true");toggle.setAttribute("aria-label","Menüyü kapat");close.focus();
}
toggle.addEventListener("click",()=>open?closeMenu():openMenu());
close.addEventListener("click",()=>closeMenu());backdrop.addEventListener("click",()=>closeMenu());
sidebar.addEventListener("click",e=>{if(open&&e.target.closest("a"))closeMenu(false);});
document.addEventListener("keydown",e=>{
 if(!open)return;
 if(e.key==="Escape"){e.preventDefault();closeMenu();return;}
 if(e.key==="Tab"){
  const items=[...sidebar.querySelectorAll("a[href],button:not([disabled])")].filter(x=>x.getClientRects().length);
  if(!items.length)return;
  if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus();}
  else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus();}
 }
});
mobile.addEventListener("change",()=>closeMenu(false));closeMenu(false);
function cartCount(){
 let count=0;try{const cart=JSON.parse(localStorage.getItem("dkmn_sepet")||"[]");if(Array.isArray(cart))count=cart.reduce((n,p)=>n+(Number.isFinite(Number(p.quantity))&&Number(p.quantity)>0?Number(p.quantity):0),0);}catch{}
 for(const el of document.querySelectorAll("[data-cart-count]"))el.textContent=String(count);
}
window.addEventListener("pageshow",cartCount);window.addEventListener("storage",e=>{if(e.key==="dkmn_sepet"||e.key===null)cartCount();});
document.addEventListener("click",()=>setTimeout(cartCount,0));cartCount();
})();