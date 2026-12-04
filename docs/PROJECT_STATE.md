## Şu an

- **F0 bitti (2026-12-04):** Astro 7.4 SSR iskeleti, repo hijyeni, logo SVG seti (IoU ≥ 0.99, `docs/ASSET_MANIFEST.md`), AI belgeleri. Codex diff incelemesi yapıldı, bulgular düzeltildi.
- Plan: `docs/superpowers/plans/2026-12-04-f0-iskelet.md`.
- **F1 uygulaması hazır (2026-12-04, `f1`):** Archivo wdth+wght + Roboto Mono self-hosted; tip/boşluk/kırılım token'ları; statik hero/kadraj, vizör, işler/timeline, hizmet klasörleri, hikâye ve iletişim. Ortak Türkçe layout ve 404. Gerçek medya/iş verisi için dürüst boş durumlar; 3D yok. Orijinal logolar değişmedi.
- **F1 doğrulaması:** Node 22.23.5 ile `npm test` (24/24) ve `npm run build` başarılı. Playwright ile 1440/1024/390 px ekran görüntüleri, taşma, hata, yerel font yükleme, klavye, JS kapalı görünüm, reduced-motion ve 404 doğrulandı. Üç genişlikte site JS isteği sıfır. Yerel kanıt: `.cache/f1-qa/` (git dışında). CLI daemon sorunu nedeniyle aynı Playwright kitaplığı doğrudan çalıştırıldı.
- **İnceleme:** GPT-6.1 Sol bağımsız kod incelemesinde bulgu yok; son yedi ekran görüntüsü ve QA raporu üzerinde statik F1 için `SHIP` kararı verdi. Lighthouse, gerçek cihaz ve diğer tarayıcılar bu onayın kapsamında değil.
- F1 planı: `docs/superpowers/plans/2026-12-04-f1-tasarim.md`. **Commitler oluşturulamadı:** sandbox `.git` yazımını engelliyor, yükseltilmiş izin isteği sistemden `approval request failed` döndü. Değişiklikler çalışma ağacında; main'e dokunulmadı, merge/push yapılmadı. F1'in Git teslimi açık.

## Sıradaki 3 iş

1. **F1 bitti (main 98da25e), F4 birleştirildi:** Sıradaki faz F2 (3D vizör hero) ve F3 (kurgu masası) için ayrı faz planları.
2. **F4 canlı kurulum:** MySQL ve SMTP bilgileri, Hostinger başlık/proxy ayarı, onaylı KVKK metni ve tarayıcı QA. Ayrıntı aşağıdaki F4 bölümünde.
3. **F5 hazırlık:** Mehmet'in video dosyalarının boyut ve formatını ölç.

## Engeller

- **F1 commit engeli:** Bu oturum `.git` içine yazamıyor; izin isteği başarısız. Kod ve belgeler henüz commit edilmedi.
- **QA sınırı:** F7 Lighthouse ≥85 mobil / ≥95 erişilebilirlik, ölçülmüş CWV, fiziksel Android/iPhone ve tarayıcı matrisi henüz yapılmadı. Ortamın varsayılan Node'u 26.12.1; F1 kontrolleri npm exec üzerinden Node 22.23.5 ile yapıldı.
- **PixVerse API kredisi doğrulanmadı;** MCP için `uv` kurulu değil (F6 öncesi).
- **Bildirim posta kutusu açılmadı** (F4 SMTP öncesi).
- **Mehmet'in video dosyaları ölçülmedi** (F5 öncesi).
- Logo üretim betiğinin boşluklu/Türkçe karakterli proje yolunda tam çalıştırma testi yok (ölçüm testi var). Küçük risk.

## F4 — 2026-12-04

- Plan: `docs/superpowers/plans/2026-12-04-f4-veri-admin.md`. Kurulum/Hostinger başlıkları, proxy güven sınırı ve kalıcı `DATA_DIR`: `docs/DECISIONS.md` F4 bölümü.
- Uygulama: mysql2 migration/ledger, argon2id admin oluşturma CLI'ı, 8 saatlik imzalı/hashlenmiş DB oturumu, Secure/HttpOnly/Strict çerez, giriş ve tüm admin değişimlerinde CSRF, DB destekli atomik IP hız sınırı, girdi/gövde sınırları. Admin iş ekle/düzenle/sil/sırala/yayınla ve mesaj okuma; içerikten tür kontrolüyle dosya yükleme.
- `/iletisim` ve `/api/contact`: KVKK/honeypot/doğrulama; önce DB kaydı, sonra SMTP. Posta kutusu/SMTP yoksa kayıt korunur ve sır/kişisel veri içermeyen olay loglanır. DB hatasında WhatsApp kurtarma yolu. `/api/works` DB kesintisinde atomik `works.json` kopyasını kullanır; F1/F3 entegrasyon sözleşmesi DECISIONS'ta.
- Doğrulama: `npm test` **50/50 geçti** (8 dosya); `npm run build` geçti. Aynı 50 test ve build Node 22.23.5 ile de geçti; `astro check`: 0 hata/uyarı. TDD servis/SQL mock testleri + ayrı bellek içi runtime ile gerçek HTTP giriş/CSRF, form/mesaj okuma, yükleme/draft/yayın/sıra/silme, çıkış ve giriş limiti senaryoları. `npm audit --omit=dev`: 0 bulgu; Impeccable mekanik kontrolü: boş bulgu listesi. Tarayıcı/görsel QA yapılmış sayılmadı.
- Bağımsız GPT-6.1 Sol incelemesi: bakılan kod kapsamında aksiyon gerektiren güvenlik/doğruluk bulgusu yok; Claude diff onayı merge öncesi ayrıca gerekli.
- **Açık:** gerçek MySQL migration/admin kurulum testi, posta kutusu + gerçek SMTP, Hostinger statik/SSR başlık ve proxy IP doğrulaması, kalıcı dizin/yedekleme, onaylı KVKK metni, gerçek tarayıcı/1440–1024–390 ve cihaz QA. Video süre/çözünürlük/codec kontrolü F5'te. `/kvkk` açıkça hazırlık sayfasıdır; onaylı metin olmadan form canlıya alınmaz.
- **Ortam engeli:** Git index worktree kökünün dışında (`site/.git/worktrees/site-f4`); commit yazımı sandbox tarafından engellendi ve yükseltme isteği “approval request failed” ile reddedildi. Plan ve uygulama henüz commit edilmedi. Playwright da dış önbellek yazımında engellendi; yükseltme isteği reddedildi. HTTP testleri tarayıcı/görsel doğrulama yerine sayılmadı. Main'e dokunulmadı, push yapılmadı.
