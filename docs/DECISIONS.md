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

