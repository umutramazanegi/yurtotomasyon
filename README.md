# Polimersoft Yurt & Apart Otomasyonu

Node.js (Express) + React (TypeScript / Vite) mimarisine sahip web tabanlı Yurt ve Apart Yönetim Otomasyonu.

---

## 🚀 Sunucuya Dağıtım (Deployment Guidelines for Dokploy / Coolify / Railway / VPS)

Bu proje **Node.js 20 (Express + Vite)** mimarisine sahiptir. Otomatik derleme araçlarının (Nixpacks, Railway, Dokploy) yanlış dil algılamasını engellemek için projeye **`nixpacks.toml`** ve **`Dockerfile`** eklenmiştir.

### 1. Dokploy / Coolify ile Dağıtım Adımları

1. **GitHub Reposunu Güncelleyin**:
   - Yapılan değişikliklerin (`Dockerfile`, `nixpacks.toml`, vb.) GitHub reposuna (`github.com/umutramazanegi/YurtOtomasyonu.git`) push edildiğinden emin olun.

2. **Dokploy / Coolify Ayarları**:
   - **Build Type (Derleme Tipi)**: `Dockerfile` olarak seçin.
   - **Port**: `3000`
   - **Environment Variables (Çevre Değişkenleri)**:
     - `NODE_ENV=production`
     - `PORT=3000`
     - `MSSQL_SERVER` (Eğer harici MSSQL veritabanı kullanıyorsanız)
     - `MSSQL_USER`
     - `MSSQL_PASSWORD`
     - `MSSQL_DATABASE`

3. **Yeniden Dağıt (Redeploy)** butonuna basın.

---

## 🛠️ Gelecekteki Projelerde Aynı Hatayı Yaşamamak İçin İstem (Prompt) Önerisi

Yapay zeka araçları ile yeni bir proje oluştururken veya GitHub'a aktarırken aşağıdaki prompt'u kullanarak doğrudan `nixpacks.toml` ve `Dockerfile` ürettirebilirsiniz:

```text
Bu proje Node.js (Express) ve React (Vite/TypeScript) mimarisindedir. Dokploy, Coolify veya Railway gibi sunucu dağıtım araçlarında Nixpacks'in yanlışlıkla C#/.NET veya farklı bir dil algılamasını engellemek için:
1. Proje kök dizinine Node.js 20 sağlayıcısını zorlayan bir `nixpacks.toml` oluştur.
2. Production kullanımı için çok aşamalı (multi-stage) bir `Dockerfile` ve `.dockerignore` dosyası oluştur.
3. Sunucu portunu 3000 olarak ayarla.
```

---

## 💻 Yerel Geliştirme (Local Development)

```bash
# Bağımlılıkları yükleyin
npm install

# Geliştirme sunucusunu başlatın
npm run dev

# Production derlemesi alın
npm run build

# Production sunucusunu çalıştırın
npm start
```
