const SUPABASE_URL =
  "https://gxdrgcsldneiazqknhgk.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, function(char) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char];
  });
}
const form = document.getElementById("loginForm");
const message = document.getElementById("message");
const button = document.getElementById("loginButton");

async function verifyTotp(factorId,code){
 if(!/^\d{6}$/.test(code))throw Error("Altı haneli kod gerekli.");
 const challenge=await supabaseClient.auth.mfa.challenge({factorId});
 if(challenge.error)throw challenge.error;
 const verified=await supabaseClient.auth.mfa.verify({factorId,challengeId:challenge.data.id,code});
 if(verified.error)throw verified.error;
 const level=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
 if(level.error||level.data.currentLevel!=="aal2")throw Error("İkinci aşama doğrulanamadı.");
}
async function challengeExistingMfa(){
 const level=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
 if(level.error)throw level.error;
 if(level.data.nextLevel!=="aal2"||level.data.currentLevel==="aal2")return;
 const factors=await supabaseClient.auth.mfa.listFactors();
 if(factors.error)throw factors.error;
 const factor=factors.data.totp.find(f=>f.status==="verified");
 if(!factor)throw Error("Doğrulayıcı bulunamadı.");
 const code=prompt("Doğrulayıcı uygulamandaki altı haneli kodu gir.");
 if(code===null)throw Error("Giriş iptal edildi.");
 await verifyTotp(factor.id,code.trim());
}
async function setupMfa(){
 const panel=document.createElement("section");
 panel.style.cssText="margin:20px 0;padding:16px;border:1px solid #41385d;border-radius:12px";
 const title=document.createElement("h2");title.textContent="İki aşamalı doğrulama";panel.append(title);
 const info=document.createElement("p");info.setAttribute("role","status");panel.append(info);
 const start=document.createElement("button");start.type="button";start.textContent="Doğrulayıcı uygulaması bağla";panel.append(start);
 const logout=document.getElementById("logoutButton");logout.parentNode.insertBefore(panel,logout);
 const level=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
 if(level.error){start.disabled=true;info.textContent="Güvenlik ayarları yüklenemedi.";return;}
 if(level.data.nextLevel==="aal2"){start.hidden=true;info.textContent="İki aşamalı doğrulama etkin.";return;}
 info.textContent="Hesabını korumak için telefonundaki doğrulayıcı uygulamasını bağla.";
 start.onclick=async()=>{
   start.disabled=true;
   try{
     const enroll=await supabaseClient.auth.mfa.enroll({factorType:"totp",friendlyName:"DKMN Studio "+Date.now()});
     if(enroll.error)throw enroll.error;
     const factorId=enroll.data.id,qr=document.createElement("img");
     qr.alt="Doğrulayıcı kurulum kodu";qr.src=enroll.data.totp.qr_code;qr.style.cssText="max-width:200px;background:#fff;padding:8px;display:block;";
     const secret=document.createElement("p");secret.textContent="Elle kurulum anahtarı: "+enroll.data.totp.secret;secret.style.overflowWrap="anywhere";
     const code=document.createElement("input");code.placeholder="6 haneli kod";code.inputMode="numeric";code.autocomplete="one-time-code";code.maxLength=6;
     const verify=document.createElement("button");verify.type="button";verify.textContent="Doğrulamayı etkinleştir";
     const cancel=document.createElement("button");cancel.type="button";cancel.textContent="İptal";
     const enrollment=document.createElement("div");enrollment.append(qr,secret,code,verify,cancel);panel.append(enrollment);
     start.hidden=true;info.textContent="QR kodunu telefonunla tara. Kurulum anahtarını kimseyle paylaşma.";
     verify.onclick=async()=>{verify.disabled=true;try{await verifyTotp(factorId,code.value.trim());enrollment.remove();info.textContent="İki aşamalı doğrulama etkin. Sonraki girişlerde kod istenecek.";}catch{info.textContent="Kod doğrulanamadı. Güncel kodu girip tekrar dene.";verify.disabled=false;}};
     cancel.onclick=async()=>{cancel.disabled=true;try{const result=await supabaseClient.auth.mfa.unenroll({factorId});if(result.error)throw result.error;enrollment.remove();start.hidden=false;start.disabled=false;info.textContent="Kurulum iptal edildi.";}catch{cancel.disabled=false;info.textContent="Kurulum iptal edilemedi. Tekrar deneyin.";}}; 
   }catch{start.disabled=false;info.textContent="Doğrulayıcı kurulamadı. Supabase MFA ayarlarını kontrol edin.";}
 };
}

async function showStudioDashboard(){
 const dashboard=document.getElementById("dashboard");
 if(!dashboard.hidden)return;
 message.textContent="Yönetici girişi başarılı!";
 form.hidden=true;
 document.getElementById("forgotPassword").hidden=true;
 document.getElementById("recoveryBox").hidden=true;
 document.querySelector("h1").hidden=true;
 document.querySelector(".description").hidden=true;
 document.getElementById("password").value="";
 dashboard.hidden=false;
 document.querySelector(".login").style.maxWidth="900px";
 document.querySelector(".login").style.width="100%";
 if(dashboard.dataset.studioPage==="security")setupMfa().catch(()=>{});
 try{await loadDashboard();}catch{message.textContent="Panel bilgileri yüklenemedi. Sayfayı yenileyin.";}
}
async function restoreStudioSession(){
 if(recoveryMode)return;
 button.disabled=true;
 try{
   const {data:sessionData,error:sessionError}=await supabaseClient.auth.getSession();
   if(sessionError||!sessionData?.session)return;
   const {data:userData,error:userError}=await supabaseClient.auth.getUser();
   if(userError||!userData?.user)return;
   const level=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
   if(level.error|| (level.data.nextLevel==="aal2"&&level.data.currentLevel!=="aal2"))return;
   const {data,error}=await supabaseClient.rpc("is_admin");
   if(!error&&data===true)await showStudioDashboard();
 }catch{message.textContent="Oturum doğrulanamadı. Lütfen yeniden giriş yapın.";}
 finally{button.disabled=false;}
}

form.addEventListener("submit", async function(event) {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if(button.disabled)return;
  button.disabled = true;
  const resetButton=document.getElementById("forgotPassword");resetButton.disabled=true;
  button.textContent = "GİRİŞ KONTROL EDİLİYOR...";
  message.textContent = "";

  try {
    const captcha = await window.DKMNCaptcha.options(button,"studio_login");
    const { data, error } =
      await supabaseClient.auth.signInWithPassword({
        email,
        password, options: captcha
      });
if (error) throw error;
await challengeExistingMfa();
    const { data: isAdmin, error: adminError } =
  await supabaseClient.rpc("is_admin");

if (adminError) throw adminError;

if (isAdmin !== true) {
  message.textContent = "Bu hesap yönetici yetkisine sahip değil.";
  await supabaseClient.auth.signOut();
  return;
}

await showStudioDashboard();
  } catch (error) {
    message.textContent=error?.message==="CAPTCHA_UNAVAILABLE"?"Bot doğrulaması tamamlanamadı. Yeniden deneyin.":"Giriş başarısız. Bilgileri kontrol edin.";await supabaseClient.auth.signOut();
  } finally {
    button.disabled = false;resetButton.disabled=false;
    button.textContent = "GÜVENLİ GİRİŞ YAP";
  }
});
// Şifre sıfırlama e-postası gönder
document.getElementById("forgotPassword").addEventListener("click", async function() {
  const email = document.getElementById("email").value.trim();

  if (!email) {
    message.textContent = "Önce e-posta adresini yaz.";
    return;
  }

  if (button.disabled || this.disabled) return;
  button.disabled = this.disabled = true;
  message.textContent = "E-posta gönderiliyor...";
  try {
    const captcha = await window.DKMNCaptcha.options(this,"studio_reset");
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: new URL("studio.html", location.href).href, ...captcha
    });
    if(error) throw error;
    message.textContent = "Adres uygunsa şifre yenileme bağlantısı gönderilecektir.";
  } catch(error) {
    message.textContent = error?.message==="CAPTCHA_UNAVAILABLE"?"Bot doğrulaması tamamlanamadı. Yeniden deneyin.":"E-posta isteği tamamlanamadı. Daha sonra yeniden deneyin.";
  } finally { button.disabled = this.disabled = false; }
});
// Yeni şifre belirleme ekranı
const recoveryMode = new URLSearchParams(
  window.location.hash.substring(1)
).get("type") === "recovery";

if (recoveryMode) {
  document.getElementById("loginForm").style.display = "none";
  document.getElementById("forgotPassword").style.display = "none";
document.getElementById("recoveryBox").hidden = false;
}

// Yeni şifreyi kaydet
document.getElementById("recoveryForm").addEventListener("submit", async function(event) {
  event.preventDefault();

  const password = document.getElementById("newPassword").value;

  if (password.length < 8) {
    message.textContent = "Şifre en az 8 karakter olmalı.";
    return;
  }

  const { error } = await supabaseClient.auth.updateUser({
    password: password
  });

  message.textContent = error
    ? "Şifre güncellenemedi: " + error.message
    : "Şifren başarıyla yenilendi. Şimdi giriş yapabilirsin.";
});
// Ürün formuna kategorileri yükle
async function loadProductCategories() {
  if(!document.getElementById("productCategory"))return;
  const { data, error } = await supabaseClient
    .from("Katagori")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const select = document.getElementById("productCategory");

  if (error) {
    message.textContent = "Kategoriler yüklenemedi: " + error.message;
    return;
  }

  select.innerHTML = '<option value="">Kategori seç</option>';

  data.forEach(category => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    select.appendChild(option);
  });
}
  // Dashboard verilerini yükle
async function loadDashboard() {
  await loadProductCategories();
  if(!document.getElementById("totalProducts")||!document.getElementById("totalCategories"))return;
  const { count: productCount, error: productError } =
    await supabaseClient
      .from("products")
      .select("*", { count: "exact", head: true });

  if (productError) {
    message.textContent = "Ürün bilgileri alınamadı: " + productError.message;
    return;
  }

  document.getElementById("totalProducts").textContent =
    productCount ?? 0;

  const { count: categoryCount, error: categoryError } =
    await supabaseClient
      .from("Katagori")
      .select("*", { count: "exact", head: true });

  if (categoryError) {
    message.textContent = "Kategori bilgileri alınamadı: " + categoryError.message;
    return;
  }

  document.getElementById("totalCategories").textContent =
    categoryCount ?? 0;
}
// Kategorileri listele
document.getElementById("showCategories")?.addEventListener("click", async function() {
  const area = document.getElementById("categoryArea");
  area.textContent = "Kategoriler yükleniyor...";

  const { data, error } = await supabaseClient
    .from("Katagori")
    .select("id, name, description, is_active, sort_order")
    .order("sort_order", { ascending: true });

  if (error) {
    area.textContent = "Kategoriler yüklenemedi: " + error.message;
    return;
  }

  area.innerHTML = "";

  if (!data.length) {
    area.textContent = "Henüz kategori bulunmuyor.";
    return;
  }

  data.forEach(category => {
    const item = document.createElement("div");

    item.style.cssText = `
      padding:15px;
      margin-bottom:12px;
      background:#090e17;
      border:1px solid #263140;
      border-radius:10px;
    `;

    const name = document.createElement("h3");
    name.textContent = category.name;

    const description = document.createElement("p");
    description.textContent = category.description || "";

    const status = document.createElement("p");
    status.textContent = category.is_active ? "Durum: Aktif" : "Durum: Pasif";

    const editButton = document.createElement("button");
    editButton.textContent = "KATEGORİYİ DÜZENLE";
    editButton.style.marginTop = "12px";

    editButton.addEventListener("click", async function() {
      const newName = prompt("Kategori adı:", category.name);
      if (newName === null || !newName.trim() || newName.trim().length>200) return;

      const newDescription = prompt(
        "Kategori açıklaması:",
        category.description || ""
      );
      if (newDescription === null || newDescription.trim().length>12000) return;

      const slug = newName.trim()
        .toLowerCase()
        .replaceAll("ı", "i")
        .replaceAll("ğ", "g")
        .replaceAll("ü", "u")
        .replaceAll("ş", "s")
        .replaceAll("ö", "o")
        .replaceAll("ç", "c")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const { error } = await supabaseClient
        .from("Katagori")
        .update({
          name: newName.trim(),
          description: newDescription.trim(),
          slug
        })
        .eq("id", category.id);

      if (error) {
        alert("Kategori güncellenemedi: " + error.message);
        return;
      }

      alert("Kategori güncellendi!");
      document.getElementById("showCategories").click();
      await loadProductCategories();
    });

    const toggleButton = document.createElement("button");
    toggleButton.textContent = category.is_active ? "PASİF YAP" : "AKTİF YAP";
    toggleButton.style.cssText = `
      margin-top:10px;
      background:#293446;
      color:white;
    `;

    toggleButton.addEventListener("click", async function() {
      const newStatus = !category.is_active;

      const { error } = await supabaseClient
        .from("Katagori")
        .update({ is_active: newStatus })
        .eq("id", category.id);

      if (error) {
        alert("Kategori durumu değiştirilemedi: " + error.message);
        return;
      }

      alert("Kategori durumu güncellendi!");
      document.getElementById("showCategories").click();
      await loadProductCategories();
    });

    item.appendChild(name);
    item.appendChild(description);
    item.appendChild(status);
    item.appendChild(editButton);
    item.appendChild(toggleButton);

    area.appendChild(item);
  });
});
  
  // Yeni kategori kaydet
document.getElementById("addCategoryForm")?.addEventListener("submit", async function(event) {
  event.preventDefault();

  const name = document.getElementById("categoryName").value.trim();
  const description = document.getElementById("categoryDescription").value.trim();

  if (!name || !description) {
    message.textContent = "Lütfen kategori bilgilerini doldur.";
    return;
  }

  const slug = name
    .toLowerCase()
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const { error } = await supabaseClient
    .from("Katagori")
    .insert([{
      name,
      slug,
      description,
      sort_order: 0,
      is_active: true
    }]);

  if (error) {
    message.textContent = "Kategori eklenemedi: " + error.message;
    return;
  }

  message.textContent = "Kategori başarıyla eklendi!";
  document.getElementById("addCategoryForm").reset();

  await loadDashboard();
});

// SİPARİŞLERİ LİSTELE
document.getElementById("showOrders")?.addEventListener("click", async function() {
  const area = document.getElementById("orderArea");

  area.innerHTML = "Siparişler yükleniyor...";

  const { data: orders, error } = await supabaseClient
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    area.textContent = "Siparişler yüklenemedi. Lütfen tekrar deneyin.";
    return;
  }

  if (!orders || orders.length === 0) {
    area.innerHTML = "Henüz sipariş bulunmuyor.";
    return;
  }

  area.innerHTML = "";

  orders.forEach(function(order) {
    const item = document.createElement("div");

    item.style.cssText = `
      margin-bottom:15px;
      padding:18px;
      background:#090e17;
      border:1px solid #263140;
      border-radius:10px;
    `;

    const title = document.createElement("h3");
    title.textContent = "Sipariş #" + order.id;

    const details = document.createElement("div");
    details.style.cssText = "line-height:1.8;color:#cbd5e1;";

    details.innerHTML = `
      <p><strong>Müşteri:</strong> ${escapeHtml(order.customer_name)}</p>
      <p><strong>E-posta:</strong> ${escapeHtml(order.customer_email || "-")}</p>
      <p><strong>Telefon:</strong> ${escapeHtml(order.customer_phone)}</p>
      <p><strong>Adres:</strong> ${escapeHtml(order.shipping_address)}</p>
      <p><strong>Tutar:</strong> ${Number(order.total).toFixed(2)} TL</p>
      <p><strong>Ödeme:</strong> ${escapeHtml(order.payment_status)}</p>
      <p><strong>Sipariş notu:</strong> ${escapeHtml(order.customer_note || "-")}</p>
    `;

    const statusLabel = document.createElement("p");
    statusLabel.textContent = "Sipariş durumu:";

    const statusSelect = document.createElement("select");
    statusSelect.style.cssText = `
      width:100%;
      padding:12px;
      background:#111722;
      color:white;
      border:1px solid #263140;
      border-radius:8px;
    `;

    const statuses = [
      ["pending", "Beklemede"],
      ["confirmed", "Onaylandı"],
      ["preparing", "Hazırlanıyor"],
      ["shipped", "Kargoya Verildi"],
      ["delivered", "Teslim Edildi"],
      ["cancelled", "İptal Edildi"]
    ];

    statuses.forEach(function(status) {
      const option = document.createElement("option");
      option.value = status[0];
      option.textContent = status[1];
      statusSelect.appendChild(option);
    });

    statusSelect.value = order.status;

    const saveButton = document.createElement("button");
    saveButton.textContent = "DURUMU GÜNCELLE";
    saveButton.style.marginTop = "12px";

    saveButton.addEventListener("click", async function() {
      const { error } = await supabaseClient
        .from("orders")
        .update({ status: statusSelect.value })
        .eq("id", order.id);

      if (error) {
        alert("Durum güncellenemedi: " + error.message);
        return;
      }

      alert("Sipariş durumu güncellendi!");
    });

    item.appendChild(title);
    item.appendChild(details);
    item.appendChild(statusLabel);
    item.appendChild(statusSelect);
    item.appendChild(saveButton);

    area.appendChild(item);
  });
});

  // Ürünleri listele
  // Yeni ürün kaydet
document.getElementById("addProductForm")?.addEventListener("submit", async function(event) {
  event.preventDefault();

  const name = document.getElementById("productName").value.trim();
  const description = document.getElementById("productDescription").value.trim();
  const price = Number(document.getElementById("productPrice").value);
  const stock = Number(document.getElementById("productStock").value);
  const category_id = Number(document.getElementById("productCategory").value);
const imageFile = document.getElementById("productImage").files[0];
if(!name || name.length>200 || !description || description.length>12000 || !Number.isSafeInteger(category_id) || category_id<=0 || !Number.isFinite(price) || price<=0 || !Number.isSafeInteger(stock) || stock<0 || stock>2147483647){message.textContent="Ürün alanlarını kontrol edin.";return;}
const {data:permission,error:permissionError}=await supabaseClient.rpc("is_admin");
if(permissionError || permission!==true){message.textContent="Yönetici yetkisi gerekli.";return;}
let image_url = null;

if (imageFile) {
  let safeImage;
  try{
    if(!["image/png","image/jpeg","image/webp"].includes(imageFile.type)||imageFile.size<=0||imageFile.size>5*1024*1024)throw Error("Geçersiz görsel.");
    const bitmap=await createImageBitmap(imageFile);
    try{
      if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>25000000)throw Error("Görsel çok büyük.");
      const scale=Math.min(1,2000/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
      safeImage=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",0.88));
      if(!safeImage||safeImage.type!=="image/webp"||safeImage.size>5*1024*1024)throw Error("Görsel dönüştürülemedi.");
    }finally{bitmap.close();}
  }catch{message.textContent="Geçerli PNG, JPEG veya WebP (en fazla 5 MB) seçin.";return;}
  const fileName=crypto.randomUUID()+".webp";

  const { error: uploadError } = await supabaseClient
    .storage
    .from("product-images")
    .upload(fileName,safeImage,{contentType:"image/webp",upsert:false});

  if (uploadError) {
    message.textContent = "Görsel yüklenemedi: " + uploadError.message;
    return;
  }

  const { data: imageData } = supabaseClient
    .storage
    .from("product-images")
    .getPublicUrl(fileName);

  image_url = imageData.publicUrl;
}
  if (
  !name ||
  !description ||
  !category_id ||
  !Number.isFinite(price) ||
  price <= 0 ||
  !Number.isInteger(stock) ||
  stock < 0
) {
  message.textContent = "Lütfen tüm alanları doğru doldur.";
  return;
}
  
  const slug = name
    .toLowerCase()
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const { error } = await supabaseClient
    .from("products")
    .insert([{
      name,
      slug,
      description,
      price,
      stock,
      category_id,
       image_url,
      is_active: true,
      is_featured: false
    }]);

  if (error) {
    message.textContent = "Ürün kaydedilemedi: " + error.message;
    return;
  }

  message.textContent = "Ürün başarıyla kaydedildi!";
  document.getElementById("addProductForm").reset();

  await loadDashboard();
});

document.getElementById("showProducts")?.addEventListener("click", async function() {
  const area = document.getElementById("productArea");
  area.textContent = "Ürünler yükleniyor...";

  const { data, error } = await supabaseClient
    .from("products")
   .select("id, name, description, price, stock, image_url, is_active")
    .order("created_at", { ascending: false });

  if (error) {
    area.textContent = "Ürünler yüklenemedi: " + error.message;
    return;
  }

  area.innerHTML = "";

  if (!data.length) {
    area.textContent = "Henüz ürün bulunmuyor.";
    return;
  }

  data.forEach(product => {
    const item = document.createElement("div");

    item.style.cssText = `
      display:flex;
      align-items:center;
      flex-wrap:wrap;
      gap:15px;
      padding:15px;
      margin-bottom:12px;
      background:#090e17;
      border:1px solid #263140;
      border-radius:10px;
    `;

    if (product.image_url) {
      const img = document.createElement("img");
      img.src = product.image_url;
      img.alt = product.name;
      img.style.cssText = `
        width:85px;
        height:85px;
        object-fit:cover;
        border-radius:8px;
      `;
      item.appendChild(img);
    }

    const details = document.createElement("div");
    details.style.flex = "1";

    const name = document.createElement("h3");
    name.textContent = product.name;

    const info = document.createElement("p");
    info.textContent = `${product.price} TL | Stok: ${product.stock}`;

    details.appendChild(name);
    details.appendChild(info);

    item.appendChild(details);

    // ÜRÜNÜ DÜZENLE
    const editButton = document.createElement("button");
    editButton.textContent = "ÜRÜNÜ DÜZENLE";
    editButton.style.cssText = `
      width:auto;
      padding:10px 15px;
      margin-top:10px;
      background:#b494ef;
      color:#10150a;
      border-radius:7px;
    `;

    editButton.addEventListener("click", async function() {
      const newName = prompt("Ürün adı:", product.name);
      if (newName === null || !newName.trim()) return;

      const newDescription = prompt(
        "Ürün açıklaması:",
        product.description || ""
      );
      if (newDescription === null) return;

      const newPrice = prompt("Ürün fiyatı:", product.price);
      if (newPrice === null) return;

      const newStock = prompt("Ürün stoğu:", product.stock);
      if (newStock === null) return;

      const price = Number(newPrice);
      const stock = Number(newStock);

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        alert("Fiyat veya stok bilgisi hatalı.");
        return;
      }

      const slug = newName.trim()
        .toLowerCase()
        .replaceAll("ı", "i")
        .replaceAll("ğ", "g")
        .replaceAll("ü", "u")
        .replaceAll("ş", "s")
        .replaceAll("ö", "o")
        .replaceAll("ç", "c")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const { error } = await supabaseClient
        .from("products")
        .update({
          name: newName.trim(),
          description: newDescription.trim(),
          slug,
          price,
          stock
        })
        .eq("id", product.id);

      if (error) {
        alert("Ürün güncellenemedi: " + error.message);
        return;
      }

      alert("Ürün başarıyla güncellendi!");
      document.getElementById("showProducts").click();
    });

    details.appendChild(editButton);

    // ÜRÜNÜ SİL
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "ÜRÜNÜ SİL";
    deleteButton.style.cssText = `
      width:auto;
      padding:10px 15px;
      margin-top:10px;
      margin-left:8px;
      background:#e54848;
      color:white;
      border-radius:7px;
    `;

    deleteButton.addEventListener("click", async function() {
      const confirmed = confirm(
        `"${product.name}" ürününü silmek istediğine emin misin?`
      );

      if (!confirmed) return;

      const { error } = await supabaseClient
        .from("products")
        .delete()
        .eq("id", product.id);

      if (error) {
        alert("Ürün silinemedi: " + error.message);
        return;
      }

      alert("Ürün başarıyla silindi!");
      document.getElementById("showProducts").click();
    });

    details.appendChild(deleteButton);
// ÜRÜNÜ AKTİF / PASİF YAP
const toggleButton = document.createElement("button");
toggleButton.textContent = product.is_active ? "PASİF YAP" : "AKTİF YAP";

toggleButton.style.cssText = `
  width:auto;
  padding:10px 15px;
  margin-top:10px;
  margin-left:8px;
  background:#293446;
  color:white;
  border-radius:7px;
`;

toggleButton.addEventListener("click", async function() {
  const newStatus = !product.is_active;

  const { error } = await supabaseClient
    .from("products")
    .update({ is_active: newStatus })
    .eq("id", product.id);

  if (error) {
    alert("Ürün durumu değiştirilemedi: " + error.message);
    return;
  }

  alert("Ürün durumu güncellendi!");
  document.getElementById("showProducts").click();
});

details.appendChild(toggleButton);
    area.appendChild(item);
  });
});

document.getElementById("logoutButton").addEventListener("click", async function() {
  await supabaseClient.auth.signOut();
  window.location.reload();
});

// Every page confirms the current user and database admin role before displaying data.
document.addEventListener("DOMContentLoaded",restoreStudioSession,{once:true});
supabaseClient.auth.onAuthStateChange(event=>{
 const dashboard=document.getElementById("dashboard");
 if(event==="SIGNED_OUT"&&!dashboard.hidden){dashboard.hidden=true;window.location.reload();}
});
