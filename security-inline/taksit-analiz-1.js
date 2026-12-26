const form=document.getElementById("feeForm"),result=document.getElementById("result");
const money=n=>n.toLocaleString("tr-TR",{style:"currency",currency:"TRY"});
function row(label,value){const r=document.createElement("div");r.className="line";const a=document.createElement("span"),b=document.createElement("strong");a.textContent=label;b.textContent=value;r.append(a,b);return r;}
function update(){
 if(!form.checkValidity()){result.textContent="Oranları ve maliyetleri girin.";return;}
 const [sale,cost,single,install,fixed,margin]=["sale","cost","single","install","fixed","margin"].map(id=>Number(document.getElementById(id).value));
 const one=sale*single/100+fixed,multi=sale*install/100+fixed,contribution=sale-cost-multi,denom=1-(install+margin)/100;
 const title=document.createElement("p");title.className="result";title.textContent="Taksitli katkı "+money(contribution);
 result.replaceChildren(title,row("Tek çekim kesintisi",money(one)),row("Taksitli kesinti",money(multi)),row("Ek kesinti",money(multi-one)),row("Tek çekim katkısı",money(sale-cost-one)),row("Hedef marj için satış tutarı",denom>0?money((cost+fixed)/denom):"Bu oranlarla hesaplanamaz"));
}
form.addEventListener("input",update);form.addEventListener("submit",e=>e.preventDefault());update();
