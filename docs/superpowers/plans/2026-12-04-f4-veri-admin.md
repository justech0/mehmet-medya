# F4 — Veri, admin, iletişim ve e-posta

Tarih: 2026-12-04. Çalışma alanı: `f4`; main ve push kapsam dışı.

1. **Veri temeli:** önce Vitest sözleşme testleri; mysql2 havuzu, sürümlü/idempotent MySQL migration, spec §6.3 tabloları ve atomik hız sınırı deposu. `.env.example` yalnızca boş anahtarlar içerir.
2. **Güvenlik:** önce doğrulama/oturum/CSRF/hız sınırı testleri; argon2id, imzalı rastgele oturum, güvenli çerez, DB destekli giriş/form sınırı, sınırlı istek gövdesi ve güvenlik başlıkları.
3. **İletişim:** DB kaydı, honeypot, KVKK doğrulama, SMTP bildirim; SMTP yoksa kayıt korunur ve kişisel veri/sır içermeyen olay loglanır. DB hatasında WhatsApp kurtarma yolu.
4. **Admin:** giriş/çıkış, iş ekle/düzenle/sil/sırala/yayınla, güvenli poster/klip yükleme, mesaj okuma. Her iş değişiminde atomik `works.json` kopyası; herkese açık okuma DB kesintisinde bu kopyayı kullanır.
5. **Doğrulama/devir:** gerçek DB gerektirmeyen mock testleri, `npm test`, `npm run build`, Playwright masaüstü/mobil kontrolü. Hostinger statik başlıkları ve kurulum adımları DECISIONS'a; yalnızca F4 durum notu PROJECT_STATE'e. Küçük commit'ler ve Codex ortak yazar satırı.

Canlı migration, ilk admin oluşturma, gerçek SMTP ve Hostinger başlık testi F8 ortamında kullanıcı tarafından girilen ortam değişkenleriyle yapılır. Claude bağımsız diff onayı merge öncesinde gereklidir; bu oturum merge yapmaz.
