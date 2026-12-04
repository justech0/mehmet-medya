# Asset Manifest

Hangi marka dosyası nerede, nereden üretildi. Kaynak PNG'ler 3000×3000 px, vektör kaynak yok.

## Kaynaklar

- `brand/transparent/` — 13 şeffaf PNG (spec'teki `unbackground/`).
- `brand/background/` — 13 zeminli PNG (spec'teki `backgroundmehmet/`).
- Not: spec 2'deki numaralar ile dosyalar birebir değil. `transparent/11.png` konturlu 4'lü MM (mavi kenar + krem dolgu), `background/11.png` mavi zemin üstünde dolu sembol.

## Üretilen logolar (`npm run logo:build`)

| Çıktı | Kaynak | IoU mavi | IoU krem |
|---|---|---|---|
| `public/brand/logo-symbol.svg` | `brand/transparent/11.png` | 0.9963 | 0.9993 |
| `public/brand/logo-wordmark.svg` | `brand/transparent/9.png` | 1.0000 | 1.0000 |
| `public/brand/logo-full.svg` | `brand/transparent/13.png` | 0.9940 | 0.9987 |
| `public/favicon.svg` | `logo-symbol.svg` (viewBox kırpılmış) | — | — |

Eşik: renk sınıfı başına IoU ≥ 0.99 (`tests/logo/iou.test.ts`).

Wordmark notu: ince mavi kontur düz kenar izlemede 0.989'da kaldı. Codex çözümü maskeyi 2x en-yakın-komşu büyütüp izliyor; çıktı 1/2 px basamaklı (PNG'nin piksel sınırı). Ekran boyutlarında görünmez, 3D'de kullanılmaz. Büyük baskı/animasyon gerekirse gerçek vektör yeniden çizimi Mehmet'ten istenmeli.

`logo-symbol.svg` grupları: `m-top-left`, `m-top-right`, `m-bottom-left`, `m-bottom-right`, `frame-line` (F2 3D kilitlenme animasyonu için).

## Henüz yok

- OG paylaşım görseli (F6).
- Showreel, önizleme klipleri, posterler (F5; Mehmet'in dosyaları ölçülmedi).
