const el=id=>document.getElementById(id);let objectUrl="";
el("file").onchange=()=>{
 if(objectUrl)URL.revokeObjectURL(objectUrl);
 const f=el("file").files[0];if(!f){el("preview").hidden=true;el("fileInfo").textContent="Henüz video seçilmedi.";return;}
 objectUrl=URL.createObjectURL(f);el("preview").src=objectUrl;el("preview").hidden=false;el("fileInfo").textContent=f.name;
};
el("draft").onsubmit=e=>{
 e.preventDefault();
 const short={title:el("title").value.trim(),product_id:el("product").value,video_url:el("url").value.trim(),poster:el("poster").value.trim(),local_filename:el("file").files[0]?.name||""};
 const url=URL.createObjectURL(new Blob([JSON.stringify(short,null,2)],{type:"application/json"}));
 const a=document.createElement("a");a.href=url;a.download="DKMN-shorts-taslak.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 el("status").textContent="Taslak indirildi. Video dosyasının kendisi bu JSON dosyasına eklenmez.";
};
