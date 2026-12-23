(() => {
const el=id=>document.getElementById(id);
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const track=el("shortsTrack"), reviews=el("reviewGrid");
function shortCard(p,clip){
 const card=make("article","short-card"),media=make("div","short-media");
 const poster=clip?.poster||p.image_url;
 if(clip?.video_url){
  const video=make("video");video.preload="none";video.playsInline=true;video.controls=true;
  if(poster)video.poster=poster;video.src=clip.video_url;
  video.addEventListener("play",()=>{for(const v of track.querySelectorAll("video"))if(v!==video)v.pause();});
  media.append(video,make("span","short-label","VİDEO"));
 }else{
  const placeholder=()=>{media.replaceChildren();media.classList.add("short-placeholder");media.setAttribute("role","img");media.setAttribute("aria-label","Ürün görseli hazırlanıyor");};
  if(poster){const img=make("img");img.src=poster;img.alt=p.name||"Ürün";img.loading="lazy";img.onerror=placeholder;media.append(img,make("span","short-label","ÜRÜN VİTRİNİ"));}
  else placeholder();
 }
 const body=make("div","short-body");body.append(make("h3","",clip?.title||p.name||"Ürün"));
 if(p.price!=null)body.append(make("p","",Number(p.price).toLocaleString("tr-TR",{style:"currency",currency:"TRY"})));
 card.append(media,body);return card;
}
function showReviews(items){
 reviews.replaceChildren();
 const list=items.filter(r=>r && r.approved===true && typeof r.text==="string" && r.text.trim() && Number.isInteger(r.rating) && r.rating>=1 && r.rating<=5)
  .sort((a,b)=>Number(b.featured===true)-Number(a.featured===true)||b.rating-a.rating).slice(0,6);
 if(!list.length){const empty=make("div","review-empty");empty.append(make("strong","","Henüz yayımlanmış yorum yok"),make("span","","Müşteri deneyimleri onaylandıktan sonra burada ayrı kartlarda görünecek."));reviews.append(empty);return;}
 for(const r of list){const card=make("article","review-card"),stars=make("div","review-stars","★".repeat(r.rating)+"☆".repeat(5-r.rating));stars.setAttribute("aria-label",r.rating+" / 5");
  card.append(stars,make("blockquote","",r.text),make("div","review-author",r.name||"Müşteri"));reviews.append(card);}
}
async function init(){
 let cfg={shorts:[],reviews:[]};
 try{const r=await fetch("home-highlights.json");if(r.ok)cfg=await r.json();}catch{}
 showReviews(Array.isArray(cfg.reviews)?cfg.reviews:[]);
 const clips=Array.isArray(cfg.shorts)?cfg.shorts:[];
 let products=[];
 try{
  const client=typeof supabaseClient!=="undefined"?supabaseClient:null;
  if(client){const r=await client.from("products").select("id,name,price,image_url").eq("is_active",true).order("created_at",{ascending:false}).limit(12);if(!r.error)products=r.data||[];}
 }catch{}
 track.replaceChildren();
 if(clips.length){
  for(const clip of clips){const p=products.find(x=>String(x.id)===String(clip.product_id))||{name:clip.title};track.append(shortCard(p,clip));}
 }else{for(const p of products)track.append(shortCard(p,null));}
 if(!track.children.length)track.append(make("p","feature-sub","Henüz vitrine eklenecek ürün bulunmuyor."));
}
function move(dir){const card=track.querySelector(".short-card");track.scrollBy({left:dir*(card?card.getBoundingClientRect().width+16:250),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
el("shortPrev").onclick=()=>move(-1);el("shortNext").onclick=()=>move(1);init();
})();