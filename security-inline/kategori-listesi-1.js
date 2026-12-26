const client=window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu");
async function load(){const box=document.getElementById("categories"),status=document.getElementById("status");try{
const {data,error}=await client.from("Katagori").select("id,name,description").eq("is_active",true).order("sort_order",{ascending:true});
if(error)throw error;status.textContent=data?.length?"":"Henüz kategori bulunmuyor.";
for(const c of data||[]){const a=document.createElement("a");a.className="card";a.href="kategori.html?id="+encodeURIComponent(c.id);
const mark=document.createElement("div");mark.className="mark";mark.textContent="✦";const title=document.createElement("h2");title.textContent=c.name;const p=document.createElement("p");p.textContent=c.description||"3D baskı koleksiyonu";const more=document.createElement("strong");more.textContent="Ürünleri keşfet →";a.append(mark,title,p,more);box.append(a);}
}catch{status.textContent="Kategoriler yüklenemedi. Sayfayı yenileyin.";}}
load();