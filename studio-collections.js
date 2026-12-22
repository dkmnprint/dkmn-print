(() => {
  const client = supabaseClient;
  const root = document.getElementById("salesAnalytics");
  const output = document.getElementById("salesResults");
  const settingsForm = document.getElementById("collectionSettings");
  const controls = document.getElementById("productHomeControls");
  const notice = document.getElementById("salesNotice");
  const el = (tag,text) => { const x=document.createElement(tag); if(text!=null)x.textContent=text; return x; };
  const showError = e => { notice.textContent = "Veriler yüklenemedi: " + (e.message || String(e)); };
  async function all(makeQuery) {
    const rows = [];
    for (let start=0;;start+=500) {
      const {data,error} = await makeQuery().range(start,start+499);
      if(error) throw error;
      rows.push(...(data || []));
      if(!data || data.length<500) return rows;
    }
  }
  function period(date) {
    const parts = new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit"}).formatToParts(date);
    return ["year","month"].map(t=>parts.find(p=>p.type===t).value).join("-");
  }
  function ranking(title, map, names) {
    const section=el("section"), heading=el("h3",title), list=el("ol");
    section.append(heading);
    const entries=[...map].sort((a,b)=>b[1]-a[1] || String(a[0]).localeCompare(String(b[0])));
    if(!entries.length) section.append(el("p","Bu dönem teslim edilmiş satış bulunmuyor."));
    else {
      entries.forEach(([id,n])=>list.append(el("li",(names.get(id)||"Ürün #"+id)+" — "+n+" adet")));
      section.append(list);
    }
    return section;
  }
  async function load() {
    notice.textContent="Yükleniyor…";
    try {
      const [products,orders,settings] = await Promise.all([
        all(()=>client.from("products").select("id,name,show_on_home").order("id")),
        all(()=>client.from("orders").select("id,status,created_at").eq("status","delivered").order("id")),
        client.from("storefront_settings").select("*").eq("id",1).single()
      ]);
      if(settings.error) throw settings.error;
      const orderDates=new Map(orders.map(o=>[String(o.id),period(new Date(o.created_at))]));
      const month=period(new Date()), year=month.slice(0,4), monthly=new Map(), yearly=new Map();
      const ids=orders.map(o=>o.id);
      for(let i=0;i<ids.length;i+=100) {
        const items=await all(()=>client.from("order_items").select("order_id,product_id,quantity")
          .in("order_id",ids.slice(i,i+100)).order("order_id").order("product_id"));
        items.forEach(item=>{
          const date=orderDates.get(String(item.order_id)), id=String(item.product_id), n=Number(item.quantity);
          if(!Number.isFinite(n)||n<=0||!date) return;
          if(date===month) monthly.set(id,(monthly.get(id)||0)+n);
          if(date.slice(0,4)===year) yearly.set(id,(yearly.get(id)||0)+n);
        });
      }
      const names=new Map(products.map(p=>[String(p.id),p.name]));
      const sum=m=>[...m.values()].reduce((a,b)=>a+b,0);
      output.replaceChildren(el("p","Bu ay satılan: "+sum(monthly)+" adet"),
        el("p","Bu yıl satılan: "+sum(yearly)+" adet"),
        ranking("Aylık sıralama",monthly,names),ranking("Yıllık sıralama",yearly,names));
      const s=settings.data;
      settingsForm.elements.show_popular.checked=s.show_popular;
      settingsForm.elements.show_new.checked=s.show_new;
      settingsForm.elements.first.value=s.popular_position < s.new_position ? "popular" : "new";
      settingsForm.hidden=false;
      controls.replaceChildren(el("h3","Ana sayfada gösterilecek ürünler"));
      products.forEach(p=>{
        const label=el("label"), check=el("input"); check.type="checkbox"; check.checked=!!p.show_on_home;
        label.append(check,document.createTextNode(" "+p.name)); controls.append(label);
        check.addEventListener("change",async()=>{
          check.disabled=true;
          const {error}=await client.from("products").update({show_on_home:check.checked}).eq("id",p.id);
          if(error){check.checked=!check.checked;showError(error);} else notice.textContent="Ürün görünürlüğü kaydedildi.";
          check.disabled=false;
        });
      });
      notice.textContent="Analiz güncellendi.";
    } catch(e){showError(e);}
  }
  document.getElementById("loadSales").addEventListener("click",load);
  settingsForm.addEventListener("submit",async event=>{
    event.preventDefault();
    const f=settingsForm.elements, first=f.first.value==="popular";
    const {error}=await client.from("storefront_settings").update({
      show_popular:f.show_popular.checked,show_new:f.show_new.checked,
      popular_position:first?1:2,new_position:first?2:1
    }).eq("id",1);
    if(error) showError(error); else notice.textContent="Bölüm ayarları kaydedildi.";
  });
})();
