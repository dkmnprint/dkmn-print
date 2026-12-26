const SUPABASE_URL = "https://gxdrgcsldneiazqknhgk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const liste = document.getElementById("kategori-listesi");
const urunListe = document.getElementById("urun-listesi");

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

async function yukleKategoriler() {
  try {
    const { data, error } = await supabaseClient
      .from("Katagori")
      .select("id, name, description, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    liste.replaceChildren();

    if (!data || data.length === 0) {
      liste.textContent = "Henüz aktif kategori bulunmuyor.";
      return;
    }

    data.forEach((kategori, index) => {
      const kart = document.createElement("a");

      kart.className = "product category-card";
      kart.href = "kategori.html?id=" + encodeURIComponent(kategori.id);

      const foto = document.createElement("div");
      foto.className = "photo";
      foto.textContent = "✦";

      const govde = document.createElement("div");
      govde.className = "product-body";

      const etiket = document.createElement("span");
      etiket.className = "tag";
      etiket.textContent =
        String(index + 1).padStart(2, "0") + " / KATEGORİ";

      const baslik = document.createElement("h3");
      baslik.textContent = kategori.name || "İsimsiz kategori";

      const aciklama = document.createElement("p");
      aciklama.textContent =
        kategori.description || "Özgün 3D baskı tasarımları.";

      const alt = document.createElement("div");
      alt.className = "price";
      alt.textContent = "Ürünleri keşfet ↗";

      govde.append(etiket, baslik, aciklama, alt);
      kart.append(foto, govde);
      liste.appendChild(kart);
    });

  } catch (error) {
    console.error("Kategori yükleme hatası:", error);
    liste.textContent = "Kategoriler yüklenemedi. Bağlantıyı kontrol edin.";
  }
}

async function yukleUrunler() {
  try {
    const { data, error } = await supabaseClient
      .from("products")
      .select("id, name, description, price, stock, image_url")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    urunListe.replaceChildren();

    if (!data || data.length === 0) {
      urunListe.textContent = "Henüz satışta ürün bulunmuyor.";
      return;
    }

    data.forEach((urun, index) => {
      const kart = document.createElement("article");
      kart.className = "product";

      const foto = document.createElement("div");
      foto.className = "photo";

      if (urun.image_url) {
        const img = document.createElement("img");
        img.src = urun.image_url;
        img.alt = urun.name;
        img.loading = "lazy";
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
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
      baslik.textContent = urun.name;

      const aciklama = document.createElement("p");
      aciklama.textContent =
        urun.description || "DKMN PRINT özgün tasarımı.";

      const fiyat = document.createElement("div");
      fiyat.className = "price";
      fiyat.textContent = Number(urun.price).toLocaleString("tr-TR", {
        style: "currency",
        currency: "TRY"
      });

      const ekleButonu = document.createElement("button");
      ekleButonu.className = "btn";
      ekleButonu.textContent = "SEPETE EKLE";
      ekleButonu.style.marginTop = "15px";

      ekleButonu.onclick = () => {
        sepeteEkle(urun);
      };

      if (Number(urun.stock) <= 0) {
        ekleButonu.disabled = true;
        ekleButonu.textContent = "STOKTA YOK";
      }

      govde.append(etiket, baslik, aciklama, fiyat, ekleButonu);
      kart.append(foto, govde);
      urunListe.appendChild(kart);
    });

  } catch (error) {
    console.error("Ürün yükleme hatası:", error);
    urunListe.textContent = "Ürünler şu anda yüklenemedi.";
  }
}

/* Sayfa ilk açıldığında sepet sayısını göster */
sepetSayisiniGuncelle();

/* Diğer sekmelerde sepet değişirse sayacı yenile */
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

/* Supabase verilerini yükle */
yukleKategoriler();

console.log("DKMN PRINT - Supabase bağlantısı hazır.");
