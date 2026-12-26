const SUPABASE_URL = "https://gxdrgcsldneiazqknhgk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const kategoriBaslik = document.getElementById("kategori-baslik");
const kategoriAciklama = document.getElementById("kategori-aciklama");
const urunListe = document.getElementById("urun-listesi");
const urunSayisi = document.getElementById("urun-sayisi");

let sepet = [];

try {
  sepet = JSON.parse(localStorage.getItem("dkmn_sepet") || "[]");

  if (!Array.isArray(sepet)) {
    sepet = [];
  }
} catch (error) {
  sepet = [];
}

function sepetSayisiniGuncelle() {
  const sayac = document.getElementById("count");

  const toplamAdet = sepet.reduce(
    (toplam, urun) => toplam + Number(urun.quantity || 0),
    0
  );

  sayac.textContent = toplamAdet;
}

function sepetKaydet() {
  localStorage.setItem("dkmn_sepet", JSON.stringify(sepet));
  sepetSayisiniGuncelle();
}

function sepeteEkle(urun) {
  const stok = Number(urun.stock);
  const fiyat = Number(urun.price);

  if (stok <= 0) {
    alert("Bu ürün şu anda stokta yok.");
    return;
  }

  const mevcut = sepet.find(u => u.id === urun.id);

  if (mevcut) {
    if (mevcut.quantity >= stok) {
      alert("Stok sınırına ulaştınız.");
      return;
    }

    mevcut.quantity++;
  } else {
    sepet.push({
      id: urun.id,
      name: urun.name,
      price: fiyat,
      stock: stok,
      quantity: 1
    });
  }

  sepetKaydet();
  alert("Ürün sepetinize eklendi.");
}

function urunKartiniOlustur(urun, index) {
  const kart = document.createElement("article");
  kart.className = "product";

  const foto = document.createElement("div");
  foto.className = "photo";

  if (urun.image_url) {
    const img = document.createElement("img");
    img.src = urun.image_url;
    img.alt = urun.name || "DKMN PRINT ürünü";
    img.loading = "lazy";
    foto.appendChild(img);
  } else {
    foto.textContent = "✦";
  }

  const govde = document.createElement("div");
  govde.className = "product-body";

  const etiket = document.createElement("span");
  etiket.className = "tag";
  etiket.textContent =
    String(index + 1).padStart(2, "0") + " / ÜRÜN";

  const baslik = document.createElement("h3");
  baslik.textContent = urun.name || "İsimsiz ürün";

  const aciklama = document.createElement("p");
  aciklama.textContent =
    urun.description || "DKMN PRINT özgün tasarımı.";

  const fiyat = document.createElement("div");
  fiyat.className = "price";
  fiyat.textContent = Number(urun.price).toLocaleString("tr-TR", {
    style:"currency",
    currency:"TRY"
  });

  const stok = document.createElement("div");
  stok.className = "stock";
  stok.textContent = Number(urun.stock) > 0
    ? "Stok: " + urun.stock
    : "Stokta yok";

  const ekleButonu = document.createElement("button");
  ekleButonu.className = "btn";
  ekleButonu.textContent = "SEPETE EKLE";

  ekleButonu.disabled = Number(urun.stock) <= 0;

  if (ekleButonu.disabled) {
    ekleButonu.textContent = "STOKTA YOK";
  }

  ekleButonu.onclick = () => {
    sepeteEkle(urun);
  };

  const detailLink=document.createElement("a");
  detailLink.href="urun-detay.html?id="+encodeURIComponent(urun.id);
  detailLink.textContent="Detay ve kişiselleştir →";
  detailLink.style.cssText="display:block;margin:10px 0;color:#d0b1ff";
  govde.append(etiket,baslik,aciklama,fiyat,stok,detailLink,ekleButonu);

  kart.append(foto, govde);

  return kart;
}

async function kategoriyiYukle() {
  const params = new URLSearchParams(window.location.search);
  const kategoriId = Number(params.get("id"));

  if (!Number.isSafeInteger(kategoriId) || kategoriId <= 0) {
    kategoriBaslik.textContent = "Kategori bulunamadı";
    kategoriAciklama.textContent = "Geçerli bir kategori bağlantısı bulunamadı.";
    urunSayisi.textContent = "";
    urunListe.innerHTML = "";
    const mesaj = document.createElement("div");
    mesaj.className = "message";
    mesaj.textContent = "Lütfen ana sayfadan bir kategori seçin.";
    urunListe.appendChild(mesaj);
    return;
  }

  try {
    const { data: kategori, error: kategoriHatasi } =
      await supabaseClient
        .from("Katagori")
        .select("id, name, description")
        .eq("id", kategoriId)
        .eq("is_active", true)
        .maybeSingle();

    if (kategoriHatasi) throw kategoriHatasi;

    if (!kategori) {
      kategoriBaslik.textContent = "Kategori bulunamadı";
      kategoriAciklama.textContent =
        "Bu kategori mevcut değil veya şu anda aktif değil.";
      urunSayisi.textContent = "";
      urunListe.replaceChildren();

      const mesaj = document.createElement("div");
      mesaj.className = "message";
      mesaj.textContent = "Ana sayfaya dönerek diğer kategorileri inceleyebilirsin.";
      urunListe.appendChild(mesaj);
      return;
    }

    kategoriBaslik.textContent = kategori.name;
    kategoriAciklama.textContent =
      kategori.description || "DKMN PRINT özgün 3D baskı koleksiyonu.";

    const { data: urunler, error: urunHatasi } =
      await supabaseClient
        .from("products")
        .select("id, name, description, price, stock, image_url, category_id")
        .eq("category_id", kategori.id)
        .eq("is_active", true)
        .order("created_at", { ascending:false });

    if (urunHatasi) throw urunHatasi;

    urunListe.replaceChildren();

    if (!urunler || urunler.length === 0) {
      urunSayisi.textContent = "Henüz ürün bulunmuyor.";

      const mesaj = document.createElement("div");
      mesaj.className = "message";
      mesaj.textContent = "Bu kategoriye henüz ürün eklenmemiş.";
      urunListe.appendChild(mesaj);
      return;
    }

    urunSayisi.textContent = urunler.length + " ürün listeleniyor.";

    urunler.forEach((urun, index) => {
      urunListe.appendChild(urunKartiniOlustur(urun, index));
    });

  } catch (error) {
    console.error("Kategori yükleme hatası:", error);

    kategoriBaslik.textContent = "Bir hata oluştu";
    kategoriAciklama.textContent =
      "Kategori bilgileri şu anda yüklenemiyor.";

    urunSayisi.textContent = "";

    urunListe.replaceChildren();

    const mesaj = document.createElement("div");
    mesaj.className = "message";
    mesaj.textContent =
      "Bağlantı veya veri yükleme hatası oluştu. Lütfen daha sonra tekrar deneyin.";

    urunListe.appendChild(mesaj);
  }
}

sepetSayisiniGuncelle();

window.addEventListener("storage", (event) => {
  if (event.key === "dkmn_sepet") {
    try {
      sepet = JSON.parse(event.newValue || "[]");

      if (!Array.isArray(sepet)) {
        sepet = [];
      }
    } catch (error) {
      sepet = [];
    }

    sepetSayisiniGuncelle();
  }
});

kategoriyiYukle();

console.log("DKMN PRINT - Kategori sayfası hazır.");
