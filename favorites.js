(() => {
  const key="dkmn_favorites";
  function read(){try{const a=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(a)?a.map(String):[];}catch{return [];}}
  function save(a){try{localStorage.setItem(key,JSON.stringify([...new Set(a)]));window.dispatchEvent(new Event("dkmn-favorites"));return true;}catch{return false;}}
  function toggle(id){id=String(id);const a=read();return save(a.includes(id)?a.filter(x=>x!==id):[...a,id]);}
  function button(id){
    const b=document.createElement("button");b.type="button";b.className="favorite-button";
    function render(){const active=read().includes(String(id));b.textContent=active?"♥ Favorilerde":"♡ Favoriye ekle";b.setAttribute("aria-pressed",String(active));}
    b.addEventListener("click",()=>{if(!toggle(id)) b.textContent="Kaydedilemedi";});
    window.addEventListener("dkmn-favorites",render);window.addEventListener("storage",render);render();return b;
  }
  window.dkmnFavorites={read,toggle,button};
})();