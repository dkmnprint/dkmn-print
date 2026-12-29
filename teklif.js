(() => {
  let QUOTE_EMAIL = "";
  const emailReady=window.DKMNBrand.read().then(x=>{const address=String(x.brand?.email||"").trim();QUOTE_EMAIL=window.DKMNQuoteFiles.emailOk(address)?address:"";}).catch(()=>{});
  const form=document.getElementById("quoteForm");
  const result=document.getElementById("quoteResult");
  const text=document.getElementById("quoteText");
  const status=document.getElementById("quoteStatus");
  const email=document.getElementById("emailQuote");
  async function allowed(){try{const c=await window.DKMNBrand.client();const {data,error}=await c.rpc("storefront_display_settings");return !error&&data?.quote_enabled===true;}catch{return false;}}
  allowed().then(open=>{form.hidden=!open;if(!open)status.textContent="Yeni özel üretim teklifleri şu anda kapalı."});
  const estimate=new URLSearchParams(location.search);
  const quantity=Number(estimate.get("qty")),grams=Number(estimate.get("grams")),hours=Number(estimate.get("hours"));
  if(Number.isInteger(quantity)&&quantity>=1&&quantity<=10000&&Number.isFinite(grams)&&grams>0&&Number.isFinite(hours)&&hours>0){
    form.elements.quantity.value=String(quantity);
    form.elements.notes.value="Tahmin için parça başına malzeme: "+grams+" g, baskı süresi: "+hours+" saat.";
  }
  form.addEventListener("input",()=>{result.hidden=true;});
  form.addEventListener("change",()=>{result.hidden=true;});
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!await allowed()){form.hidden=true;result.hidden=true;status.textContent="Yeni özel üretim teklifleri şu anda kapalı.";return;}
    const f=form.elements, model=f.model.files[0], reference=f.referenceImage.files[0];
    const validation=window.DKMNQuoteFiles.modelError(model)||await window.DKMNQuoteFiles.imageError(reference);
    if(validation){result.hidden=true;status.textContent=validation;return;}
    if(model!==f.model.files[0]||reference!==f.referenceImage.files[0])return;
    const val=name=>f[name].value.trim()||"—";
    text.value=["DKMN PRINT özel üretim teklif talebi",
      "Proje: "+val("project"),"Çizim programı: "+val("designApp"),"Kullanım amacı: "+val("purpose"),
      "Ölçüler (mm): "+val("dimensions"),"Adet: "+val("quantity"),
      "Malzeme: "+val("material"),"Renk: "+val("color"),"Yüzey: "+val("finish"),
      "Tolerans: "+val("tolerance"),"İstenen teslim tarihi: "+val("deadline"),
      "Model dosyası: "+(model?window.DKMNQuoteFiles.safeName(model):"Yok"),"Referans resmi: "+(reference?window.DKMNQuoteFiles.safeName(reference):"Yok"),"İletişim: "+val("contact"),
      "Açıklama: "+val("notes")].join("\n");
    result.hidden=false;await emailReady;email.hidden=!QUOTE_EMAIL;
    if(QUOTE_EMAIL) email.href="mailto:"+QUOTE_EMAIL+"?subject="+encodeURIComponent("DKMN PRINT teklif talebi")+"&body="+encodeURIComponent(text.value);
    status.textContent="Özeti kopyalayabilir veya indirebilirsin. E-posta seçeneğinde dosyaları ayrıca ekle.";
  });
  document.getElementById("copyQuote").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(text.value);status.textContent="Teklif metni kopyalandı.";}
    catch{text.focus();text.select();status.textContent="Metin seçildi. Ctrl+C ile kopyalayabilirsin.";}
  });
  document.getElementById("exportQuote").addEventListener("click",()=>{
    const f=form.elements,model=f.model.files[0],fields={};
    for(const key of ["project","purpose","dimensions","quantity","material","color","finish","tolerance","deadline","contact","notes","designApp"]) fields[key]=f[key].value.trim();
    fields.modelName=model?window.DKMNQuoteFiles.safeName(model):"";
    fields.referenceImageName=window.DKMNQuoteFiles.safeName(f.referenceImage.files[0]);
    const data={format:"dkmn-quote-v1",createdAt:new Date().toISOString(),fields};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="DKMN-teklif.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent="Studio dosyası indirildi. 3D model dosyasını ayrıca paylaşın.";
  });
  let previewUrl="";
  form.elements.model.addEventListener("change",()=>{const error=window.DKMNQuoteFiles.modelError(form.elements.model.files[0]);if(error){form.elements.model.value="";status.textContent=error;}});
  form.elements.referenceImage.addEventListener("change",async()=>{
    if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl="";
    const image=form.elements.referenceImage.files[0],preview=document.getElementById("referencePreview");
    preview.hidden=true;preview.removeAttribute("src");if(!image)return;
    const error=await window.DKMNQuoteFiles.imageError(image);if(image!==form.elements.referenceImage.files[0])return;
    if(error){form.elements.referenceImage.value="";status.textContent=error;return;}
    previewUrl=URL.createObjectURL(image);preview.src=previewUrl;preview.hidden=false;
  });
  window.addEventListener("pagehide",()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);});
  const share=document.getElementById("shareQuote");
  share.addEventListener("click",async()=>{
    const files=[form.elements.model.files[0],form.elements.referenceImage.files[0]].filter(Boolean);
    if(!files.length){status.textContent="Önce bir model veya resim seçin.";return;}
    if(!navigator.share || !navigator.canShare || !navigator.canShare({files})){
      status.textContent="Bu tarayıcı dosya paylaşımını desteklemiyor. Metni indirin ve model dosyasını kullandığınız uygulamaya ayrıca ekleyin.";return;
    }
    try{await navigator.share({title:"DKMN PRINT özel üretim teklifi",text:text.value,files});status.textContent="Paylaşım penceresi kapandı.";}
    catch{status.textContent="Paylaşım tamamlanmadı.";}
  });
  document.getElementById("downloadQuote").addEventListener("click",()=>{
    const url=URL.createObjectURL(new Blob([text.value],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="DKMN-PRINT-teklif.txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
})();