(() => {
const canvas=document.getElementById("view"),ctx=canvas.getContext("2d");
const el=id=>document.getElementById(id);
let mesh=[],rx=-0.35,ry=0.55,zoom=1,center=[0,0,0],scale=1,drag=null;
function setMesh(tris,label){
 if(!tris.length) throw Error("Modelde üçgen bulunamadı.");
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const t of tris) for(const p of t) for(let i=0;i<3;i++){
   lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);
 }
 center=lo.map((v,i)=>(v+hi[i])/2);
 scale=Math.max(...hi.map((v,i)=>v-lo[i]))||1;mesh=tris;
 rx=-0.35;ry=0.55;zoom=1;
 el("info").textContent=label+" · "+tris.length.toLocaleString("tr-TR")+" üçgen · "+hi.map((v,i)=>(v-lo[i]).toFixed(1)).join(" × ")+" model birimi";
 draw();
}
function sample(){
 const tris=[],rings=26,sides=64;
 function point(j,i){const h=j/rings,a=i/sides*Math.PI*2,r=(0.28+0.12*Math.sin(h*Math.PI*1.6)+0.025*Math.cos(12*a+7*h))*(0.72+0.28*h);
 return [r*Math.cos(a),h*0.95,r*Math.sin(a)];}
 for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){
 const a=point(j,i),b=point(j,i+1),c=point(j+1,i),d=point(j+1,i+1);
 tris.push([a,b,c],[b,d,c]);}
 for(let i=0;i<sides;i++)tris.push([[0,0,0],point(0,i+1),point(0,i)]);
 setMesh(tris,"Örnek vazo");
}
function transform(p){
 const x=(p[0]-center[0])/scale,y=(p[1]-center[1])/scale,z=(p[2]-center[2])/scale;
 const a=x*Math.cos(ry)+z*Math.sin(ry),b=-x*Math.sin(ry)+z*Math.cos(ry);
 return [a,y*Math.cos(rx)-b*Math.sin(rx),y*Math.sin(rx)+b*Math.cos(rx)];
}
function draw(){
 const dpr=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h||!ctx)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const factor=Math.min(w,h)*0.72*zoom,hex=el("color").value;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const faces=mesh.map(t=>{
  const p=t.map(transform),u=p[1].map((v,i)=>v-p[0][i]),v=p[2].map((n,i)=>n-p[0][i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const len=Math.hypot(...n)||1,light=0.35+0.65*Math.abs((n[0]*0.25+n[1]*0.65-n[2]*0.7)/len);
  return {p,z:(p[0][2]+p[1][2]+p[2][2])/3,light};
 }).sort((a,b)=>b.z-a.z);
 for(const f of faces){
  ctx.beginPath();f.p.forEach((p,i)=>{const x=w/2+p[0]*factor,y=h/2-p[1]*factor;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
  ctx.closePath();ctx.fillStyle="rgb("+rgb.map(c=>Math.min(255,Math.round(c*f.light))).join(",")+")";ctx.fill();
 }
}
function parseSTL(buf){
 const dv=new DataView(buf),count=buf.byteLength>=84?dv.getUint32(80,true):0,tris=[];
 if(count>0 && 84+count*50===buf.byteLength){
  if(count>120000)throw Error("Model çok ayrıntılı. 120.000 üçgeni aşmayan bir STL seçin.");
  for(let i=0;i<count;i++){let off=84+i*50+12,t=[];for(let j=0;j<3;j++){t.push([0,1,2].map(k=>dv.getFloat32(off+j*12+k*4,true)));}tris.push(t);}
 }else{
  const s=new TextDecoder().decode(buf),re=/vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g;let m,t=[];
  while((m=re.exec(s))){t.push(m.slice(1,4).map(Number));if(t.length===3){tris.push(t);t=[];if(tris.length>120000)throw Error("Model çok ayrıntılı.");}}
 }
 if(!tris.length||tris.some(t=>t.some(p=>p.some(v=>!Number.isFinite(v)))))throw Error("Geçerli bir STL modeli bulunamadı.");
 return tris;
}
let frame=0;function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
canvas.addEventListener("pointerdown",e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener("pointermove",e=>{if(!drag)return;ry+=(e.clientX-drag[0])*0.009;rx+=(e.clientY-drag[1])*0.009;drag=[e.clientX,e.clientY];schedule();});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,()=>{drag=null;});
function magnify(f){zoom=Math.max(0.4,Math.min(3,zoom*f));schedule();}
canvas.addEventListener("wheel",e=>{e.preventDefault();magnify(e.deltaY<0?1.1:1/1.1);},{passive:false});
el("plus").onclick=()=>magnify(1.2);el("minus").onclick=()=>magnify(1/1.2);
el("reset").onclick=()=>{rx=-0.35;ry=0.55;zoom=1;schedule();};
el("color").oninput=schedule;el("sample").onclick=sample;
el("file").onchange=async()=>{const file=el("file").files[0];if(!file)return;try{
 if(file.size>25*1024*1024)throw Error("Dosya 25 MB sınırını aşıyor.");
 setMesh(parseSTL(await file.arrayBuffer()),file.name);
}catch(e){el("info").textContent=e.message||"Model açılamadı.";}};
new ResizeObserver(schedule).observe(canvas);sample();
const modelUrl=new URLSearchParams(location.search).get("model");
if(modelUrl){
 el("info").textContent="Model yükleniyor…";
 (async()=>{
  const url=new URL(modelUrl,location.href);
   if(url.protocol!=="https:"||url.username||url.password)throw Error("HTTPS model bağlantısı gerekli.");
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
   try{
     const response=await fetch(url.href,{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:controller.signal});
     if(!response.ok||!response.body)throw Error("Model indirilemedi.");
     const limit=25*1024*1024;if(Number(response.headers.get("content-length"))>limit)throw Error("Model 25 MB sınırını aşıyor.");
     const reader=response.body.getReader(),chunks=[];let size=0;
     while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error("Model 25 MB sınırını aşıyor.");}chunks.push(value);}
     const data=new Uint8Array(size);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.byteLength;}
     setMesh(parseSTL(data.buffer),"Ürün modeli");
   }finally{clearTimeout(timeout);}
 })().catch(e=>{mesh=[];schedule();el("info").textContent=e.message||"Model görüntülenemedi.";});
}
})();