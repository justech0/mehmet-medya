# Tasarım Sistemi (DESIGN_SYSTEM)

Tema koyu **"kurgu odası"** estetiğine dayanır (Spec §5). Kod tabanında `src/styles/tokens.css` dışında rastgele hex renk değeri kullanılmaz.

## 1. Renk Token'ları (`src/styles/tokens.css`)

| Token | Değer | Kullanım |
|---|---|---|
| `--surface-0` | `#05070d` | Ana mavi-siyah sayfa zemini |
| `--surface-1` | `#0b0f1a` | Panel, kart ve ikincil yüzey zemini |
| `--brand-blue` | `#0b38a9` | Marka mavisi (kadraj hattı, vurgu, 3D logo yan kenarı) |
| `--brand-cream` | `#fcf9f2` | Marka kremi (birincil metin, 3D logo ön yüzü) |
| `--rec-red` | `#e5322d` | **Yalnızca** kayıt (REC) noktası için |
| `--line` | `rgb(252 249 242 / 0.12)` | İnce ayırıcı çizgiler (krem %12 opaklık) |
| `--text-muted` | `rgb(252 249 242 / 0.68)` | İkincil metin, ana zemin ve marka mavisi üzerinde |
| `--line-strong` | `rgb(252 249 242 / 0.32)` | Monitör kenarı, klasör ve hikâye ayraçları |
| `--surface-blue` | `rgb(11 56 169 / 0.16)` | Boş timeline kanalları |
| `--menu-glass` | `rgb(5 7 13 / 0.94)` | Sabit üst menü zemini |
| `--focus` | `var(--brand-cream)` | Klavye odak halkası |

## 2. Tipografi

- **F1 seçimi:** Başlık ve gövdede **Archivo Variable**, timecode ve kanal numaralarında **Roboto Mono Variable**. 1440/1024/390 px görsel kontrolü yapıldı.
- Paketler: `@fontsource-variable/archivo@5.3.0` ve `@fontsource-variable/roboto-mono@5.3.0`; giriş `src/styles/fonts.css`. Archivo `standard.css` aynı yüzde `wdth` (62–125%) ve `wght` (100–900) eksenlerini birlikte taşır. Roboto Mono ağırlığı 100–700 aralığındadır.
- Başlıklarda `font-stretch: 112%`, ağırlık 650; gövdede genişlik %100, normal ağırlık. `font-display: swap`. Font dosyalarını Vite paketleyip aynı origin'den sunar; çalışma anında font CDN isteği yoktur.
- **Kurallar:**
  - Türkçe karakterlerin tamamı (`ğ, ü, ş, ı, İ, ö, ç`) eksiksiz desteklenmelidir.
  - Tüm fontlar projeye gömülü (**self-hosted**) sunulur; çalışma anında Google Fonts CDN kullanılmaz.
  - Paketlerde Latin ve Latin Extended kapsamı vardır. `unicode-range` yalnız kullanılan alt kümeleri indirir; Türkçe `ğüşıöçİĞÜŞIÖÇ` kapsamı test edilir. Tarayıcıda Archivo Latin + Latin Extended ve Roboto Mono Latin yüklenmesi doğrulandı. Lisanslar paketlerde OFL-1.1 olarak bulunur.

### Tip ölçeği

| Token | Boyut | Kullanım |
|---|---|---|
| `--text-xs` | 0.6875rem | Timecode / kanal kodu |
| `--text-sm` | 0.8125rem | Menü / yardımcı metin / bağlantı |
| `--text-base` | 1rem | Gövde |
| `--text-lead` | clamp(1.125rem, 1.6vw, 1.375rem) | Giriş / boş durum |
| `--text-h3` | clamp(1.5rem, 2.8vw, 2.5rem) | Hizmet / hikâye adımı |
| `--text-h2` | clamp(2.5rem, 5.8vw, 5rem) | Bölüm başlığı |
| `--text-display` | clamp(3.5rem, 7.5vw, 6rem) | Hero / son kare |

Başlık satır yüksekliği 1.05, harf aralığı -0.035em; gövde satır yüksekliği 1.65. Paragraf üst sınırı 68ch. Başlıklar dengeli satır kırar.

### Boşluk ve kırılımlar

- `--space-1` … `--space-10`: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 144 px (16px kök boyutunda).
- `--gutter`: 20–80px akışkan yan boşluk; `--section-space`: 64–128px bölüm aralığı; `--content-max`: 90rem.
- `--breakpoint-compact`: 48rem, `--breakpoint-wide`: 75rem. Native CSS media koşulları custom property kabul etmediği için `@media` ifadeleri bu değerleri doğrudan tekrarlar. Tasarım kontrol genişlikleri 390 / 1024 / 1440 px.
- Mobilde menü iki satır, hero kadrajı tam 9:16, timeline tek sütun ve WhatsApp bağlantısı alt kenarda sabittir. Safe-area ve sayfa sonu boşluğu alt bağlantının içeriği örtmesini önler.
- Etkileşim hedefleri en az 44px yükseklik; odak halkası 2px ve dış boşluğu 6px. İçeriğe geç bağlantısı klavyede görünür.

## 3. Doku, Yüzey ve Görsel Yasaklar (Spec §5)

- **Doku:** İnce film greni, sinema bandı (letterbox) çizgileri ve kurgu timecode etiketleri.
- **Cam efekti:** Yalnızca monitör çerçevesi, üst menü ve video oynatıcı kontrollerinde kullanılır.
- **Yasaklar:** Neon parlama, mor-cyan gradyan, her yerde parçacık efekti, her kartta 3D, mouse takip eden balon.

## 4. Hareket İlkeleri ve Güvenlik Ağı (Spec §3.3, §5)

- **Sahne disiplini:** Hareket yalnızca hikâye akışına (4'lü MM parçalarının kadrajda kilitlenmesi, vizörden dalış, kurgu masası timeline akışı) hizmet eder. Açılış ekranı yalnızca yükleme sürdüğü kadar görünür (≤ 1.5 sn); hero'da mouse eğimi 2–5° ile sınırlıdır.
- **Performans:** 3D sahne ilk boyamadan (first paint) sonra yüklenir; LCP öğesi asla 3D canvas olmaz. Mobilde düşük piksel oranı kullanılır, gölge ve post-processing kapalıdır; görünmeyen canvas render etmez.
- **`prefers-reduced-motion`:** 3D sahne sabit durur, vizör dalışı yerine yumuşak kararma geçişi uygulanır, parallax tamamen kapatılır.
- **WebGL / JS yedekleri:** WebGL yoksa veya başlatma hatası olursa SVG logo + HTML video gösterilir; JavaScript kapalıysa tüm metin, işler listesi ve iletişim bilgileri HTML olarak okunabilir kalır.

### F1 uygulama sınırı

- İlk boya bekletilmez; açılış zaman kodu ve REC noktası hero kadrajında statiktir. 3D, parallax, otomatik oynatma ve yükleme perdesi F1'de yoktur.
- Yalnız bağlantı renklerinde `--duration-fast: 160ms` / `--ease-out` geçişi vardır. `prefers-reduced-motion: reduce` tüm animasyon ve geçişleri kapatır; tarayıcı kontrolünde aktif animasyon sayısı sıfırdır.
- `BaseLayout.astro` ortak Türkçe HTML ve fontları sağlar. `src/components/` altında menü, hero/kadraj, showreel, işler, hizmetler, hikâye, iletişim ve footer bulunur. Ana sayfa ve 404 prerender edilir.
- Hizmet klasörleri native `details/summary` kullanır, JavaScript olmadan ve klavyeyle açılır. Gerçek işler ve showreel henüz yoktur; boş durumlar açıkça belirtilir. Oynatıcı, solo filtre ve iş bağlantıları gerçek veriler geldiğinde F3/F5'te eklenir; form F4'tedir.
- `public/brand/*.svg` ve favicon değişmedi. `Brand.astro` yalnız kaynak SVG'lerin şeffaf tuval paylarını CSS ile kırpar; logo şekline, oranına veya rengine müdahale etmez.
- F1 doğrulaması: 24 Vitest testi, Node 22.23.5 ile üretim derlemesi; 1440/1024/390 px Playwright kontrollerinde taşma, kırık görsel ve konsol hatası yok. Site JS isteği sıfır; font istekleri yerel. Ölçülmüş Lighthouse / Core Web Vitals eşikleri ve fiziksel cihaz testleri F7'de doğrulanacaktır.
