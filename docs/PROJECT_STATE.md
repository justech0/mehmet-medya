## Şu an

- **F0 bitti (2026-12-04):** Astro 7.4 SSR iskeleti, repo hijyeni, logo SVG seti (IoU ≥ 0.99, `docs/ASSET_MANIFEST.md`), AI belgeleri. Codex diff incelemesi yapıldı, bulgular düzeltildi.
- Plan: `docs/superpowers/plans/2026-12-04-f0-iskelet.md`.

## Sıradaki 3 iş

1. **F1 — Tasarım sistemi + statik ana sayfa:** Self-hosted font seçimi (aday Archivo + mono), bölüm 3.1 akışı 3D olmadan, 1440 / 1024 / 390 px'te yayınlanabilir kalite.
2. **F4 — DB/admin paralel branch:** MySQL şeması, `/admin`, form, e-posta. Güvenlik başlıkları (CSP, X-Content-Type-Options, Referrer-Policy) burada eklenir; prerender sayfalar için Hostinger tarafında da ayarlanmalı (Codex incelemesi, 2026-12-04).
3. **F5 hazırlık:** Mehmet'in video dosyalarının boyut ve formatını ölç.

## Engeller

- **PixVerse API kredisi doğrulanmadı;** MCP için `uv` kurulu değil (F6 öncesi).
- **Bildirim posta kutusu açılmadı** (F4 SMTP öncesi).
- **Mehmet'in video dosyaları ölçülmedi** (F5 öncesi).
- Logo üretim betiğinin boşluklu/Türkçe karakterli proje yolunda tam çalıştırma testi yok (ölçüm testi var). Küçük risk.
