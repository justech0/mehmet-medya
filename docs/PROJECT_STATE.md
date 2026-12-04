## Şu an

- Faz **F0** sürüyor:
  - **Task 1 (Astro SSR iskeleti ve repo hijyeni):** Bitti (`package.json`, `src/styles/tokens.css`, temel sayfalar hazır).
  - **Task 2 (Logo SVG seti — `potrace` izleme ve `IoU >= 0.99` ölçümü):** Sürüyor.
  - Temel proje ve AI belgeleri (`AGENTS.md`, `docs/DECISIONS.md`, `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md`) oluşturuldu.

## Sıradaki 3 iş

1. **F0'ı bitir:** Task 2 logo SVG üretimini ve `IoU >= 0.99` testlerini tamamla, `docs/ASSET_MANIFEST.md` ekle, inceleme sonrası `main`'e birleştir.
2. **F1 — Tasarım sistemi + statik ana sayfa:** Self-hosted font seçimini kesinleştir ve 3D olmadan da 1440 / 1024 / 390 px'te yayınlanabilir kalitede statik ana sayfayı tamamla.
3. **F4 — DB/admin paralel branch:** MySQL şeması, `/admin` paneli, iletişim formu ve e-posta bildirimini F2/F3 ile paralel ayrı branch'te geliştir.

## Engeller

- **PixVerse API kredisi doğrulanmadı** (F6 görsel döngü üretimi öncesi kontrol edilmeli).
- **Bildirim posta kutusu açılmadı** (F4 SMTP e-posta bildirimi öncesi domain üzerinde açılmalı).
- **Mehmet'in video dosyaları ölçülmedi** (F5 video işleme ve sıkıştırma öncesi boyut/format ölçümü yapılmalı).
