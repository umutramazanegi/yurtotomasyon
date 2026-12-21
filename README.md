# Polimersoft — Apart & Yurt Yönetim Sistemi

Apart, yurt ve konaklama işletmeleri için çok kiracılı (multi-tenant) yönetim paneli. React + Vite arayüzü, Express sunucusu ve SQLite veritabanı ile çalışır. Dokploy üzerinde tek konteyner olarak yayına alınabilir.

## Teknoloji

- **Ön yüz:** React 19, Vite 6, Tailwind CSS 4, lucide-react
- **Sunucu:** Express 4, TypeScript
- **Veritabanı:** SQLite (`better-sqlite3`), `data/apart.db`
- **Kimlik:** Sunucu taraflı oturum (HttpOnly imzalı çerez), scrypt şifre hash'i
- **PDF:** `pdfkit` (barınma sözleşmesi ve tahsilat makbuzu)

## Özellikler

- Çok kiracılı veri izolasyonu (`property_id` + oturum), IDOR koruması
- 7 günlük otomatik deneme; Aylık, 3 Aylık, 6 Aylık, Yıllık paketler ve yatak/şube limitleri
- Lisans bitimine 5 gün kala uyarı bandı; süre dolunca kilit ekranı + API'de 403
- Süper Admin paneli: işletmeler, lisans uzatma/yükseltme, askıya alma, site & vitrin ayarları
- Modüller: oda/yatak haritası, öğrenci/misafir kaydı, dijital sözleşme (PDF), taksit & tahsilat (makbuz PDF), WhatsApp/SMS hatırlatma, arıza/bakım/demirbaş, giriş-çıkış & izin, raporlar (Excel dışa aktarma), personel & rol yetkileri, duyurular, yemekhane
- 5 dil (TR/EN/AR/DE/RU, Arapça RTL), çerez onayı, KVKK ve yasal sayfalar
- Dinamik tanıtım anasayfası ve split-screen giriş ekranı

## Yerel geliştirme

```bash
npm install
cp .env.example .env      # Windows: Copy-Item .env.example .env
npm run dev               # http://localhost:3000
```

Üretim derlemesi:

```bash
npm run build
npm start
```

## Ortam değişkenleri

| Değişken | Açıklama |
|---|---|
| `SESSION_SECRET` | Oturum imzası için uzun rastgele anahtar (üretimde zorunlu) |
| `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` | İlk kurulumda oluşturulan süper admin |
| `DATA_DIR` / `DB_PATH` | SQLite dosya konumu (varsayılan `./data/apart.db`) |
| `COOKIE_SECURE` | HTTPS arkasında `1` yapın |
| `PDF_FONT` | Türkçe karakterli PDF font yolu (opsiyonel) |

> **İlk süper admin:** kullanıcı adı `superadmin`, şifre `SUPER_ADMIN_PASSWORD` ortam değişkeninden okunur. Değişken tanımlı değilse rastgele bir şifre üretilir ve güvenlik gereği gösterilmez; ilk girişten sonra değiştirin.
> Demo işletme (`SEED_DEMO=1`): kullanıcı adı `admin`, şifre `admin`.

## Dokploy / Docker

`Dockerfile` üretim için hazırdır. Kalıcı veri için **`/app/data`** dizinine bir **Persistent Volume** bağlayın. Aksi hâlde konteyner yeniden oluşturulduğunda SQLite dosyası silinir.

Dokploy uygulama ayarları:

- Build: Dockerfile
- Port: `3000`
- Volume: `/app/data`
- Ortam: `NODE_ENV=production`, `SESSION_SECRET=...`, `COOKIE_SECURE=1`

## Güvenlik

- **Multi-tenant izolasyon:** Kiracı kimliği yalnızca imzalı HttpOnly oturum çerezinden alınır. Tüm sorgular `property_id` ile sunucu tarafında filtrelenir; istemciden gelen `property_id`/`tenant_id` yok sayılır. Başka kiracının kaydını okuma/güncelleme/silme (IDOR) engellenir.
- **Yetki:** `/api/super/*` yalnızca `super_admin`. Ekip rol güncellemeleri yalnızca `manager/accounting/reception/technical` ile sınırlı; `super_admin` enjeksiyonu ve kendi rolünü yükseltme reddedilir.
- **Lisans/askı:** Süresi dolmuş veya askıya alınmış hesaplar middleware seviyesinde `403` alır.
- **CSRF:** Oturum çerezi `SameSite=Strict`; tüm gövdeli mutasyon istekleri aynı-köken `Origin` + `application/json` zorunluluğundan geçer.
- **Brute-force:** Login IP+e-posta bazlı 5/15dk limit; kayıt/OTP/iletişim için ayrı limitler. OTP 5 hatalı denemede iptal.
- **Parola:** scrypt (N=2^15, r=8, p=1, 64-byte) + rastgele tuz; sabit maliyetli doğrulama (kullanıcı enumerasyonu engeli).
- **HTTP:** Helmet, sıkı CSP, `X-Frame-Options: DENY`, `nosniff`, HSTS, `Referrer-Policy`, `Cache-Control: no-store`. Gövde limiti 1MB.
- **Hata sızıntısı:** Üretimde stack/DB detayı döndürülmez.
- **Excel:** Dışa aktarılan hücrelerde `= + - @` ile başlayan değerler `'` ile etkisizleştirilir (formül enjeksiyonu).
- **Dosya yükleme:** Projede dosya yükleme ucu yok (uygulanamaz).

## CAPTCHA ve E-posta Doğrulama

- **CAPTCHA:** Giriş, kayıt ve iletişim formlarında zorunlu. `.env` içinde `TURNSTILE_*` veya `RECAPTCHA_*` anahtarları varsa sunucu taraflı doğrulanır; yoksa yerleşik tek kullanımlık SVG matematik CAPTCHA otomatik devrededir (imzalı token + sunucu tarafı cevap eşleşmesi).
- **OTP akışı:** Kayıt sonrası hesap `email_verified=0` ve `pending` durumunda bekler. 6 haneli kod hash'lenerek 10 dakika saklanır; doğrulanana kadar panel açılmaz. Doğrulamada 7 günlük deneme lisansı aktive edilir.
- **SMTP:** `SMTP_HOST` vb. env değişkenleri veya Süper Admin → Site Ayarları. Tanımlı değilse kod sunucu konsoluna yazılır (yalnızca geliştirme/test).

## Güvenlik notları

- Tüm veri sorguları oturumdaki `property_id` ile filtrelenir; istemciden gelen `userId` yok sayılır.
- Süper admin hariç, lisans süresi dolmuş hesaplarda veri API'leri `403` döner.
- İşletme askıya alındığında giriş ve veri erişimi engellenir.
