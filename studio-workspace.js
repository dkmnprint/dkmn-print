(() => {
const dashboard=document.getElementById("dashboard"),nav=document.querySelector(".studio-workspace-nav");if(!dashboard||!nav)return;
const loads={"studio-orders":"showOrders","studio-products":"showProducts","studio-categories":"showCategories","studio-repair":"repair-load"};
function follow(){
 const id=location.hash.slice(1);
 for(const a of nav.querySelectorAll("a")){if(a.hash==="#"+id)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");}
 if(!id||dashboard.hidden)return;
 const target=document.getElementById(id);if(!target||!dashboard.contains(target))return;
 if(target instanceof HTMLDetailsElement)target.open=true;
 if(loads[id])document.getElementById(loads[id])?.click();
 requestAnimationFrame(()=>target.scrollIntoView({block:"start",behavior:"auto"}));
}
window.addEventListener("hashchange",follow);
new MutationObserver(()=>{if(!dashboard.hidden)follow();}).observe(dashboard,{attributes:true,attributeFilter:["hidden"]});
follow();
})();