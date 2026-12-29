(() => {
"use strict";
const by=id=>document.getElementById(id);
const authForm=by("verify-form"),otpForm=by("otp-form"),form=by("service-form"),status=by("service-status");
const client=window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu",{auth:{storageKey:"dkmn-repair-auth",persistSession:false,autoRefreshToken:false,detectSessionInUrl:true}});
let intakeOpen=false;let verified=false, pendingEmail="", lastSent=0, sendingEmail=false; const tracking=by("service-tracking"),receipts=by("service-receipts"); let loadSeq=0;
const say=t=>status.textContent=t;
const busy=(f,b)=>{for(const el of f.querySelectorAll("button"))el.disabled=b;};
const labels={new:"Yeni",review:"İnceleniyor",quoted:"Teklif hazır",confirmed:"Randevu onaylandı",in_service:"Tamirde",completed:"Tamamlandı",cancelled:"İptal"};
const make=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
const fmt=t=>t?String(t).replace("T"," ").slice(0,16):"Belirtilmedi";
const money=x=>Number(x).toLocaleString("tr-TR",{style:"currency",currency:"TRY"});
async function loadReceipts(){ const seq=++loadSeq;if(!verified)return;receipts.replaceChildren(make("p","Talepler yükleniyor…"));try{const {data,error}=await client.from("repair_receipts").select("request_id,created_at,status,preferred_slot,confirmed_slot,quote_price,approved_price,approved_at").order("created_at",{ascending:false}).limit(100);if(error)throw error;if(!verified||seq!==loadSeq)return;receipts.replaceChildren();if(!data.length)receipts.append(make("p","Henüz talebiniz yok."));for(const r of data){const box=make("article");box.className="service-receipt";box.append(make("h3",labels[r.status]||"Talep"),make("p","Talep: "+new Date(r.created_at).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})),make("p","Tercih: "+fmt(r.preferred_slot)),make("p","Onaylı randevu: "+fmt(r.confirmed_slot)));if(r.quote_price!==null){box.append(make("p","Fiyat teklifi: "+money(r.quote_price)));if(r.approved_price!==null)box.append(make("p","Teklif onaylandı."));else if(r.status==="quoted"){const button=make("button","Teklifi onayla · "+money(r.quote_price));button.type="button";button.addEventListener("click",async()=>{if(!window.confirm(money(r.quote_price)+" tutarındaki servis teklifini onaylıyor musunuz? Bu işlem ödeme yapmaz."))return;button.disabled=true;try{const {data,error}=await client.from("repair_receipts").update({approved_price:r.quote_price}).eq("request_id",r.request_id).eq("quote_price",r.quote_price).is("approved_price",null).select("request_id");if(error||data?.length!==1)throw Error("Teklif değişti");await loadReceipts();}catch{button.disabled=false;say("Teklif onaylanamadı veya değişti. Talepleri yenileyin.");}});box.append(button);}}receipts.append(box);}}catch{if(verified&&seq===loadSeq)receipts.replaceChildren(make("p","Talepler yüklenemedi. Yeniden deneyin."));}}
async function loadSlots(){if(!verified)return;const chosen=slot.value;slot.replaceChildren(new Option("Randevu seçilmedi", ""));try{const {data,error}=await client.from("repair_slots").select("slot_at").eq("enabled",true).eq("booked",false).gt("slot_at",today()).order("slot_at").limit(500);if(error)throw error;if(!verified)return;for(const r of data||[])slot.append(new Option(fmt(r.slot_at),r.slot_at));if(chosen&&[...slot.options].some(o=>o.value===chosen))slot.value=chosen;if(!data.length)slot.options[0].textContent="Şu anda açık randevu yok";}catch{slot.options[0].textContent="Saatler yüklenemedi";}}
async function check(){
 try{const {data,error}=await client.rpc("storefront_display_settings");intakeOpen=!error&&data?.repair_intake_enabled===true;}catch{intakeOpen=false;}
 try{const {data,error}=await client.auth.getUser();verified=!error&&!!data.user?.email_confirmed_at&&!data.user?.is_anonymous;}catch{verified=false;}
 authForm.hidden=verified;form.hidden=!verified||!intakeOpen;tracking.hidden=!verified;if(verified){otpForm.hidden=true;say(intakeOpen?"E-posta doğrulandı. Talebinizi oluşturabilirsiniz.":"Yeni teknik servis talepleri kapalı. Mevcut taleplerinizi takip edebilirsiniz.");await Promise.all([loadSlots(),loadReceipts()]);}else{receipts.replaceChildren();if(!intakeOpen)say("Yeni servis talepleri kapalı. Mevcut hesabınızla giriş yapıp takip edebilirsiniz.");}
}
authForm.addEventListener("submit",async e=>{
 e.preventDefault();if(sendingEmail)return;if(Date.now()-lastSent<60000){say("Yeni bağlantı için bir dakika bekleyin.");return;}
 sendingEmail=true;busy(authForm,true);const requestedEmail=authForm.elements.email.value.trim();
 try{const captcha=await window.DKMNCaptcha.options(authForm.querySelector("button[type=submit]"),"repair_email");lastSent=Date.now();const {error}=await client.auth.signInWithOtp({email:requestedEmail,options:{emailRedirectTo:new URL("teknik-servis.html",location.href).href,shouldCreateUser:intakeOpen,...captcha}});if(error)throw error;pendingEmail=requestedEmail;otpForm.hidden=false;say("E-postanızı kontrol edin. Bağlantıya tıklayın veya gönderilen kodu girin.");}
 catch(error){say(error?.message==="CAPTCHA_UNAVAILABLE"?"Bot doğrulaması tamamlanamadı. Yeniden deneyin.":"Doğrulama e-postası gönderilemedi. Daha sonra tekrar deneyin veya iletişim sayfasını kullanın.");}finally{sendingEmail=false;busy(authForm,false);}
});
otpForm.addEventListener("submit",async e=>{
 e.preventDefault();if(!pendingEmail)return;busy(otpForm,true);
 try{const {error}=await client.auth.verifyOtp({email:pendingEmail,token:otpForm.elements.otp.value.trim(),type:"email"});if(error)throw error;otpForm.reset();await check();}catch{say("Kod doğrulanamadı. E-postadaki bağlantıyı kullanmayı deneyin.");}finally{busy(otpForm,false);}
});
function today(){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date()).replace(" ","T");}
const slot=form.elements.preferred_slot;by("service-refresh").addEventListener("click",()=>{loadReceipts();loadSlots();});
form.elements.service_type.addEventListener("change",()=>slot.required=form.elements.service_type.value==="appointment");
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!intakeOpen){say("Yeni servis talepleri kapalı.");return;}if(!verified){say("Önce e-posta doğrulaması yapın.");return;}
 const x=form.elements;
 const phone=x.phone.value.trim();if(phone.replace(/[^0-9]/g,"").length<7||phone.replace(/[^0-9]/g,"").length>15){say("Geçerli bir telefon numarası girin.");return;}
 if(slot.value&&slot.value<=today()){say("Gelecekte bir randevu tarihi seçin.");return;}
 busy(form,true);say("Talep gönderiliyor…");
 try{const {error}=await client.from("repair_requests").insert({customer_name:x.customer_name.value.trim(),phone,device_type:x.device_type.value,device_model:x.device_model.value.trim(),service_type:x.service_type.value,description:x.description.value.trim(),preferred_slot:slot.value||null});if(error)throw error;form.reset();slot.required=false;say("Talebiniz alındı. Randevu henüz kesinleşmedi; talebinizi aşağıdan takip edebilirsiniz.");await Promise.all([loadReceipts(),loadSlots()]);}
 catch(err){say(err?.message==="Daily request limit reached"?"Günlük üç talep sınırına ulaştınız.":err?.message==="Invalid appointment date"?"Önümüzdeki 90 gün içinden bir tarih seçin.":err?.message==="Appointment slot unavailable"?"Bu randevu saati artık müsait değil. Talepleri yenileyin.":"Talep kaydedilemedi. Bilgilerinizi ve doğrulamanızı kontrol edip tekrar deneyin.");}finally{busy(form,false);}
});
by("service-signout").addEventListener("click",async()=>{await client.auth.signOut({scope:"local"});form.reset();authForm.reset();pendingEmail="";verified=false;authForm.hidden=false;form.hidden=true;otpForm.hidden=true;tracking.hidden=true;receipts.replaceChildren();slot.replaceChildren();++loadSeq;say("Doğrulama oturumu kapatıldı.");});
client.auth.onAuthStateChange((event)=>{if(event==="SIGNED_IN"||event==="INITIAL_SESSION")setTimeout(check,0);});
check();
})();