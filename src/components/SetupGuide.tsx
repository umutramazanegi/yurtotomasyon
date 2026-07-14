import { useState } from 'react';
import { 
  Database, 
  Terminal, 
  Cpu, 
  FileCode, 
  CheckCircle, 
  Copy, 
  Package,
  Layers,
  HelpCircle,
  Monitor,
  Server,
  Settings
} from 'lucide-react';

export default function SetupGuide() {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const mssqlSchema = `-- =======================================================
-- HİSAR YURT OTOMASYONU - MSSQL DATABASE SCHEMA
-- =======================================================

CREATE DATABASE YurtOtomasyonDB;
GO

USE YurtOtomasyonDB;
GO

-- 1. Odalar Tablosu
CREATE TABLE Rooms (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    RoomNumber NVARCHAR(20) NOT NULL UNIQUE,
    Capacity INT NOT NULL,
    CurrentCount INT DEFAULT 0,
    Block NVARCHAR(5) NOT NULL,
    Floor INT NOT NULL,
    Price DECIMAL(18,2) NOT NULL,
    Status NVARCHAR(50) DEFAULT 'Mevcut'
);
GO

-- 2. Öğrenciler Tablosu
CREATE TABLE Students (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    TcNo NVARCHAR(11) NOT NULL UNIQUE,
    Name NVARCHAR(100) NOT NULL,
    Surname NVARCHAR(100) NOT NULL,
    Phone NVARCHAR(20) NOT NULL,
    Email NVARCHAR(100) NOT NULL,
    RoomNumber NVARCHAR(20) NOT NULL,
    GuardianName NVARCHAR(200) NOT NULL,
    GuardianPhone NVARCHAR(20) NOT NULL,
    Balance DECIMAL(18,2) DEFAULT 0,
    Status NVARCHAR(20) DEFAULT 'Aktif',
    CONSTRAINT FK_Students_Rooms FOREIGN KEY (RoomNumber) REFERENCES Rooms(RoomNumber)
);
GO

-- 3. Giriş/Çıkış Logları Tablosu
CREATE TABLE StudentLogs (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    StudentId INT NOT NULL,
    StudentName NVARCHAR(200) NOT NULL,
    Timestamp DATETIME DEFAULT GETDATE(),
    Type NVARCHAR(10) NOT NULL,
    Notes NVARCHAR(500) NULL,
    CONSTRAINT FK_Logs_Students FOREIGN KEY (StudentId) REFERENCES Students(Id) ON DELETE CASCADE
);
GO

-- 4. Ödemeler Tablosu
CREATE TABLE Payments (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    StudentId INT NOT NULL,
    StudentName NVARCHAR(200) NOT NULL,
    Amount DECIMAL(18,2) NOT NULL,
    Date DATETIME DEFAULT GETDATE(),
    Status NVARCHAR(50) NOT NULL,
    Month NVARCHAR(50) NOT NULL,
    CONSTRAINT FK_Payments_Students FOREIGN KEY (StudentId) REFERENCES Students(Id) ON DELETE CASCADE
);
GO

-- 5. Arızalar Tablosu
CREATE TABLE Issues (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    StudentId INT NOT NULL,
    StudentName NVARCHAR(200) NOT NULL,
    RoomNumber NVARCHAR(20) NOT NULL,
    Title NVARCHAR(200) NOT NULL,
    Description NVARCHAR(MAX) NOT NULL,
    Category NVARCHAR(100) NOT NULL,
    Status NVARCHAR(50) DEFAULT 'Yeni',
    Date DATETIME DEFAULT GETDATE(),
    Comment NVARCHAR(MAX) NULL,
    CONSTRAINT FK_Issues_Students FOREIGN KEY (StudentId) REFERENCES Students(Id) ON DELETE CASCADE
);
GO`;

  const electronMainJs = `// =======================================================
// main.js - Electron Ana Başlangıç Dosyası
// =======================================================
const { app, BrowserWindow } = require('electron');
const path = require('path');
const { exec } = require('child_process');

let mainWindow;
let serverProcess;

function startLocalServer() {
  // Uygulama içerisindeki Node.js Express server'ı başlatır
  const serverPath = path.join(__dirname, 'server.js');
  serverProcess = exec(\`node \${serverPath}\`, (err, stdout, stderr) => {
    if (err) {
      console.error('Lokal sunucu başlatılamadı:', err);
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    title: "Hisar Yurt Otomasyonu",
    icon: path.join(__dirname, 'dist/favicon.ico'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  // Üretim aşamasında derlenmiş React dosyalarını (dist/index.html) yükler
  mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', () => {
  // 1. Lokal veritabanı servis API'sini başlat
  startLocalServer();
  
  // 2. Arayüz penceresini oluştur
  setTimeout(createWindow, 1000); // Sunucunun ayağa kalkması için kısa gecikme
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (serverProcess) serverProcess.kill();
    app.quit();
  }
});`;

  const nodeExpressMssql = `// =======================================================
// server.js - Lokal Express API & MSSQL Bağlantı Sunucusu
// =======================================================
const express = require('express');
const cors = require('cors');
const sql = require('mssql');

const app = express();
app.use(cors());
app.use(express.json());

// SQL Server / MSSQL LocalDB Bağlantı Bilgileri
const dbConfig = {
  user: 'sa', // SQL kullanıcı adı
  password: 'SizinGucluSifreniz123', // SQL şifresi
  server: 'localhost', // MSSQL Server adresi (Örn: localhost veya .\\SQLEXPRESS)
  database: 'YurtOtomasyonDB',
  options: {
    encrypt: true, // Azure kullananlar için true
    trustServerCertificate: true // Lokal geliştirme için true
  }
};

// SQL Bağlantısını Başlat
sql.connect(dbConfig)
  .then(pool => {
    console.log('MSSQL Veritabanı Bağlantısı Başarılı!');
    
    // Örnek API Uç Noktası: Tüm Öğrencileri Getir
    app.get('/api/students', async (req, res) => {
      try {
        const result = await pool.request().query('SELECT * FROM Students');
        res.json(result.recordset);
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    });

    // Örnek API Uç Noktası: Yeni Öğrenci Ekle
    app.post('/api/students', async (req, res) => {
      const { tc, name, surname, phone, email, roomNo, guardian, guardianPhone, balance } = req.body;
      try {
        const result = await pool.request()
          .input('tc', sql.NVarChar(11), tc)
          .input('name', sql.NVarChar(100), name)
          .input('surname', sql.NVarChar(100), surname)
          .input('phone', sql.NVarChar(20), phone)
          .input('email', sql.NVarChar(100), email)
          .input('roomNo', sql.NVarChar(20), roomNo)
          .input('guardian', sql.NVarChar(200), guardian)
          .input('guardianPhone', sql.NVarChar(20), guardianPhone)
          .input('balance', sql.Decimal(18,2), balance)
          .query(\`INSERT INTO Students (TcNo, Name, Surname, Phone, Email, RoomNumber, GuardianName, GuardianPhone, Balance, Status) 
                  VALUES (@tc, @name, @surname, @phone, @email, @roomNo, @guardian, @guardianPhone, @balance, 'Aktif')\`);
        res.json({ success: true, message: 'Öğrenci MSSQL\\'e kaydedildi!' });
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    });

  })
  .catch(err => {
    console.error('MSSQL Bağlantı Hatası:', err);
  });

const PORT = 5000;
app.listen(PORT, () => {
  console.log(\`Lokal API Sunucusu port \${PORT} üzerinde çalışıyor.\`);
});`;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">React Web Projesini Masaüstüne Kurma & Paketleme Rehberi</h2>
          <p className="text-sm text-slate-500">Geliştirdiğimiz bu modern React arayüzünü Electron kullanarak Windows masaüstü uygulamasına (.exe) dönüştürme adımları.</p>
        </div>
      </div>

      {/* Soru-Cevap MDF Dosya Konumu */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3 text-indigo-900 font-bold font-sans text-base">
          <HelpCircle className="h-6 w-6 text-indigo-600 shrink-0 animate-bounce" />
          <span>Bu React Projesi Karşı Tarafın Masaüstünde Nasıl Çalışır?</span>
        </div>
        <div className="text-slate-700 text-sm leading-relaxed space-y-3">
          <p>
            Geliştirdiğimiz modern React web arayüzünü, karşı tarafın bilgisayarında internete ihtiyaç duymadan, tıpkı yerel bir masaüstü programı gibi çalıştırmak için <strong>Electron</strong> çerçevesini kullanırız. 
            Electron, projenizi derleyip bir <code>Setup.exe</code> kurulum dosyası haline getirir. Karşı taraf bu kuruluma tıkladığında uygulamanız masaüstüne kurulur ve doğrudan açılır.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
            <div className="bg-white/80 p-4 rounded-xl border border-indigo-50/60 space-y-1.5">
              <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block">1. Masaüstü Entegrasyonu (Electron)</span>
              <p className="text-xs text-slate-600">
                Uygulama arka planda gömülü bir tarayıcı (Chromium) penceresi başlatır ve sizin hazırladığınız React arayüzünü %100 yerel performansla ekrana getirir.
              </p>
            </div>
            <div className="bg-white/80 p-4 rounded-xl border border-indigo-50/60 space-y-1.5">
              <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block">2. Verilerin MSSQL'e Kaydedilmesi</span>
              <p className="text-xs text-slate-600">
                Uygulama paketine ekleyeceğimiz küçük bir lokal API sunucusu (Express), karşı tarafın bilgisayarındaki veya yerel ağdaki <strong>Microsoft SQL Server (MSSQL / LocalDB)</strong> veritabanına doğrudan bağlanarak verileri güvenle kaydeder.
              </p>
            </div>
          </div>
          <p className="text-xs text-indigo-600 font-semibold bg-indigo-100/50 p-2.5 rounded-lg border border-indigo-100/30">
            ℹ️ Bilgi: Canlı web önizlemesinde kullanıcı deneyimini bozmamak ve sunucu bağımlılığını sıfıra indirmek adına veriler tarayıcı üzerindeki LocalStorage veritabanında saklanır. Gerçek masaüstü sürümünde ise veriler doğrudan aşağıdaki MSSQL şemasına yazılır.
          </p>
        </div>
      </div>

      {/* 3 Step Card Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-lg flex flex-col justify-between">
          <div>
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl inline-block mb-4">
              <Monitor className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold">1. Electron Paketi</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Vite projesine <code>electron</code> paketini kurarak masaüstü uygulama penceresi tanımlanır. Kullanıcı projeyi açtığında bağımsız bir uygulama penceresi olarak başlatılır.
            </p>
          </div>
          <span className="text-[10px] font-mono font-semibold text-indigo-300 mt-4 block">Masaüstü Pencere Motoru</span>
        </div>

        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-lg flex flex-col justify-between">
          <div>
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl inline-block mb-4">
              <Server className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold">2. MSSQL Node Sunucusu</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Electron arka planında çalışacak Express sunucusu, popüler <code>mssql</code> kütüphanesi ile Microsoft SQL Server / LocalDB veritabanına istek atarak verileri kaydeder ve günceller.
            </p>
          </div>
          <span className="text-[10px] font-mono font-semibold text-indigo-300 mt-4 block">Yerel SQL Server API</span>
        </div>

        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-lg flex flex-col justify-between">
          <div>
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl inline-block mb-4">
              <Package className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold">3. Tek Tıkla Setup (.EXE)</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              <code>electron-builder</code> aracı sayesinde tek bir komutla uygulamanın tüm dosyaları, sunucusu ve React arayüzü paketlenerek bağımsız bir Windows Setup programı oluşturulur.
            </p>
          </div>
          <span className="text-[10px] font-mono font-semibold text-indigo-300 mt-4 block">Hazır Windows Kurulumu</span>
        </div>
      </div>

      {/* Detail Setup Steps (Wizards) */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
        <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
          <Layers className="h-5 w-5 text-indigo-500" />
          <h3 className="font-sans font-bold text-slate-900">Karşı Bilgisayar İçin Kurulum Dosyası (.exe) Hazırlama Adımları</h3>
        </div>

        <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
          {/* Step 1 */}
          <div className="flex items-start space-x-4">
            <div className="h-6 w-6 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center shrink-0 text-xs mt-0.5">1</div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Gerekli Paketlerin Yüklenmesi</h4>
              <p className="text-xs text-slate-500 mt-1">
                Kendi bilgisayarınızda terminali açın ve projeye Electron ile MSSQL kütüphanelerini kurun:
              </p>
              <div className="bg-slate-900 text-slate-200 p-3 rounded-lg font-mono text-xs mt-2 select-all cursor-pointer">
                npm install electron electron-builder mssql express cors --save-dev
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex items-start space-x-4">
            <div className="h-6 w-6 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center shrink-0 text-xs mt-0.5">2</div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Ana Yapılandırma Dosyalarını Ekleme</h4>
              <p className="text-xs text-slate-500 mt-1">
                Aşağıdaki kod kutularında bulunan <strong>main.js</strong> (Electron başlatıcı) ve <strong>server.js</strong> (MSSQL veritabanı API) dosyalarını projenizin ana dizinine kaydedin.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex items-start space-x-4">
            <div className="h-6 w-6 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center shrink-0 text-xs mt-0.5">3</div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">package.json Güncellemesi</h4>
              <p className="text-xs text-slate-500 mt-1">
                Projenizdeki <code>package.json</code> dosyasında "main" kısmını "main.js" yapın ve paketleme komutlarını scripts altına yerleştirin:
              </p>
              <pre className="bg-slate-900 text-slate-200 p-3 rounded-lg font-mono text-xs mt-2 max-h-[120px] overflow-auto">
{`"main": "main.js",
"scripts": {
  "dist": "npm run build && electron-builder"
}`}
              </pre>
            </div>
          </div>

          {/* Step 4 */}
          <div className="flex items-start space-x-4">
            <div className="h-6 w-6 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center shrink-0 text-xs mt-0.5">4</div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Tek Komutla Setup (.exe) Derleme ve Teslimat</h4>
              <p className="text-xs text-slate-500 mt-1">
                Tüm adımlar tamamlandığında terminalinizde şu komutu çalıştırın:
              </p>
              <div className="bg-slate-900 text-slate-200 p-3 rounded-lg font-mono text-xs mt-2 select-all cursor-pointer">
                npm run dist
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Bu işlem bittiğinde, projenizde <strong>dist/</strong> klasörü altında <code>Hisar_Yurt_Otomasyonu_Setup.exe</code> dosyası oluşacaktır. Bu tek dosyayı karşı tarafa gönderip kurmasını sağlayabilirsiniz. Kurulum tamamlandığında MSSQL entegrasyonuyla beraber masaüstünde bağımsız bir uygulama olarak çalışacaktır.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SQL Tab and C# Tab code previews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* SQL Schema Script Card */}
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-900 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <Database className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="font-sans font-bold text-slate-200 text-sm">Hedef Bilgisayar MSSQL Veritabanı Şeması</h3>
            </div>
            <button
              onClick={() => handleCopy(mssqlSchema, 'sql')}
              className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              {copiedText === 'sql' ? (
                <>
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Kodu Kopyala</span>
                </>
              )}
            </button>
          </div>

          <pre className="flex-1 font-mono text-[10px] text-slate-400 overflow-auto bg-slate-950/40 p-4 rounded-xl leading-relaxed max-h-[350px] border border-slate-900">
            <code>{mssqlSchema}</code>
          </pre>
        </div>

        {/* Electron Main JS Code */}
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-900 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <Monitor className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="font-sans font-bold text-slate-200 text-sm">main.js (Electron Masaüstü Başlatıcı)</h3>
            </div>
            <button
              onClick={() => handleCopy(electronMainJs, 'electron')}
              className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              {copiedText === 'electron' ? (
                <>
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Kodu Kopyala</span>
                </>
              )}
            </button>
          </div>

          <pre className="flex-1 font-mono text-[10px] text-slate-400 overflow-auto bg-slate-950/40 p-4 rounded-xl leading-relaxed max-h-[350px] border border-slate-900">
            <code>{electronMainJs}</code>
          </pre>
        </div>

        {/* Node Express MSSQL Code Card */}
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-900 flex flex-col lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <Server className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="font-sans font-bold text-slate-200 text-sm">server.js (Node.js & MSSQL Lokal Sunucu API)</h3>
            </div>
            <button
              onClick={() => handleCopy(nodeExpressMssql, 'nodeExpress')}
              className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              {copiedText === 'nodeExpress' ? (
                <>
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Kodu Kopyala</span>
                </>
              )}
            </button>
          </div>

          <pre className="flex-1 font-mono text-[10px] text-slate-400 overflow-auto bg-slate-950/40 p-4 rounded-xl leading-relaxed max-h-[350px] border border-slate-900">
            <code>{nodeExpressMssql}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
