(() => {
"use strict";
const pages={"studio-overview":"studio.html","studio-launch":"studio-acilis.html","salesAnalytics":"studio-satis.html","studio-categories":"studio-kategoriler.html","studio-orders":"studio-siparisler.html","studio-products":"studio-urunler.html","production-calendar":"studio-uretim.html","product-tools":"studio-3d.html","estimate-tools":"studio-fiyat.html","checkout-tools":"studio-odeme.html","studio-repair":"studio-servis.html","studio-activity":"studio-gecmis.html","studio-security":"studio-guvenlik.html"};
const target=pages[location.hash.slice(1)];
if(Object.hasOwn(pages,location.hash.slice(1))&&target&&target!=="studio.html")location.replace(target);
})();
