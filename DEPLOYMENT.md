# DKMN PRINT — Cloudflare Pages

- Connect this GitHub repository in Cloudflare Pages. Select production branch `main`, no framework preset, build command `node scripts/build-pages.mjs`, output directory `dist`.
- Choose a free Pages project name. The actual `.pages.dev` hostname must be confirmed in Cloudflare; it is not reserved by this repository.
- Initial builds intentionally disable indexing. Only after explicit owner approval and confirming the actual production hostname, set `ENABLE_SEARCH_INDEXING=yes` and configure production environment variable `PUBLIC_SITE_URL` to that exact HTTPS origin (no path, e.g. `https://example.pages.dev`). Redeploy. Preview branches stay noindex. The build outputs `robots.txt`, canonical URLs, and a public-pages-only sitemap.
- Add exact production Auth URLs in Supabase (site URL and redirect allowlist for studio.html and teknik-servis.html); keep old links temporarily for migration until verified. Do not put service-role, SMTP or CAPTCHA secrets in this repository. Configure them in provider dashboards only.
- Test login including MFA, customer email validation, unauthorized data access, storage, and checkout with test data. No checkout enablement is included. Before search submission, verify site ownership in Search Console and submit the generated sitemap.
- The output permits only explicitly listed web files and not SQL, documentation, git data, or environment files. Add new static files to the allowlist in the build script as needed.
- HTTP security headers apply on Cloudflare Pages, not on the existing GitHub Pages host. Source HTML always contains noindex, including GitHub Pages. Only explicitly approved production builds remove it from the allowlisted public pages. The Supabase browser SDK is pinned to a specific release; review updates before changing it. Noindex is search visibility control, not authorization.

## Authentication bot protection
- Turnstile integration is staged. In Cloudflare create a Managed widget with the exact production and test hostnames; do not enable pre-clearance. The public site key is a browser value; the secret must never be included in GitHub, build variables, local files or chat.
- Build with `TURNSTILE_SITE_KEY=<public site key>`, upload/deploy, and verify the widget on all Studio login pages, password recovery and technician email verification. A build with no key does not load Turnstile, so existing authentication still works while the provider is unconfigured.
- Only once the real widget loads, enter its secret directly in Supabase Authentication > Attack Protection and enable Cloudflare Turnstile. This is a production authentication change. Confirm the owner can sign in with MFA and password reset, and verify authentication attempts without a valid CAPTCHA are rejected. Revert the CAPTCHA toggle if valid authentication is unavailable. Keep the secret in Supabase only.
- The old GitHub Pages host does not receive the Cloudflare build configuration. Do not enable provider-side CAPTCHA without making the old authentication URLs use the approved public key or retiring those routes after verification.
- Quote attachment checks are browser-side checks for files selected locally (model max 25 MB, images max 5 MB; JPG/PNG/WebP signature checks). They are not a malware scanner. No quote files are uploaded by this page. Any future server upload needs independent server-side validation and private storage.

## Search Console ownership
- The Google-issued public HTML ownership meta tag is included only in production builds. Cloudflare redirected the HTML verification file to an extensionless path, and Google rejected file verification, so the build uses the alternate HTML tag method. Keep the tag unchanged; ownership verification is separate from permission to index.
- Do not submit a sitemap, request indexing, or enable `ENABLE_SEARCH_INDEXING` without the owner's explicit final approval.

## 28 December 2026 production deployment
- Primary hostname: `https://dkmnprint.pages.dev`. The Pages project currently uses direct uploads, not automatic Git builds.
- A managed Turnstile widget was created for `dkmnprint.pages.dev` only, with pre-clearance disabled. The public site key is `0x4AAAAAAHF5HVqXrhIFYcGu`. This key is not a secret.
- To reproduce the live noindex build: `TURNSTILE_SITE_KEY=0x4AAAAAAHF5HVqXrhIFYcGu node scripts/build-pages.mjs`. Run `node --test tests/*.test.mjs` before building or uploading. Upload only the `dist` contents. Do not publish a keyless production build after server-side CAPTCHA is activated.
- The production upload succeeded. Server-side enforcement is a separate operation and must not be considered enabled until Supabase Attack Protection and the end-to-end owner login are verified. Keep the old GitHub Pages authentication routes retired or migrate their visitors to the approved primary host before enforcement. No secret was added to the repository.

## Mağaza yayın kontrolü
- Studio → Mağazayı aç / kapat menüsü `studio-yayin.html` sayfasını açar. Yönetici MFA (aal2) ve sunucu RLS yetkisi gereklidir.
- `database/storefront_publication_controls.sql` dört ilave alanı varsayılan güvenli durumda oluşturur. Satış, yeni servis ve özel teklif formları kapalı başlar. Kullanıcı kayıtları ve ürünler silinmez. Vitrin/menü görünürlük ayarları erişim yetkisi değildir.
- Satın alma yalnız hazır kilidi açılıp ayrı satın alma anahtarı kaydedildikten ve geçerli banka/kargo bilgileri tanımlandıktan sonra çalışır. Sipariş RPC'si anonim çağrıları reddeder; doğrulanmış e-posta şartı, günlük sınır ve sunucu fiyat/stok kontrolü uygular. Eski sipariş RPC'si yetkisiz kalır.
- Checkout OTP doğrulama bağlantısı için Supabase Auth izin listesinde `https://dkmnprint.pages.dev/siparis.html` olmalıdır. Gerçek bir sipariş veya ödeme açmadan önce izole uçtan uca müşteri testi, MFA, gerçek yedekten geri yükleme, resmi işletme ve gerekli belgeleri tamamla. Şimdi bunları hazır sayma.
- Varsayılan Google tanıtım kapsamı yalnız ana sayfa, hakkında ve iletişimdir; `SEARCH_SCOPE=full` yalnızca açıkça onaylanmış tam mağaza yayınında kullanılır. Site görünürlük/işlem anahtarları Google indeksleme ayarından bağımsızdır.

### Yayın ayarları çakışma koruması
- `database/storefront_publication_revision.sql` dosyasını ilk yayın kontrolü göçünden sonra uygula. Yeni panel yalnız açıkça değiştirilen alanları ve okuduğu sürüm numarasını sunucuya gönderir. Eski sekmeler ve diğer ayar sayfaları tarafından değiştirilen kayıtlar yeniden yüklenmeden kaydedilemez. Satış/servis/teklif anahtarlarının doğrudan yazma izni kaldırıldı; yalnız MFA ve yönetici kontrolü yapan sürüm kontrollü RPC değiştirir.
- İki sekme ve izole PostgreSQL testleri tamamlandıktan sonra yeni paneli dağıt. Canlı satış, servis, teklif ve indeksleme anahtarlarını değiştirme. Bir geri dönüş gerekirse eski doğrudan yazma izinlerini tekrar açma; paneli kapalı tutup güvenli sürümü düzelt.
- Eski şifreli arşivden izole geri yüklemede sırasıyla ilk yayın kontrolü ve bu sürüm koruması göçlerini uygula; gerçek yedek geri yükleme testi hâlâ gereklidir.

### Yedek geri yükleme provası ve dizinler
- CI, tamamen sentetik uygulama alt şemasını salt okunur yedek rolüyle dışa aktarır, şifreler, geri yükler ve iki yayın kontrolü göçünü gerçek PostgreSQL 17 sunucusunda uygular. Müşteri verileri, gerçek Auth hesabı ve depolama dosyaları kullanılmaz. Gerçek arşivin sahibinin bilgisayarındaki geri yükleme testi ayrıca gereklidir.
- `database/storefront_fk_indexes.sql` ürün/kategori ve sipariş kalemi/ürün ilişkilerinin dizinlerini ekler; mevcut dizinler korunur.
