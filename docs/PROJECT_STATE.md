## Şu an

- **F0 bitti (2026-12-04):** Astro 7.4 SSR iskeleti, repo hijyeni, logo SVG seti (IoU ≥ 0.99, `docs/ASSET_MANIFEST.md`), AI belgeleri. Codex diff incelemesi yapıldı, bulgular düzeltildi.
- Plan: `docs/superpowers/plans/2026-12-04-f0-iskelet.md`.
- **F1 uygulaması hazır (2026-12-04, `f1`):** Archivo wdth+wght + Roboto Mono self-hosted; tip/boşluk/kırılım token'ları; statik hero/kadraj, vizör, işler/timeline, hizmet klasörleri, hikâye ve iletişim. Ortak Türkçe layout ve 404. Gerçek medya/iş verisi için dürüst boş durumlar; 3D yok. Orijinal logolar değişmedi.
- **F1 doğrulaması:** Node 22.23.5 ile `npm test` (24/24) ve `npm run build` başarılı. Playwright ile 1440/1024/390 px ekran görüntüleri, taşma, hata, yerel font yükleme, klavye, JS kapalı görünüm, reduced-motion ve 404 doğrulandı. Üç genişlikte site JS isteği sıfır. Yerel kanıt: `.cache/f1-qa/` (git dışında). CLI daemon sorunu nedeniyle aynı Playwright kitaplığı doğrudan çalıştırıldı.
- **İnceleme:** GPT-6.1 Sol bağımsız kod incelemesinde bulgu yok; son yedi ekran görüntüsü ve QA raporu üzerinde statik F1 için `SHIP` kararı verdi. Lighthouse, gerçek cihaz ve diğer tarayıcılar bu onayın kapsamında değil.
- F1 planı: `docs/superpowers/plans/2026-12-04-f1-tasarim.md`. **Commitler oluşturulamadı:** sandbox `.git` yazımını engelliyor, yükseltilmiş izin isteği sistemden `approval request failed` döndü. Değişiklikler çalışma ağacında; main'e dokunulmadı, merge/push yapılmadı. F1'in Git teslimi açık.

## Sıradaki 3 iş

1. **F1 Git teslimi, sonra F2/F3:** `.git` yazma izni olan oturumda F1 değişikliklerini küçük commit'lerle kaydet (her mesajın sonunda `Co-Authored-By: Codex <noreply@openai.com>`). Main'e birleştirme bu oturumun kapsamında değil. Ardından 3D hero ve gerçek işlerle etkileşimli kurgu masası için ayrı faz planları.
2. **F4 — DB/admin paralel branch:** MySQL şeması, `/admin`, form, e-posta. Güvenlik başlıkları (CSP, X-Content-Type-Options, Referrer-Policy) burada eklenir; prerender sayfalar için Hostinger tarafında da ayarlanmalı (Codex incelemesi, 2026-12-04).
3. **F5 hazırlık:** Mehmet'in video dosyalarının boyut ve formatını ölç.

## Engeller

- **F1 commit engeli:** Bu oturum `.git` içine yazamıyor; izin isteği başarısız. Kod ve belgeler henüz commit edilmedi.
- **QA sınırı:** F7 Lighthouse ≥85 mobil / ≥95 erişilebilirlik, ölçülmüş CWV, fiziksel Android/iPhone ve tarayıcı matrisi henüz yapılmadı. Ortamın varsayılan Node'u 26.12.1; F1 kontrolleri npm exec üzerinden Node 22.23.5 ile yapıldı.
- **PixVerse API kredisi doğrulanmadı;** MCP için `uv` kurulu değil (F6 öncesi).
- **Bildirim posta kutusu açılmadı** (F4 SMTP öncesi).
- **Mehmet'in video dosyaları ölçülmedi** (F5 öncesi).
- Logo üretim betiğinin boşluklu/Türkçe karakterli proje yolunda tam çalıştırma testi yok (ölçüm testi var). Küçük risk.
