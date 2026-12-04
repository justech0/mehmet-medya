# Mimari ve Teknik Kararlar (DECISIONS)

Bu belge Mehmet Medya sitesinde alınan temel teknik kararları, tarihlerini ve gerekçelerini kaydeder.

## 2026-10-23 — Uygulama Mimarisi: Astro SSR + MySQL (Hostinger Node.js)

- **Karar:** Site, Hostinger Business Node.js web uygulaması üzerinde `@astrojs/node` (`standalone`) adaptörüyle **Astro sunucu modunda (SSR)** + **Hostinger MySQL** ile çalışır. Statik kalabilen sayfalar (`index`, `404` vb.) prerender edilir; 3D sahne React kullanmadan saf Three.js ile tek canvas üzerinde çalışır.
- **Neden:** Mehmet yeni işleri kod bilmeden `/admin` panelinden ekleyebilmeli, iletişim formu kayıtları veritabanına yazılıp SMTP ile bildirilmeli ve tüm sistem tek TypeScript/Astro kod tabanında, düşük JS bütçesiyle (3D hariç ilk yükleme ≤ 100 KB gzip) çalışmalıdır.
- **Reddedilen seçenekler:**
  - **Astro statik + ayrı PHP admin:** İki ayrı dil ve çalışma zamanı yaratır; yeni eklenen işler statik sayfalara sonradan istemci tarafında yüklenmek veya yeniden derlenmek zorunda kalır.
  - **Next.js:** Bu ölçekteki vitrin + hafif yönetim paneli için gereksiz ağırdır; React çalışma zamanı yükü istemiyoruz.

## 2026-12-04 — Node.js Sürüm Sınırı: `>=22.23.4 <25` (`.nvmrc = 22`)

- **Karar:** `package.json` içinde `engines.node` alanı `">=22.23.4 <25"` olarak sabitlendi, `.nvmrc` dosyasına `22` yazıldı.
- **Neden:** Projede kullanılan Astro 7.4 tabanı minimum **Node 22.23.4** gerektirir. Hedef yayın ortamı olan Hostinger Business Node.js ise **Node 18, 20, 22 ve 24** sürümlerini destekler (yerel geliştirme ortamındaki Node 26 gibi ≥25 sürümler Hostinger'da yoktur). İki kısıtın güvenli kesişimi Node 22 LTS / 24 bandıdır (`>=22.23.4 <25`).

## 2026-12-04 (Spec Kuralı: 2026-10-23) — Logo SVG Üretimi: `potrace` ile Düz Kenar İzleme + `IoU >= 0.99` Ölçümü

- **Karar:** Logo SVG seti (`logo-symbol.svg`, `logo-wordmark.svg`, `logo-full.svg`, `favicon.svg`) elle çizilmez ve AI ile üretilmez. 3000×3000 px şeffaf PNG kaynaklar `sharp` ile renk sınıflarına (`#0B38A9` mavi, `#FCF9F2` krem; `alpha >= 128` dolu eşiği) ayrılır ve `potrace` (`alphaMax: 0, turdSize: 2, optCurve: false`) ile düz kenarlı çokgenlere izlenir. Sembol SVG'si F2'deki 3D kilitlenme animasyonu için 4 çeyrek parça (`m-top-left`, `m-top-right`, `m-bottom-left`, `m-bottom-right`) ve `frame-line` olarak ayrı `<g id>` gruplarına bölünür. Üretilen her SVG `@resvg/resvg-js` ile 3000 px'te rasterize edilip orijinal PNG ile karşılaştırılır; kabul eşiği **renk sınıfı bazında IoU ≥ 0.99**'dur.
- **Neden:** Markanın vektör kaynak dosyası yoktur. Elle yeniden çizim veya üretken AI kullanımı orijinal keskin geometriyi bozar; düz kenarlı otomatik izleme + piksel bazlı IoU doğrulaması hem %99+ sadakati garanti eder hem de Three.js `SVGLoader` → `ExtrudeGeometry` hattına temiz geometri verir.

## 2026-12-04 — AI Orkestrasyonu: Claude Orkestratör Modeli

- **Karar:** Çok modelli iş bölümünde **Claude** ana orkestratör, mimar ve birincil kodcu olarak konumlandırıldı; **Codex (`codex exec`)** bağımsız kod/diff incelemesi ile Faz F4 (DB, admin panel, form, e-posta) geliştirmesini, **Antigravity (`agy -p`)** ise QA, tarayıcı/mobil doğrulama, yayın ve ufak görevleri üstlenir.
- **Neden:** Tek bir mimari vizyonu ve tasarım kalitesini korurken hesap kotalarını dengeli kullanmak, F4 arka uç işini paralel branch'te ilerletmek ve `main`'e birleştirme öncesi farklı modelle çapraz inceleme (Spec §8.5) kuralını uygulamak.

## 2026-12-04 — Wordmark izleme: 2x en-yakın-komşu maske

- **Karar:** Wordmark (`brand/transparent/9.png`) maskesi 2x en-yakın-komşu büyütülüp izlenir (Codex önerisi). IoU 1.0.
- **Neden:** Düz kenar izleme ince mavi konturda 0.989'da kaldı, eğri ve 2x yumuşak büyütme daha kötüydü. Bedeli: kenarlar yarım piksel basamaklı; ekranda görünmez, wordmark 3D'de kullanılmaz.

## 2026-12-04 — F4: veri, oturum, bildirim ve kalıcı dosyalar

- **DB:** `mysql2/promise`, yalnızca `127.0.0.1`; `DB_HOST` boşsa loopback, başka host verilirse hata. `DB_PORT` boşsa 3306. `migrations/001-f4.sql` spec tablolarını ve atomik limit için `rate_limits` tablosunu kurar. `schema_migrations` checksum tutar; değiştirilmiş migration reddedilir. Migration oturumu MySQL advisory lock alır. MySQL DDL implicit commit nedeniyle migration transaction gibi sunulmaz; `IF NOT EXISTS` ile yarım kalmış kurulum yeniden çalıştırılabilir.
- **Oturum:** argon2id (64 MiB, 3 tur, 1 paralellik); 32 rastgele baytlık token HMAC ile imzalanır, DB yalnızca SHA-256 özetini tutar. Sabit 8 saat ömür, çıkışta DB'den silme. `__Host-` çerezleri host-only, `HttpOnly`, `Secure`, `SameSite=Strict`, `/` yolundadır. Yerel giriş için tarayıcıda `localhost` kullanın; üretimde HTTPS zorunlu. `SESSION_SECRET` en az 32 bayt ve güvenli rastgele üretilmiş olmalı; rotasyonu mevcut oturumları geçersiz kılar.
- **CSRF:** giriş formunda 15 dakikalık imzalı ön-oturum challenge; yönetim formlarında oturuma bağlı token. Tüm POST istekleri tam Origin eşleşmesi ister; üretimde `SITE_ORIGIN` zorunludur (HTTPS origin, son slash olmadan). Çıkış GET isteği oturumu silmez, onay formu gösterir.
- **Sınırlar:** girişte IP başına 15 dakikada 5, iletişimde 15 dakikada 3 istek. Sabit pencere, transaction + `SELECT FOR UPDATE` ile süreçler arasında atomiktir. İzin verilen giriş denemeleri `login_attempts` tablosuna da yazılır. DB yoksa giriş/form fail-closed; bellek içi üretim yedeği yoktur. Form gövdeleri akış okunurken sınırlanır; düz formlar 24 KiB, iş + iki dosya 16 MiB.
- **IP güven sınırı:** varsayılan olarak yalnızca adapter bağlantı IP'si kullanılır. `TRUSTED_PROXY_IPS`, sunucuda doğrulanmış proxy bağlantı adreslerinin virgüllü listesidir; yalnızca o adreslerden gelen isteğin **son** `X-Forwarded-For` girdisi alınır. `security.allowedDomains` eklenmedi: kullanılan Astro sürümü bunu etkinleştirince ilk XFF girdisini IP'ye çevirebilir. Hostinger'da bağlantı IP'si ve XFF son girdisi test edilmeden proxy güvenini açmayın; doğrudan origin erişimini kısıtlayın ve proxy'nin XFF'ye gerçek bağlantı adresini eklediğini doğrulayın. Aksi halde tüm ziyaretçiler proxy IP'sinin kotasını paylaşır. [Hostinger IP rehberi](https://www.hostinger.com/support/hostinger-cdn-visitor-ip-addresses-in-logs-and-analytics/) güvenilmeyen ilk girdiyi özellikle uyarır.
- **İletişim:** `/iletisim` JavaScript olmadan çalışır; `/api/contact` aynı doğrulama akışını JSON olarak sağlar. Honeypot, uzunluk/tür/hizmet/e-posta/telefon/KVKK doğrulaması. Başarı DB kaydı anlamına gelir. SMTP ayarları eksik veya gönderim başarısızsa kayıt korunur; log yalnızca `smtp_unconfigured` / `smtp_failed` ve mesaj ID'sini içerir. Bildirim düz metindir, gönderen/alıcı yalnızca ortamdan gelir; ziyaretçi e-postası yalnızca Reply-To olur. TLS doğrulaması açık, 465 veya STARTTLS 587, sonlu zaman aşımı, dosya/URL içerik erişimi kapalıdır. Bildirim kuyruğu/otomatik tekrar yoktur; kaçırılan bildirimler admin mesaj kutusunda bulunur.
- **Dosya:** tür isim/MIME iddiasından değil `file-type` içerik imzasından belirlenir; SVG/HTML reddedilir. Poster en fazla 5 MiB; MP4/WebM klip en fazla 10 MiB. Rastgele 16 bayt dosya adı, exclusive write, dar dosya yolu allowlist'i. `/media/[name]` doğru MIME, byte-range ve nosniff ile sunar. Dosya adı/MIME kontrolü video dönüştürme değildir: süre, 720p ve H.264 bütçeleri F5 üretim doğrulamasında kontrol edilir. Önceki/yetim dosyalar otomatik silinmez; dosya silme politikası F8 yedekleme/saklama planıyla yürütülür.
- **Kalıcı alan:** üretimde `DATA_DIR` mutlak, Node kullanıcısının yazabildiği, web kökü ve sürümlü build klasörleri dışında kalıcı bir dizin olmalı. `media/` ve `works.json` burada durur; redeploy/rollback bu dizini silmemeli. Development varsayılanı proje `var/` dizini; git'e girmez. Mesajlar/oturumlar JSON'a yazılmaz. DB ve bu alan birlikte yedeklenir.
- **İş kopyası:** her iş ekleme/düzenleme/yayınlama/sıralama/silmede MySQL advisory lock altında yayınlanmış işler geçici dosya + atomik rename ile `works.json` olarak yenilenir. Kopya yazımı bozulursa DB kaydı korunur ve panel açık uyarı verir; izin düzeltildikten sonra yeniden kaydetmek kopyayı onarır. `/api/works` DB hatasında kopyayı döndürür; kopya yok/bozuksa boş liste. F1/F3 SSR bileşenleri `workService().published()` veya `/api/works` sözleşmesini kullanmalı; statik build'e gömülü iş listesi admin değişikliklerini izlemez.

### F4 kurulum ve doğrulama sırası

1. Hostinger ortamına `.env.example` anahtarlarını kullanıcı girer; gerçek DB/SSH şifresi, SMTP şifresi ve SESSION_SECRET sohbete/git'e yazılmaz. `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `SESSION_SECRET`, `SITE_ORIGIN`, `DATA_DIR` gereklidir. SMTP posta kutusu açılana kadar SMTP anahtarları boş kalabilir; `SMTP_FROM` ve `SMTP_TO` doğrulanmış posta adresleriyle sonradan doldurulur. SMTP port varsayılanı 465.
2. Node `>=22.23.4 <25`, bağımlılıklar `npm ci`, ardından kullanıcı sunucu terminalinde `npm run db:migrate`. Migration yetkisi olan DB kullanıcısıyla kurulumdan sonra runtime için yalnızca gerekli tablo DML izinlerini veren ayrı kullanıcı tercih edilir.
3. Kullanıcı sunucuda etkileşimli terminalde `npm run admin:create` çalıştırır. E-posta sorulur; şifre iki defa **ekranda gösterilmeden** alınır (en az 14 karakter). Şifre CLI argümanı veya çıktı olmaz; var olan admin üzerine yazılmaz.
4. `npm test`, `npm run build`, `npm run astro -- check`. Başlatma: `node dist/server/entry.mjs`. Posta kutusu açıldıktan sonra geçici HTTPS adreste form gönderip DB mesajını ve gerçek bildirimi kontrol edin.
5. Hostinger cron ile günlük `npm run db:cleanup`: süresi dolan oturumlar, bir günden eski limit satırları ve giriş deneme kayıtları temizlenir. İletişim mesajları için saklama/silme süresi onaylı KVKK metniyle belirlenecek; otomatik mesaj silme bu fazda yoktur.
6. `/kvkk` yalnızca hazırlık notu ve uygulamanın gerçek veri akışını içerir. Doğrulanmış veri sorumlusu, süre, hukuki dayanak ve başvuru yöntemi onaylanmadan form canlıya açılmaz. Bu metin hukuk onayı yerine geçmez.

### F4 güvenlik başlıkları: prerender ve Hostinger

SSR yanıtlarına middleware CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` ekler. CSP içinde `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'self'` bulunur. Üretimde inline script/style izni yoktur; Astro `build.inlineStylesheets: 'never'` ile CSS dosyaya çıkar. Dev modunda yalnızca Vite/HMR için inline/ws izinleri açılır. Admin ve iletişim yanıtları `no-store` ve `noindex` alır.

**Prerender `/`, `/404` ve `/kvkk`, ayrıca statik dosyalar runtime middleware'den geçmez.** Bu başlıklar Hostinger katmanında da ayarlanmalıdır. [Hostinger Node.js rehberi](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/), canlı `public_html/.htaccess` dosyasının otomatik üretildiğini ve redeploy'da yeniden oluşturulabildiğini belirtir. F8'de geçici adreste:

1. File Manager ile canlı `public_html/.htaccess` yedeğini alın; mevcut Node yönlendirme bloklarını koruyarak aşağıdaki başlık bloğunu ekleyin. Bu bir sunucu ayarıdır; repodan otomatik kurulduğu varsayılmaz.
2. Her deploy/rollback sonrasında bloğun korunduğunu ve statik/SSR yanıtlarda **tek ve tutarlı** başlık değeri bulunduğunu kontrol edin. `mod_headers` eşdeğeri desteklenmiyorsa Hostinger desteğinden aynı başlıkları ön proxy/statik yanıt katmanında tanımlamasını isteyin. Yalnızca SSR middleware'e güvenmeyin.

```apache
<IfModule mod_headers.c>
  Header onsuccess unset Content-Security-Policy
  Header always set Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; frame-ancestors 'none'; form-action 'self'; base-uri 'none'; object-src 'none'"
  Header onsuccess unset X-Content-Type-Options
  Header always set X-Content-Type-Options "nosniff"
  Header onsuccess unset Referrer-Policy
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header onsuccess unset X-Frame-Options
  Header always set X-Frame-Options "DENY"
</IfModule>
```

3. `curl -I` ile geçici HTTPS adreste `/`, `/404.html`, `/kvkk/`, `/admin`, `/iletisim`, `/api/works` ve bir CSS dosyasını kontrol edin. CSP'nin style/script engeli oluşturmadığını tarayıcı konsolundan doğrulayın. `frame-ancestors` bir meta etiketiyle uygulanamaz, HTTP başlığında olmalıdır. Admin/iletişim CDN cache'ini kapatın; oturumlu yanıtlar ve Set-Cookie asla ortak cache'e alınmamalı.
4. Sonraki faz yeni script/embed/3D kaynakları eklerse CSP'yi hem middleware hem Hostinger'da birlikte güncelleyin; geniş `*` veya üretim `unsafe-inline` açmayın.

### F4 test sınırları

Vitest saf servis testleri SQL mock'u ve bellek içi depo kullanır; gerçek DB/SMTP gerekmez. HTTP entegrasyon testi ayrı Astro dev sunucusunu açıkça `tests/browser/astro.config.mjs` ile başlatır; bu yapılandırmadaki Vite alias'ı yalnızca test runtime'ını bağlar. Üretim config'inde mock/auth bypass bayrağı yoktur. Sentetik bilgiler gerçek hesap değildir; SESSION_SECRET her test sürecinde yalnızca bellekte rastgele üretilir. Fixture çıktıları `.cache/` altında ve git dışındadır.

Playwright görsel/gerçek tarayıcı kontrolü bu oturumda sandbox dışı tarayıcı önbelleğine yazma izni ve yükseltme isteği reddi nedeniyle yapılamadı. HTTP testleri gerçek tarayıcı/Secure-cookie davranışı veya 1440/1024/390 ekran incelemesi yerine geçmez. F7/F8'de tamamlanmalıdır. Claude diff onayı merge öncesinde ayrı kapıdır; bu branch main'e birleştirilmez veya push edilmez.

