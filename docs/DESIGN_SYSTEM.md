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

## 2. Tipografi

- **Durum:** Kesin font seçimi **Faz F1**'e bırakıldı (F1'de görsel testle netleşecek; F0'da font eklenmez).
- **Adaylar:** Başlık ve gövde için **Archivo** değişken fontu (genişlik ekseniyle geniş başlık, normal gövde) + timecode etiketleri (`00:00:00:00`) için bir **monospace** font.
- **Kurallar:**
  - Türkçe karakterlerin tamamı (`ğ, ü, ş, ı, İ, ö, ç`) eksiksiz desteklenmelidir.
  - Tüm fontlar projeye gömülü (**self-hosted**) sunulur; çalışma anında Google Fonts CDN kullanılmaz.

## 3. Doku, Yüzey ve Görsel Yasaklar (Spec §5)

- **Doku:** İnce film greni, sinema bandı (letterbox) çizgileri ve kurgu timecode etiketleri.
- **Cam efekti:** Yalnızca monitör çerçevesi, üst menü ve video oynatıcı kontrollerinde kullanılır.
- **Yasaklar:** Neon parlama, mor-cyan gradyan, her yerde parçacık efekti, her kartta 3D, mouse takip eden balon.

## 4. Hareket İlkeleri ve Güvenlik Ağı (Spec §3.3, §5)

- **Sahne disiplini:** Hareket yalnızca hikâye akışına (4'lü MM parçalarının kadrajda kilitlenmesi, vizörden dalış, kurgu masası timeline akışı) hizmet eder. Açılış ekranı yalnızca yükleme sürdüğü kadar görünür (≤ 1.5 sn); hero'da mouse eğimi 2–5° ile sınırlıdır.
- **Performans:** 3D sahne ilk boyamadan (first paint) sonra yüklenir; LCP öğesi asla 3D canvas olmaz. Mobilde düşük piksel oranı kullanılır, gölge ve post-processing kapalıdır; görünmeyen canvas render etmez.
- **`prefers-reduced-motion`:** 3D sahne sabit durur, vizör dalışı yerine yumuşak kararma geçişi uygulanır, parallax tamamen kapatılır.
- **WebGL / JS yedekleri:** WebGL yoksa veya başlatma hatası olursa SVG logo + HTML video gösterilir; JavaScript kapalıysa tüm metin, işler listesi ve iletişim bilgileri HTML olarak okunabilir kalır.
