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

> **İlk süper admin:** kullanıcı adı `superadmin`, şifre `SUPER_ADMIN_PASSWORD` (varsayılan `Polimersoft.2587`). İlk girişten sonra değiştirin.
> Demo işletme: kullanıcı adı `admin`, şifre `admin`.

## Dokploy / Docker

`Dockerfile` üretim için hazırdır. Kalıcı veri için **`/app/data`** dizinine bir **Persistent Volume** bağlayın. Aksi hâlde konteyner yeniden oluşturulduğunda SQLite dosyası silinir.

Dokploy uygulama ayarları:

- Build: Dockerfile
- Port: `3000`
- Volume: `/app/data`
- Ortam: `NODE_ENV=production`, `SESSION_SECRET=...`, `COOKIE_SECURE=1`

## Güvenlik notları

- Tüm veri sorguları oturumdaki `property_id` ile filtrelenir; istemciden gelen `userId` yok sayılır.
- Süper admin hariç, lisans süresi dolmuş hesaplarda veri API'leri `403` döner.
- İşletme askıya alındığında giriş ve veri erişimi engellenir.
