(() => {
  "use strict";
  const allowedModel = /\.(stl|obj|step|stp|3mf)$/i;
  const safeName = file => String(file?.name || "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0,180);
  function modelError(file) {
    if (!file) return "";
    if (!allowedModel.test(file.name) || file.size <= 0 || file.size > 25*1024*1024) return "Model dosyası STL, OBJ, STEP veya 3MF ve en fazla 25 MB olmalı.";
    return "";
  }
  async function imageError(file) {
    if (!file) return "";
    if (file.size <= 0 || file.size > 5*1024*1024) return "Referans resmi en fazla 5 MB olmalı.";
    const types = {jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png", webp:"image/webp"};
    const ext=String(file.name).split(".").pop().toLowerCase(), mime=types[ext];
    if(!mime || (file.type && file.type!==mime))return "Sadece JPG, PNG veya WebP kabul edilir.";
    try {
      const b=new Uint8Array(await file.slice(0,12).arrayBuffer());
      const png=[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v);
      const jpg=b[0]===255&&b[1]===216&&b[2]===255;
      const webp=String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP";
      if((mime==="image/png"&&png)||(mime==="image/jpeg"&&jpg)||(mime==="image/webp"&&webp))return "";
    }catch{}
    return "Resmin biçimi doğrulanamadı.";
  }
  const emailOk = value => /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value) && !/[?&%#]/.test(value) && value.length<=254;
  window.DKMNQuoteFiles=Object.freeze({safeName,modelError,imageError,emailOk});
})();
