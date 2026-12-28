# DKMN PRINT — güvenli yedekleme ve geri yükleme

## Mevcut durum
- Sitenin kaynak kodu GitHub commit geçmişinde; Cloudflare Pages dağıtım paketleri yalnız izin verilen web dosyalarını içerir.
- Supabase Free günlük otomatik veritabanı yedeği sunmaz. Resmî kılavuz: https://supabase.com/docs/guides/platform/backups
- Bu depoda müşteri, adres, servis talebi, sipariş, parola veya SMTP/CAPTCHA anahtarı bulunmamalıdır. **Veritabanının gerçek veri yedeği henüz oluşturulmamıştır.**
- SQL dosyaları yalnızca şema/migration kodu içindir; gerçek kayıt içeren SQL export dosyaları depoya eklenmez.

## Üretime geçmeden önce
1. İşletme sahibi, erişimi sınırlı bağımsız bir bulut depolama hedefi seçer. GitHub'ın herkese açık deposu, web dağıtımı veya müşteri cihazları hedef değildir.
2. Yedekleme için ayrılmış güvenli bir çalışma ortamı ve sahibi tarafından yönetilen şifreleme anahtarı hazırlanır. Özel şifre çözme anahtarı yalnızca işletme sahibinde kalır. Veritabanı bağlantı parolası veya erişim anahtarları sohbet, GitHub kodu, komut çıktısı ve günlüklerde paylaşılmaz.
3. Resmî Supabase CLI sürümü ve `supabase db dump --help` ile desteklenen seçenekler doğrulanır. Şema, tablo verileri, gerekli rol/yetki bilgileri ve Auth/Storage kapsamı ayrı ayrı belirlenir. CLI varsayılanları tüm yönetilen şemaları ve Storage nesnelerinin içeriğini kapsamayabilir.
4. Taşınmadan önce yedek uçtan uca şifrelenir. Bulut hedefine yalnız şifreli dosya aktarılır. Düz metin arşiv veya herkese açık paylaşım bağlantısı oluşturulmaz. Saklama süresi ve silme takvimi KVKK gereksinimleriyle birlikte belirlenir.
5. Geri yükleme tatbikatı ayrı bir test veritabanında yapılır. Veritabanı RLS, yönetici MFA, Storage ve normal kullanıcı erişimi doğrulanmadan gerçek ortam geri yüklenmez.

## Arıza halinde
- Web kodu: GitHub'da önceki doğrulanmış commit ve Cloudflare dağıtımına geri dönülebilir.
- Canlı veritabanına geri yükleme yalnızca sahibi tarafından onaylanan doğrulanmış şifreli yedekten ve kontrollü test sonrası yapılır. Şema geçmişi tek başına kayıp müşteri kayıtlarını kurtarmaz.
- Geri yükleme sonrasında önce satış kapalı tutulur; yönetici MFA ve RLS yetki testleri tekrarlanır. Canlı müşteriye erişim ancak sahibi onayıyla açılır.

Not: Ücretsiz bağımsız hedef ve yedekleme kimlik bilgileri yetkilendirilmeden otomatik yedekleme etkinleştirilmemiştir.
