(() => {
  // Tekliflerin ulaşacağı işletme adresini buraya yazın.
  const QUOTE_EMAIL = "";
  const form=document.getElementById("quoteForm");
  const result=document.getElementById("quoteResult");
  const text=document.getElementById("quoteText");
  const status=document.getElementById("quoteStatus");
  const email=document.getElementById("emailQuote");
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const f=form.elements;
    text.value=["DKMN PRINT özel üretim teklif talebi","Proje: "+f.project.value.trim(),
      "Ölçüler: "+f.dimensions.value.trim(),"Malzeme: "+f.material.value,
      "Renk: "+f.color.value.trim(),"Adet: "+f.quantity.value,
      "Açıklama: "+(f.notes.value.trim()||"—")].join("\n");
    result.hidden=false;
    email.hidden=!QUOTE_EMAIL;
    if(QUOTE_EMAIL) email.href="mailto:"+QUOTE_EMAIL+"?subject="+encodeURIComponent("DKMN PRINT teklif talebi")+"&body="+encodeURIComponent(text.value);
    status.textContent=QUOTE_EMAIL?"E-posta taslağını açabilir veya metni kopyalayabilirsin.":"Teklif metnini kopyalayabilirsin.";
  });
  document.getElementById("copyQuote").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(text.value);status.textContent="Teklif metni kopyalandı.";}
    catch{ text.focus();text.select();status.textContent="Metin seçildi. Kopyalamak için Ctrl+C kullanabilirsin."; }
  });
})();
