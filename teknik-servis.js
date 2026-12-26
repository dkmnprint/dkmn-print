(() => {
"use strict";
const by=id=>document.getElementById(id);
const authForm=by("verify-form"),otpForm=by("otp-form"),form=by("service-form"),status=by("service-status");
const client=window.supabase.createClient("https://gxdrgcsldneiazqknhgk.supabase.co","sb_publishable_WCVwBZ-eCMfl83YGA39dvw_Gsg3xNAu",{auth:{storageKey:"dkmn-repair-auth",persistSession:false,autoRefreshToken:false,detectSessionInUrl:true}});
let verified=false, pendingEmail="", lastSent=0;
const say=t=>status.textContent=t;
const busy=(f,b)=>{for(const el of f.querySelectorAll("button"))el.disabled=b;};
async function check(){
 try{const {data,error}=await client.auth.getUser();verified=!error&&!!data.user?.email_confirmed_at&&!data.user?.is_anonymous;}catch{verified=false;}
 authForm.hidden=verified;form.hidden=!verified;if(verified){otpForm.hidden=true;say("E-posta doğrulandı. Talebinizi oluşturabilirsiniz.");}
}
authForm.addEventListener("submit",async e=>{
 e.preventDefault();if(Date.now()-lastSent<60000){say("Yeni bağlantı için bir dakika bekleyin.");return;}
 busy(authForm,true);pendingEmail=authForm.elements.email.value.trim();lastSent=Date.now();
 try{const {error}=await client.auth.signInWithOtp({email:pendingEmail,options:{emailRedirectTo:new URL("teknik-servis.html",location.href).href,shouldCreateUser:true}});if(error)throw error;otpForm.hidden=false;say("E-postanızı kontrol edin. Bağlantıya tıklayın veya gönderilen kodu girin.");}
 catch{say("Doğrulama e-postası gönderilemedi. Daha sonra tekrar deneyin veya iletişim sayfasını kullanın.");}finally{busy(authForm,false);}
});
otpForm.addEventListener("submit",async e=>{
 e.preventDefault();if(!pendingEmail)return;busy(otpForm,true);
 try{const {error}=await client.auth.verifyOtp({email:pendingEmail,token:otpForm.elements.otp.value.trim(),type:"email"});if(error)throw error;otpForm.reset();await check();}catch{say("Kod doğrulanamadı. E-postadaki bağlantıyı kullanmayı deneyin.");}finally{busy(otpForm,false);}
});
function today(){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date()).replace(" ","T");}
const slot=form.elements.preferred_slot;slot.min=today();
form.elements.service_type.addEventListener("change",()=>slot.required=form.elements.service_type.value==="appointment");
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!verified){say("Önce e-posta doğrulaması yapın.");return;}
 const x=form.elements;
 const phone=x.phone.value.trim();if(phone.replace(/[^0-9]/g,"").length<7||phone.replace(/[^0-9]/g,"").length>15){say("Geçerli bir telefon numarası girin.");return;}
 if(slot.value&&slot.value<=today()){say("Gelecekte bir randevu tarihi seçin.");return;}
 busy(form,true);say("Talep gönderiliyor…");
 try{const {error}=await client.from("repair_requests").insert({customer_name:x.customer_name.value.trim(),phone,device_type:x.device_type.value,device_model:x.device_model.value.trim(),service_type:x.service_type.value,description:x.description.value.trim(),preferred_slot:slot.value||null});if(error)throw error;form.reset();slot.required=false;say("Talebiniz alındı. Servis ekibi telefonla iletişim kuracak; randevu henüz kesinleşmedi.");}
 catch(err){say(err?.message==="Daily request limit reached"?"Günlük üç talep sınırına ulaştınız.":err?.message==="Invalid appointment date"?"Önümüzdeki 90 gün içinden bir tarih seçin.":"Talep kaydedilemedi. Bilgilerinizi ve doğrulamanızı kontrol edip tekrar deneyin.");}finally{busy(form,false);}
});
by("service-signout").addEventListener("click",async()=>{await client.auth.signOut({scope:"local"});form.reset();authForm.reset();pendingEmail="";verified=false;authForm.hidden=false;form.hidden=true;otpForm.hidden=true;say("Doğrulama oturumu kapatıldı.");});
client.auth.onAuthStateChange((event)=>{if(event==="SIGNED_IN"||event==="INITIAL_SESSION")setTimeout(check,0);});
check();
})();