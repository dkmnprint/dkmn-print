const SUPABASE_URL = "https://gxdrgcsldneiazqknhgk.supabase.co";
const SUPABASE_KEY = "sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const urunListesi = document.getElementById("urun-listesi");
const kategoriFiltre = document.getElementById("kategori-filtre");
const aramaKutusu = document.getElementById("urun-arama");
const urunSayisi = document.getElementById("urun-sayisi");

let tumUrunler = [];

function sepetiOku() {
  try {
    const sepet = JSON.parse(localStorage.getItem("dkmn_sepet") || "[]");
    return Array.isArray(sepet) ? sepet : [];
  } catch {
    return [];
  }
}

function sepetSayisiniGuncelle() {
  const sepet = sepetiOku();
  const toplam = sepet.reduce(
    (sonuc, urun) => sonuc + (Number(urun.quantity) || 0),
    0
  );

  document.getElementById("sepet-sayisi").textContent = toplam;
}

function sepeteEkle(urun) {
  if (Number(urun.stock) <= 0) return;

  const sepet = sepetiOku();
  const mevcut = sepet.find(item => String(item.id) === String(urun.id));

  if (mevcut) {
    if (Number(mevcut.quantity) >= Number(urun.stock)) {
      alert("Bu ürünün mevcut stok miktarına ulaştınız.");
      return;
    }

    mevcut.quantity += 1;
  } else {
    sepet.push({
      id: urun.id,
      name: urun.name,
      price: Number(urun.price),
      stock: Number(urun.stock),
      quantity: 1
    });
  }

  localStorage.setItem("dkmn_sepet", JSON.stringify(sepet));
  sepetSayisiniGuncelle();

  alert("Ürün sepetinize eklendi.");
}

function urunleriGoster() {
  const arama = aramaKutusu.value.trim().toLocaleLowerCase("tr-TR");
  const kategori = kategoriFiltre.value;

  const filtrelenmis = tumUrunler.filter(urun => {
    const isim = (urun.name || "").toLocaleLowerCase("tr-TR");
    const aciklama = (urun.description || "").toLocaleLowerCase("tr-TR");

    const aramayaUygun = isim.includes(arama) || aciklama.includes(arama);
    const kategoriyeUygun =
      !kategori || String(urun.category_id) === kategori;

    return aramayaUygun && kategoriyeUygun;
  });

  const sort = document.getElementById("urun-siralama").value;
  if (sort === "low") filtrelenmis.sort((a,b)=>Number(a.price)-Number(b.price));
  if (sort === "high") filtrelenmis.sort((a,b)=>Number(b.price)-Number(a.price));
  if (sort === "new") filtrelenmis.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  if (sort === "name") filtrelenmis.sort((a,b)=>(a.name||"").localeCompare(b.name||"","tr"));
  urunSayisi.textContent = `${filtrelenmis.length} ürün listeleniyor`;

  urunListesi.innerHTML = "";

  if (filtrelenmis.length === 0) {
    const empty=document.createElement("div");
    empty.className="shop-empty";
    const art=document.createElement("div");art.className="shop-empty-art";art.setAttribute("aria-hidden","true");
    const copy=document.createElement("div"),heading=document.createElement("h2"),desc=document.createElement("p");
    const noProducts=tumUrunler.length===0;
    heading.textContent=noProducts?"Koleksiyon henüz hazır değil":"Sonuç bulunamadı";
    desc.textContent=noProducts?"Yeni tasarımlar yayımlandığında burada görünecek. Özel bir 3D baskı için talep oluşturabilirsiniz.":"Aramanızı veya kategori seçiminizi değiştirerek tekrar deneyin.";
    const action=document.createElement(noProducts?"a":"button");action.className="shop-empty-action";
    if(noProducts){action.href="teklif.html";action.textContent="Özel üretim iste →";}
    else{action.type="button";action.textContent="Filtreleri temizle";action.onclick=()=>{aramaKutusu.value="";kategoriFiltre.value="";document.getElementById("urun-siralama").value="default";urunleriGoster();aramaKutusu.focus();};}
    copy.append(heading,desc,action);empty.append(art,copy);urunListesi.append(empty);
    return;
  }

  filtrelenmis.forEach(urun => {
    const kart = document.createElement("article");
    kart.className = "product";

    if (urun.image_url) {
      const resim = document.createElement("img");
      resim.className = "product-image";
      resim.src = urun.image_url;
      resim.alt = urun.name || "DKMN PRINT ürünü";
      resim.loading = "lazy";
      resim.onerror = () => {
        const alan = document.createElement("div");
        alan.className = "no-image";
        alan.textContent = "Görsel yüklenemedi";
        resim.replaceWith(alan);
      };
      kart.appendChild(resim);
    } else {
      const alan = document.createElement("div");
      alan.className = "no-image";
      alan.textContent = "Ürün görseli";
      kart.appendChild(alan);
    }

    const govde = document.createElement("div");
    govde.className = "product-body";

    const baslik = document.createElement("h3");
    baslik.textContent = urun.name || "İsimsiz ürün";

    const aciklama = document.createElement("p");
    aciklama.className = "product-description";
    aciklama.textContent = urun.description || "Ürün açıklaması bulunmuyor.";

    const alt = document.createElement("div");
    alt.className = "product-bottom";

    const fiyat = document.createElement("div");
    fiyat.className = "price";
    fiyat.textContent = `${Number(urun.price).toLocaleString("tr-TR")} TL`;

    const stok = document.createElement("div");
    const stokMiktari = Number(urun.stock) || 0;
    stok.className = stokMiktari === 0 ? "stock out" : stokMiktari <= 3 ? "stock low" : "stock";
    stok.textContent = stokMiktari > 0
      ? stokMiktari === 1 ? "Son 1 adet" : stokMiktari <= 3 ? `Son ${stokMiktari} adet` : `Stok: ${stokMiktari}`
      : "Stokta yok";

    alt.append(fiyat, stok);

    const ekleButonu = document.createElement("button");
    ekleButonu.className = "add-button";
    ekleButonu.textContent = stokMiktari > 0
      ? "Sepete Ekle"
      : "Stokta Yok";
    ekleButonu.disabled = stokMiktari <= 0;

    ekleButonu.addEventListener("click", () => sepeteEkle(urun));

    const detailLink=document.createElement("a");detailLink.href="urun-detay.html?id="+encodeURIComponent(urun.id);detailLink.textContent="Detay ve kişiselleştir →";detailLink.style.cssText="display:block;margin:10px 0;color:#d0b1ff";
    govde.append(baslik, aciklama, alt, detailLink, ekleButonu, window.dkmnFavorites.button(urun.id), window.dkmnCompare.button(urun.id));
    kart.appendChild(govde);
    urunListesi.appendChild(kart);
  });
}

async function kategorileriYukle() {
  const { data, error } = await supabaseClient
    .from("Katagori")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Kategori yükleme hatası:", error);
    return;
  }

  (data || []).forEach(kategori => {
    const option = document.createElement("option");
    option.value = kategori.id;
    option.textContent = kategori.name;
    kategoriFiltre.appendChild(option);
  });
}

async function urunleriYukle() {
  urunListesi.innerHTML = `<div class="message">Ürünler yükleniyor...</div>`;

  const { data, error } = await supabaseClient
    .from("products")
    .select("id, name, description, price, stock, image_url, category_id, is_active, created_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Ürün yükleme hatası:", error);
    urunListesi.innerHTML = `
      <div class="message">
        Ürünler şu anda yüklenemedi. Lütfen daha sonra tekrar deneyin.
      </div>
    `;
    urunSayisi.textContent = "Ürünler yüklenemedi.";
    return;
  }

  tumUrunler = data || [];
  urunleriGoster();
}

aramaKutusu.addEventListener("input", urunleriGoster);
kategoriFiltre.addEventListener("change", urunleriGoster);
document.getElementById("urun-siralama").addEventListener("change", urunleriGoster);

window.addEventListener("storage", event => {
  if (event.key === "dkmn_sepet") {
    sepetSayisiniGuncelle();
  }
});

sepetSayisiniGuncelle();

async function sayfayiBaslat() {
  await kategorileriYukle();
  await urunleriYukle();
}

sayfayiBaslat();
