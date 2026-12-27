(() => {
"use strict";
const dashboard=document.getElementById("dashboard");if(!dashboard)return;
const loads={orders:"showOrders",products:"showProducts",categories:"showCategories",repair:"repair-load",sales:"loadSales"};
let opened=false;
function activate(){
 if(dashboard.hidden||opened)return;opened=true;
 const target=document.getElementById(dashboard.dataset.section);
 if(target instanceof HTMLDetailsElement)target.open=true;
 const load=loads[dashboard.dataset.studioPage];if(load)document.getElementById(load)?.click();
}
new MutationObserver(activate).observe(dashboard,{attributes:true,attributeFilter:["hidden"]});
activate();
})();
