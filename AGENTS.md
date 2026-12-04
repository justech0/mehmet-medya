# AGENTS.md — Mehmet Medya Kalıcı AI Kuralları

İşe başlamadan AGENTS.md ve docs/PROJECT_STATE.md oku.

## 1. Devir ve Çalışma Kuralları (Spec §8.5)
- Her AI oturumu işe başlamadan önce `AGENTS.md` ve `docs/PROJECT_STATE.md` dosyalarını okur.
- Bir oturum = bir iş. Her iş kendi ayrı branch'inde yürütülür.
- Küçük ve atomik commit'ler atılır. İş bitince `docs/PROJECT_STATE.md` güncellenir.
- Yazılan kodun diff'i başka bir model tarafından incelenir; onaydan sonra `main` branch'ine birleştirilir.
- Domain geçişi en sonda yapılır: önce geçici Hostinger adresinde test edilir, en son `mehmetmedya.com.tr` bağlanır.

## 2. Orkestrasyon ve Model Kuralları (Spec §8.1–8.3)
- **Claude:** Orkestratör, mimar ve ana kodcu (F0–F3, F5, uygulama planları ve görev prompt'ları).
- **Codex (`codex exec`):** Bağımsız diff/kod incelemesi ve Faz F4 (DB, admin panel, form, e-posta — GPT-6.1 Sol).
  - **Codex Luna:** Tekrar eden ufak işler.
  - **Codex Astra:** Çözülemeyen zor sorunlar.
- **Antigravity (`agy -p`):** QA ve ufak işler.
  - **Gemini 3.8 Flash:** Ufak düzeltme, metin, içerik girişi ve F8 yayın. (Google AI Plus hesabı yalnızca bu işler içindir.)
  - **Claude Sonnet 5.5:** Tarayıcıda görsel kontrol ve mobil düzeltme (F7 QA).
  - **Claude Opus 5.5:** Yalnızca Claude oturumu limitteyse ve zor 3D hatası varsa.
  - **Gemini 4 Argon:** Uzun video izleme / en iyi an seçimi (F5) ve büyük refactor için ikinci görüş (yalnızca Antigravity App/CLI).

## 3. Güvenlik Kuralları (Spec §6.7)
- Repo GitHub'da **açıktır (public)**; repoda hiçbir şifre, API anahtarı veya sır bulunmaz.
- Şifreler ve anahtarlar **yalnızca Hostinger ortam değişkenlerinde (`.env`)** tutulur.
- `.env` ve `.env.*` dosyaları git'e girmez; repoda yalnızca değerleri boş `.env.example` durur.
- **DB ve SSH şifreleri sohbete veya AI'a asla yazılmaz;** kullanıcı kendi girer.
- Sunucu güvenliği: `argon2id` şifre hash, `HttpOnly + Secure + SameSite=Strict` oturum çerezi, admin formlarında CSRF token, `login_attempts` deneme sınırı ve parametreli MySQL sorguları zorunludur.
- Yüklenen dosyalarda tür içerikten doğrulanır, boyut sınırı ve rastgele dosya adı uygulanır. `CSP`, `X-Content-Type-Options` ve `Referrer-Policy` başlıkları gönderilir.

## 4. Metin ve Marka Kuralları (Spec §2, §4)
- **Sahte müşteri, sahte referans, sahte ödül, sahte rakam kesinlikle yasaktır.**
- Adres bilgisi yoktur, uydurulmaz. İletişim bilgileri yalnızca doğrulanmış kaynaktan kullanılır (`+90 552 304 95 72`, Instagram `@mehmettmedya`, X `@Mehmettdayan`).
- v1 metinleri spec'teki metinlerdir ("Fikirden son kareye.", "İki M, tek kadraj.", "Son kare sizin."); metin cilası Faz F7'de yapılır.
- **Logo yeniden çizilmez, AI ile değiştirilmez.** Üretilen SVG'ler orijinal PNG ile karşılaştırıldığında **IoU ≥ %99** olmalıdır.

## 5. Görsel Dil ve Yasaklar (Spec §5)
- Tema koyu **"kurgu odası"** estetiğidir ("AI şablonu" görünümü yasaktır).
- Kod içinde rastgele hex renk değeri **yasaktır**; tüm renkler yalnızca `src/styles/tokens.css` içindeki token'lardan (`--surface-0`, `--surface-1`, `--brand-blue`, `--brand-cream`, `--rec-red`, `--line`) gelir. `--rec-red` yalnızca REC noktası içindir.
- Fontlar Türkçe karakterlerin tamamını destekleyen self-hosted değişken fontlardır; çalışma anında Google Fonts CDN kullanılmaz.
- Cam efekti yalnızca monitör çerçevesi, menü ve oynatıcı kontrollerinde kullanılır.
- **Yasaklar:** Neon, mor-cyan gradyan, her yerde parçacık, her kartta 3D, mouse takip eden balon.

## 6. Teknik Kısıtlar ve Komutlar
- **Node sürümü:** `>=22.23.4 <25` (`.nvmrc` = `22`).
- **Yol güvenliği:** Betikler yolları `import.meta.url` üzerinden çözmeli; boşluk ve Türkçe karakterli klasör adlarında kırılmamalıdır.
- **Komutlar:**
  - `npm run dev` — Geliştirme sunucusunu başlatır.
  - `npm run build` — Astro SSR üretim derlemesini alır (`dist/server/entry.mjs`).
  - `npm test` — Vitest testlerini çalıştırır.
  - `npm run logo:build` — Kaynak PNG'lerden logo SVG setini izler ve üretir.
