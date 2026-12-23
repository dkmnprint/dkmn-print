(() => {
const cards=[...document.querySelectorAll(".tool-card")],nav=[...document.querySelectorAll("[data-filter]")],search=document.getElementById("search");
const labels={all:"Tüm araçlar",store:"Mağaza",production:"Üretim",content:"İçerik",finance:"Finans",pinned:"Sabitlediklerim",recent:"Son açılanlar"};
function read(key){try{const a=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(a)?a:[];}catch{return [];}}
function write(key,a){try{localStorage.setItem(key,JSON.stringify(a));}catch{}}
let pinned=read("dkmn_studio_pins"),recent=read("dkmn_studio_recent"),filter="all";
const norm=s=>s.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");
function render(){
 const term=norm(search.value.trim());let visible=0;
 for(const card of cards){
  const id=card.dataset.id,pin=card.querySelector(".pin"),isPinned=pinned.includes(id);
  pin.setAttribute("aria-pressed",String(isPinned));
  const title=card.querySelector("h3").textContent;
  pin.setAttribute("aria-label",title+(isPinned?" sabitlemesini kaldır":" aracını sabitle"));
  const category=filter==="all"||filter===card.dataset.category||(filter==="pinned"&&isPinned)||(filter==="recent"&&recent.includes(id));
  const match=!term||norm(card.textContent+" "+labels[card.dataset.category]).includes(term);
  card.hidden=!(category&&match);if(!card.hidden)visible++;
  card.style.order=filter==="recent"?String(recent.indexOf(id)<0?99:recent.indexOf(id)):"";
 }
 document.getElementById("sectionTitle").textContent=term?"Arama sonuçları":labels[filter];
 document.getElementById("resultCount").textContent=visible+" araç";
 document.getElementById("empty").hidden=visible>0;
 for(const b of nav){const active=b.dataset.filter===filter;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));}
}
for(const b of nav)b.onclick=()=>{filter=b.dataset.filter;render();};
for(const card of cards){
 card.querySelector(".pin").onclick=()=>{const id=card.dataset.id;pinned=pinned.includes(id)?pinned.filter(x=>x!==id):[...pinned,id];write("dkmn_studio_pins",pinned);render();};
}
for(const a of document.querySelectorAll(".open-tool,[data-visit]"))a.addEventListener("click",()=>{
 const id=a.dataset.visit||a.closest(".tool-card")?.dataset.id;if(!id)return;
 recent=[id,...recent.filter(x=>x!==id)].slice(0,12);write("dkmn_studio_recent",recent);
});
search.addEventListener("input",render);
document.addEventListener("keydown",e=>{if(e.key==="/"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||"")){e.preventDefault();search.focus();}if(e.key==="Escape"&&document.activeElement===search){search.value="";render();search.blur();}});
render();
})();