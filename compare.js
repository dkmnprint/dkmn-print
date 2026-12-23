(() => {
const key="dkmn_compare";
function read(){try{const a=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(a)?a.map(String).slice(0,3):[];}catch{return [];}}
function toggle(id){id=String(id);let a=read();if(a.includes(id))a=a.filter(x=>x!==id);else if(a.length<3)a.push(id);else return false;
try{localStorage.setItem(key,JSON.stringify(a));window.dispatchEvent(new Event("dkmn-compare"));return true;}catch{return false;}}
function button(id){const b=document.createElement("button");b.type="button";b.className="favorite-button";
function render(){const on=read().includes(String(id));b.textContent=on?"✓ Karşılaştırmada":"＋ Karşılaştır";b.setAttribute("aria-pressed",String(on));}
b.onclick=()=>{if(!toggle(id)){b.textContent="En fazla 3 ürün seçilebilir";}};window.addEventListener("dkmn-compare",render);window.addEventListener("storage",render);render();return b;}
window.dkmnCompare={read,toggle,button};
})();