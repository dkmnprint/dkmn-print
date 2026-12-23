(() => {
  const QUOTE_EMAIL = "";
  const form=document.getElementById("quoteForm");
  const result=document.getElementById("quoteResult");
  const text=document.getElementById("quoteText");
  const status=document.getElementById("quoteStatus");
  const email=document.getElementById("emailQuote");
  form.addEventListener("input",()=>{result.hidden=true;});
  form.addEventListener("change",()=>{result.hidden=true;});
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const f=form.elements, model=f.model.files[0];
    const val=name=>f[name].value.trim()||"—";
    text.value=["DKMN PRINT özel üretim teklif talebi",
      "Proje: "+val("project"),"Kullanım amacı: "+val("purpose"),
      "Ölçüler (mm): "+val("dimensions"),"Adet: "+val("quantity"),
      "Malzeme: "+val("material"),"Renk: "+val("color"),"Yüzey: "+val("finish"),
      "Tolerans: "+val("tolerance"),"İstenen teslim tarihi: "+val("deadline"),
      "Model dosyası: "+(model?model.name:"Yok"),"İletişim: "+val("contact"),
      "Açıklama: "+val("notes")].join("\n");
    result.hidden=false;email.hidden=!QUOTE_EMAIL;
    if(QUOTE_EMAIL) email.href="mailto:"+QUOTE_EMAIL+"?subject="+encodeURIComponent("DKMN PRINT teklif talebi")+"&body="+encodeURIComponent(text.value);
    status.textContent="Özeti kopyalayabilir veya indirebilirsin. Model dosyasını paylaşırken ayrıca ekle.";
  });
  document.getElementById("copyQuote").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(text.value);status.textContent="Teklif metni kopyalandı.";}
    catch{text.focus();text.select();status.textContent="Metin seçildi. Ctrl+C ile kopyalayabilirsin.";}
  });
  document.getElementById("exportQuote").addEventListener("click",()=>{
    const f=form.elements,model=f.model.files[0],fields={};
    for(const key of ["project","purpose","dimensions","quantity","material","color","finish","tolerance","deadline","contact","notes"]) fields[key]=f[key].value.trim();
    fields.modelName=model?model.name:"";
    const data={format:"dkmn-quote-v1",createdAt:new Date().toISOString(),fields};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="DKMN-teklif.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent="Studio dosyası indirildi. 3D model dosyasını ayrıca paylaşın.";
  });
  const share=document.getElementById("shareQuote");
  share.addEventListener("click",async()=>{
    const model=form.elements.model.files[0];
    if(!model){status.textContent="Önce bir model dosyası seçin.";return;}
    if(!navigator.share || !navigator.canShare || !navigator.canShare({files:[model]})){
      status.textContent="Bu tarayıcı dosya paylaşımını desteklemiyor. Metni indirin ve model dosyasını kullandığınız uygulamaya ayrıca ekleyin.";return;
    }
    try{await navigator.share({title:"DKMN PRINT özel üretim teklifi",text:text.value,files:[model]});status.textContent="Paylaşım penceresi kapandı.";}
    catch{status.textContent="Paylaşım tamamlanmadı.";}
  });
  document.getElementById("downloadQuote").addEventListener("click",()=>{
    const url=URL.createObjectURL(new Blob([text.value],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="DKMN-PRINT-teklif.txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
})();