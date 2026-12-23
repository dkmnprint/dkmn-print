(() => {
const form=document.getElementById("calc"),result=document.getElementById("result");
const ids=["grams","hours","qty","waste","material","machine","labor","other"];
const money=n=>n.toLocaleString("tr-TR",{style:"currency",currency:"TRY"});
function row(label,value,cls=""){const r=document.createElement("div");r.className="line "+cls;const a=document.createElement("span"),b=document.createElement("strong");a.textContent=label;b.textContent=value;r.append(a,b);return r;}
function calculate(){
 if(!form.checkValidity()){result.textContent="Birim maliyetleri ve baskı bilgilerini tamamlayın.";return;}
 const [g,h,q,w,m,k,l,o]=ids.map(id=>Number(document.getElementById(id).value));
 const grams=g*q*(1+w/100),hours=h*q,material=grams/1000*m,machine=hours*k,total=material+machine+l+o;
 if(!Number.isFinite(total)){result.textContent="Değerleri kontrol edin.";return;}
 result.replaceChildren(row("Toplam malzeme",grams.toLocaleString("tr-TR")+" g"),row("Toplam süre",hours.toLocaleString("tr-TR")+" saat"),row("Malzeme",money(material)),row("Makine",money(machine)),row("İşçilik ve diğer",money(l+o)),row("Toplam",money(total),"total"),row("Adet başına",money(total/q)));
}
form.addEventListener("input",calculate);form.addEventListener("reset",()=>setTimeout(calculate,0));form.addEventListener("submit",e=>e.preventDefault());calculate();
})();