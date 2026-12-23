(() => {
const header=document.querySelector(".shop-header"),toggle=header?.querySelector(".shop-menu-toggle");
if(!header||!toggle)return;
document.documentElement.classList.add("shop-ready");
function closeMenu(){header.classList.remove("menu-open");toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Menüyü aç");}
toggle.addEventListener("click",()=>{
 const open=header.classList.toggle("menu-open");toggle.setAttribute("aria-expanded",String(open));toggle.setAttribute("aria-label",open?"Menüyü kapat":"Menüyü aç");
});
header.querySelector(".shop-nav-links").addEventListener("click",e=>{if(e.target.closest("a"))closeMenu();});
document.addEventListener("click",e=>{if(!header.contains(e.target))closeMenu();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&header.classList.contains("menu-open")){closeMenu();toggle.focus();}});
window.addEventListener("resize",()=>{if(window.innerWidth>760)closeMenu();});
function cartCount(){
 let count=0;try{const cart=JSON.parse(localStorage.getItem("dkmn_sepet")||"[]");if(Array.isArray(cart))count=cart.reduce((n,p)=>n+(Number.isFinite(Number(p.quantity))&&Number(p.quantity)>0?Number(p.quantity):0),0);}catch{}
 for(const el of document.querySelectorAll("[data-cart-count]"))el.textContent=String(count);
}
window.addEventListener("pageshow",cartCount);window.addEventListener("storage",e=>{if(e.key==="dkmn_sepet"||e.key===null)cartCount();});
document.addEventListener("click",()=>setTimeout(cartCount,0));cartCount();
})();