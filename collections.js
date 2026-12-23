(() => {
  const client = window.dkmnCollectionsClient || (typeof supabaseClient !== "undefined" && supabaseClient);
  if (!client) return;
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  const status = (box, text) => box.replaceChildren(make("p", "collection-status", text));
  const money = value => Number(value).toLocaleString("tr-TR", {style:"currency", currency:"TRY"});
  const readCart = () => {
    try { const cart = JSON.parse(localStorage.getItem("dkmn_sepet") || "[]"); return Array.isArray(cart) ? cart : []; }
    catch { return []; }
  };
  function addCart(p) {
    const cart = readCart(), found = cart.find(x => String(x.id) === String(p.id));
    if (found && Number(found.quantity) >= Number(p.stock)) return alert("Stok sınırına ulaştınız.");
    if (found) found.quantity = Number(found.quantity) + 1;
    else cart.push({id:p.id,name:p.name,price:Number(p.price),stock:Number(p.stock),quantity:1});
    localStorage.setItem("dkmn_sepet", JSON.stringify(cart));
    const count = cart.reduce((n,x) => n + Number(x.quantity || 0), 0);
    const counter = document.getElementById("count") || document.getElementById("sepet-sayisi");
    if (counter) counter.textContent = count;
    alert("Ürün sepetinize eklendi.");
  }
  function card(p, rank, units) {
    const article = make("article", "collection-card");
    if (p.image_url) {
      const image = make("img", "collection-image");
      image.src = p.image_url; image.alt = p.name || "Ürün"; image.loading = "lazy";
      image.onerror = () => image.replaceWith(make("div","collection-image collection-placeholder","✦"));
      article.append(image);
    } else article.append(make("div","collection-image collection-placeholder","✦"));
    const body = make("div","collection-body");
    body.append(make("div","collection-kicker",units == null ? "YENİ KOLEKSİYON" : "#" + (rank + 1) + " · " + units + " ADET SATILDI"),
      make("h3","",p.name || "Ürün"), make("p","",p.description || "DKMN PRINT özgün tasarımı."),
      make("div","collection-price",money(p.price)));
    const stock = Number(p.stock);
    const stockText = stock <= 0 ? "Stokta yok" : stock === 1 ? "Son 1 adet" : stock <= 3 ? "Son " + stock + " adet" : "Stokta";
    body.append(make("div", "stock-note " + (stock <= 0 ? "empty" : stock <= 3 ? "low" : "available"), stockText));
    const button = make("button","collection-button", Number(p.stock) > 0 ? "Sepete ekle" : "Stokta yok");
    button.disabled = Number(p.stock) <= 0;
    button.addEventListener("click", () => addCart(p));
    const detail=make("a","collection-more","Detay ve kişiselleştir →");
    detail.href="urun-detay.html?id="+encodeURIComponent(p.id);
    body.append(detail,button);
    if(window.dkmnFavorites) body.append(window.dkmnFavorites.button(p.id));
    article.append(body); return article;
  }
  function monthBounds() {
    const parts = new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit"}).formatToParts(new Date());
    const part = type => parts.find(p => p.type === type).value;
    const year=Number(part("year")), month=Number(part("month"));
    const nextYear=month===12?year+1:year, nextMonth=month===12?1:month+1;
    const stamp=(y,m)=>y+"-"+String(m).padStart(2,"0")+"-01T00:00:00+03:00";
    return [stamp(year,month),stamp(nextYear,nextMonth)];
  }
  async function allProducts(type, home) {
    const rows=[];
    for(let start=0;;start+=500) {
      let query=client.from("products").select("id,name,description,price,stock,image_url,created_at,show_on_home").eq("is_active",true);
      if(home) query=query.eq("show_on_home",true);
      if(type==="new") {
        const [startDate,endDate]=monthBounds();
        query=query.gte("created_at",startDate).lt("created_at",endDate).order("created_at",{ascending:false});
      }
      const {data,error}=await query.order("id").range(start,start+499);
      if(error) throw error;
      rows.push(...(data||[]));
      if(!data || data.length<500) return rows;
    }
  }
  async function load() {
    const boxes = [...document.querySelectorAll("[data-collection]")];
    if (!boxes.length) return;
    boxes.forEach(b => status(b,"Ürünler yükleniyor…"));
    let settings = null;
    if (document.body.dataset.collectionHome === "true") {
      const result = await client.from("storefront_settings").select("*").eq("id",1).maybeSingle();
      if (!result.error) settings = result.data;
      if (settings) {
        const sections = [...document.querySelectorAll("[data-section]")];
        sections.forEach(s => {
          const popular = s.dataset.section === "popular";
          s.hidden = !(popular ? settings.show_popular : settings.show_new);
          s.style.order = popular ? settings.popular_position : settings.new_position;
        });
      }
    }
    for (const box of boxes) {
      const type = box.dataset.collection;
      try {
        const products=await allProducts(type,box.dataset.home==="true");
        if (!products.length) {
          status(box, type === "popular" ? "Henüz popüler ürün verisi bulunmuyor." : "Bu ay eklenen ürün bulunmuyor.");
          continue;
        }
        let rows = (products || []).map(p => ({p,units:null}));
        if (type === "popular") {
          const result = await client.rpc("storefront_sales_totals");
          if (result.error) throw result.error;
          const sales = new Map((result.data || []).map(r => [String(r.product_id),Number(r.units)]));
          rows = rows.map(r => ({p:r.p,units:sales.get(String(r.p.id)) || 0}))
            .filter(r => r.units > 0).sort((a,b) => b.units-a.units || String(a.p.name).localeCompare(String(b.p.name),"tr"));
        }
        if (box.dataset.home === "true") rows = rows.slice(0,4);
        if (!rows.length) status(box,type === "popular" ? "Henüz teslim edilmiş satış bulunmuyor." : "Bu ay eklenen ürün bulunmuyor.");
        else box.replaceChildren(...rows.map((r,i) => card(r.p,i,r.units)));
      } catch (error) {
        console.error("Koleksiyon yüklenemedi", error);
        status(box,"Ürünler şu anda yüklenemiyor.");
        const retry = make("button", "collection-button", "Yeniden dene");
        retry.type = "button";
        retry.addEventListener("click", () => load());
        box.append(retry);
      }
    }
  }
  load().catch(error => console.error(error));
})();
