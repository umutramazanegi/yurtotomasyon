import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import sql from 'mssql';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const dbConfig = {
  user: 'apart_user',
  password: 'Matematik.1',
  database: 'apart',
  server: '213.142.148.209',
  port: 1433,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  },
  options: {
    encrypt: true, // for azure
    trustServerCertificate: true // change to true for local dev / self-signed certs
  }
};

async function initDB() {
  try {
    const pool = await sql.connect(dbConfig);
    console.log("Connected to MSSQL Database.");

    // Create Students table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Students' and xtype='U')
      CREATE TABLE Students (
        id VARCHAR(50) PRIMARY KEY,
        tcNo VARCHAR(11),
        name NVARCHAR(100),
        surname NVARCHAR(100),
        phone VARCHAR(20),
        email VARCHAR(100),
        roomNumber VARCHAR(20),
        registrationDate VARCHAR(50),
        bloodType VARCHAR(10),
        parentName NVARCHAR(100),
        parentPhone VARCHAR(20),
        status VARCHAR(20),
        balance FLOAT,
        university NVARCHAR(200),
        department NVARCHAR(200),
        healthNotes NVARCHAR(MAX),
        address NVARCHAR(MAX)
      )
    `);

    // Create Rooms table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Rooms' and xtype='U')
      CREATE TABLE Rooms (
        id VARCHAR(50) PRIMARY KEY,
        roomNumber VARCHAR(20),
        capacity INT,
        currentCount INT,
        block VARCHAR(50),
        floor INT,
        price FLOAT,
        priceType NVARCHAR(50),
        status NVARCHAR(50)
      )
    `);

    // Create Payments table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Payments' and xtype='U')
      CREATE TABLE Payments (
        id VARCHAR(50) PRIMARY KEY,
        studentId VARCHAR(50),
        studentName NVARCHAR(200),
        amount FLOAT,
        date VARCHAR(50),
        status NVARCHAR(50),
        month NVARCHAR(50)
      )
    `);

    // Create Expenses table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Expenses' and xtype='U')
      CREATE TABLE Expenses (
        id VARCHAR(50) PRIMARY KEY,
        category NVARCHAR(100),
        title NVARCHAR(200),
        amount FLOAT,
        date VARCHAR(50),
        notes NVARCHAR(MAX)
      )
    `);

    // Create Issues table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Issues' and xtype='U')
      CREATE TABLE Issues (
        id VARCHAR(50) PRIMARY KEY,
        title NVARCHAR(200),
        description NVARCHAR(MAX),
        roomNumber VARCHAR(20),
        reportedBy NVARCHAR(100),
        date VARCHAR(50),
        status NVARCHAR(50),
        priority NVARCHAR(50)
      )
    `);

    // Create Users table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' and xtype='U')
      CREATE TABLE Users (
        id VARCHAR(50) PRIMARY KEY,
        username NVARCHAR(100),
        fullName NVARCHAR(200),
        role NVARCHAR(50),
        createdAt VARCHAR(50),
        storageQuotaMB INT NULL,
        licenseExpiresAt VARCHAR(50) NULL,
        password NVARCHAR(200) NULL
      )
    `);

    // Ensure columns exist on Users table if created earlier
    try {
      await pool.request().query(`
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'storageQuotaMB')
        ALTER TABLE Users ADD storageQuotaMB INT NULL;
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'licenseExpiresAt')
        ALTER TABLE Users ADD licenseExpiresAt VARCHAR(50) NULL;
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'password')
        ALTER TABLE Users ADD password NVARCHAR(200) NULL;
      `);
    } catch (e) {
      // Column alter fallback
    }

    // Create Settings table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Settings' and xtype='U')
      CREATE TABLE Settings (
        keyName VARCHAR(100) PRIMARY KEY,
        value NVARCHAR(MAX)
      )
    `);

    // Create MealMenu table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='MealMenu' and xtype='U')
      CREATE TABLE MealMenu (
        id VARCHAR(50) PRIMARY KEY,
        date VARCHAR(50),
        dayName NVARCHAR(100),
        soup NVARCHAR(200),
        mainCourse NVARCHAR(200),
        sideDish NVARCHAR(200),
        dessertOrFruit NVARCHAR(200),
        active BIT
      )
    `);

    // Ensure columns exist on MealMenu
    try {
      await pool.request().query(`
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('MealMenu') AND name = 'dayName')
        ALTER TABLE MealMenu ADD dayName NVARCHAR(100) NULL;
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('MealMenu') AND name = 'soup')
        ALTER TABLE MealMenu ADD soup NVARCHAR(200) NULL;
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('MealMenu') AND name = 'mainCourse')
        ALTER TABLE MealMenu ADD mainCourse NVARCHAR(200) NULL;
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('MealMenu') AND name = 'sideDish')
        ALTER TABLE MealMenu ADD sideDish NVARCHAR(200) NULL;
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('MealMenu') AND name = 'dessertOrFruit')
        ALTER TABLE MealMenu ADD dessertOrFruit NVARCHAR(200) NULL;
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('MealMenu') AND name = 'active')
        ALTER TABLE MealMenu ADD active BIT NULL;
      `);
    } catch (e) {
      // Column alter fallback
    }

    // Seed default 7-day meal menu if empty
    try {
      const cntRes = await pool.request().query('SELECT COUNT(*) as cnt FROM MealMenu');
      if (cntRes.recordset[0]?.cnt === 0) {
        const initialMenu = [
          { id: 'm1', date: 'Pazartesi', dayName: 'Pazartesi', soup: 'Mercimek Çorbası', mainCourse: 'İzmir Köfte', sideDish: 'Pirinç Pilavı', dessertOrFruit: 'Kemalpaşa Tatlısı', active: 1 },
          { id: 'm2', date: 'Salı', dayName: 'Salı', soup: 'Ezogelin Çorbası', mainCourse: 'Tavuk Sote', sideDish: 'Bulgur Pilavı', dessertOrFruit: 'Mevsim Meyvesi', active: 1 },
          { id: 'm3', date: 'Çarşamba', dayName: 'Çarşamba', soup: 'Yayla Çorbası', mainCourse: 'Kuru Fasulye', sideDish: 'Pirinç Pilavı', dessertOrFruit: 'Cacık', active: 1 },
          { id: 'm4', date: 'Perşembe', dayName: 'Perşembe', soup: 'Domates Çorbası', mainCourse: 'Fırın Makarna', sideDish: 'Mevsim Salata', dessertOrFruit: 'Sütlaç', active: 1 },
          { id: 'm5', date: 'Cuma', dayName: 'Cuma', soup: 'Tarhana Çorbası', mainCourse: 'Tas Kebabı', sideDish: 'Arpa Şehriye Pilavı', dessertOrFruit: 'Revani', active: 1 },
          { id: 'm6', date: 'Cumartesi', dayName: 'Cumartesi', soup: 'Şehriye Çorbası', mainCourse: 'Tavuk Şinitzel', sideDish: 'Patates Püresi', dessertOrFruit: 'Puding', active: 1 },
          { id: 'm7', date: 'Pazar', dayName: 'Pazar', soup: 'Brokoli Çorbası', mainCourse: 'Sebzeli Güveç', sideDish: 'Bulgur Pilavı', dessertOrFruit: 'Mevsim Meyvesi', active: 1 }
        ];
        for (const item of initialMenu) {
          await pool.request().query(`
            INSERT INTO MealMenu (id, date, dayName, soup, mainCourse, sideDish, dessertOrFruit, active)
            VALUES ('${item.id}', N'${item.date}', N'${item.dayName}', N'${item.soup}', N'${item.mainCourse}', N'${item.sideDish}', N'${item.dessertOrFruit}', ${item.active})
          `);
        }
      }
    } catch (e) {
      // Seed fallback
    }

    // Create MealLogs table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='MealLogs' and xtype='U')
      CREATE TABLE MealLogs (
        id VARCHAR(50) PRIMARY KEY,
        studentId VARCHAR(50),
        studentName NVARCHAR(200),
        time VARCHAR(50),
        type NVARCHAR(50),
        date VARCHAR(50)
      )
    `);

    // Create StudentLogs table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='StudentLogs' and xtype='U')
      CREATE TABLE StudentLogs (
        id VARCHAR(50) PRIMARY KEY,
        studentId VARCHAR(50),
        studentName NVARCHAR(200),
        type NVARCHAR(50),
        time VARCHAR(50),
        date VARCHAR(50),
        isLate BIT,
        note NVARCHAR(MAX)
      )
    `);

    // Ensure userId column exists on all data tables for multi-tenant user isolation
    const tablesForUserIsolation = ['Students', 'Rooms', 'Payments', 'Expenses', 'Issues', 'MealMenu', 'MealLogs', 'StudentLogs'];
    for (const tbl of tablesForUserIsolation) {
      try {
        await pool.request().query(`
          IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('${tbl}') AND name = 'userId')
          ALTER TABLE ${tbl} ADD userId VARCHAR(50) NULL;
        `);
      } catch (e) {
        // Ignore
      }
    }

    // Auto-seed default Users ONLY if Users table is completely empty
    try {
      const uCnt = await pool.request().query('SELECT COUNT(*) as cnt FROM Users');
      if (uCnt.recordset[0]?.cnt === 0) {
        const defaultUsers = [
          { id: 'u1', username: 'admin', fullName: 'Sistem Yöneticisi', role: 'Admin', createdAt: '2026-07-01', storageQuotaMB: 0, licenseExpiresAt: null, password: 'admin' },
          { id: 'personel', username: 'personel', fullName: 'Resepsiyon Personeli', role: 'Personel', createdAt: '2026-07-01', storageQuotaMB: 50, licenseExpiresAt: '2027-07-14', password: '123' },
          { id: 'baa', username: 'baa', fullName: 'BAA Yurt Yöneticisi', role: 'Personel', createdAt: '2026-07-01', storageQuotaMB: 50, licenseExpiresAt: '2027-07-14', password: '123' }
        ];
        for (const u of defaultUsers) {
          const exp = u.licenseExpiresAt ? `'${u.licenseExpiresAt}'` : 'NULL';
          await pool.request().query(`
            INSERT INTO Users (id, username, fullName, role, createdAt, storageQuotaMB, licenseExpiresAt, password)
            VALUES ('${u.id}', '${u.username}', N'${u.fullName}', '${u.role}', '${u.createdAt}', ${u.storageQuotaMB}, ${exp}, '${u.password}')
          `);
        }
      }
    } catch (e) {
      console.error("User seeding failed:", e);
    }

    // Auto-seed Students if empty
    try {
      const cntRes = await pool.request().query('SELECT COUNT(*) as cnt FROM Students');
      if (cntRes.recordset[0]?.cnt === 0) {
        const initialStudents = [
          { id: 's1', tcNo: '12345678901', name: 'Ahmet', surname: 'Yılmaz', phone: '0532 111 2233', email: 'ahmet.yilmaz@yurt.edu.tr', roomNumber: '101', parentName: 'Mehmet Yılmaz', parentPhone: '0532 111 2234', balance: 0, status: 'Aktif', registrationDate: '2026-07-01' },
          { id: 's2', tcNo: '98765432109', name: 'Burak', surname: 'Şahin', phone: '0544 222 3344', email: 'burak.sahin@yurt.edu.tr', roomNumber: '101', parentName: 'Ali Şahin', parentPhone: '0544 222 3345', balance: 1250, status: 'Aktif', registrationDate: '2026-07-01' },
          { id: 's3', tcNo: '45612378923', name: 'Can', surname: 'Öztürk', phone: '0555 333 4455', email: 'can.ozturk@yurt.edu.tr', roomNumber: '102', parentName: 'Fatma Öztürk', parentPhone: '0555 333 4456', balance: -2500, status: 'Aktif', registrationDate: '2026-07-01' },
          { id: 's4', tcNo: '78945612387', name: 'Emre', surname: 'Kılıç', phone: '0533 444 5566', email: 'emre.kilic@yurt.edu.tr', roomNumber: '204', parentName: 'Hüseyin Kılıç', parentPhone: '0533 444 5567', balance: 0, status: 'Aktif', registrationDate: '2026-07-01' },
          { id: 's5', tcNo: '32165498754', name: 'Mert', surname: 'Demir', phone: '0542 555 6677', email: 'mert.demir@yurt.edu.tr', roomNumber: '302', parentName: 'Ayşe Demir', parentPhone: '0542 555 6678', balance: -1500, status: 'Aktif', registrationDate: '2026-07-01' }
        ];
        for (const s of initialStudents) {
          await pool.request().query(`
            INSERT INTO Students (id, tcNo, name, surname, phone, email, roomNumber, registrationDate, parentName, parentPhone, balance, status)
            VALUES ('${s.id}', '${s.tcNo}', N'${s.name}', N'${s.surname}', '${s.phone}', '${s.email}', '${s.roomNumber}', '${s.registrationDate}', N'${s.parentName}', '${s.parentPhone}', ${s.balance}, '${s.status}')
          `);
        }
      }
    } catch (e) {
      console.error("Student seed failed:", e);
    }

    // Auto-seed Rooms if empty
    try {
      const cntRes = await pool.request().query('SELECT COUNT(*) as cnt FROM Rooms');
      if (cntRes.recordset[0]?.cnt === 0) {
        const initialRooms = [
          { id: 'r1', roomNumber: '101', capacity: 4, currentCount: 2, block: 'A', floor: 1, price: 4500, priceType: 'Aylık', status: 'Mevcut' },
          { id: 'r2', roomNumber: '102', capacity: 4, currentCount: 1, block: 'A', floor: 1, price: 150, priceType: 'Günlük', status: 'Mevcut' },
          { id: 'r3', roomNumber: '103', capacity: 2, currentCount: 0, block: 'A', floor: 1, price: 24000, priceType: '6 Aylık', status: 'Bakımda' },
          { id: 'r4', roomNumber: '201', capacity: 2, currentCount: 0, block: 'A', floor: 2, price: 6000, priceType: 'Aylık', status: 'Mevcut' },
          { id: 'r5', roomNumber: '204', capacity: 3, currentCount: 1, block: 'A', floor: 2, price: 27000, priceType: '6 Aylık', status: 'Mevcut' },
          { id: 'r6', roomNumber: '301', capacity: 1, currentCount: 1, block: 'B', floor: 3, price: 8000, priceType: 'Aylık', status: 'Dolu' },
          { id: 'r7', roomNumber: '302', capacity: 2, currentCount: 1, block: 'B', floor: 3, price: 200, priceType: 'Günlük', status: 'Mevcut' }
        ];
        for (const r of initialRooms) {
          await pool.request().query(`
            INSERT INTO Rooms (id, roomNumber, capacity, currentCount, block, floor, price, priceType, status)
            VALUES ('${r.id}', '${r.roomNumber}', ${r.capacity}, ${r.currentCount}, '${r.block}', ${r.floor}, ${r.price}, N'${r.priceType}', N'${r.status}')
          `);
        }
      }
    } catch (e) {
      console.error("Room seed failed:", e);
    }

    console.log("Database tables initialized.");
  } catch (err) {
    console.error("Database initialization failed: ", err);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Güvenlik: HTTP header tabanlı koruma
  app.use(helmet({
    contentSecurityPolicy: false, // UI testlerinde sorun çıkmaması için
  }));

  // Güvenlik: Rate limiting
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 dakika
    max: 1000, // IP başına max 1000 istek
    message: 'Too many requests from this IP, please try again after 15 minutes',
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/', apiLimiter);

  app.use(express.json({ limit: '50mb' }));
  app.use(express.text({ limit: '50mb' }));

  // Initialize DB
  await initDB();

  // ----- API Routes -----

  // Students
  app.get('/api/students', async (req, res) => {
    try {
      const { userId } = req.query;
      let result;
      if (userId && userId !== 'ALL') {
        const reqSql = new sql.Request();
        reqSql.input('userId', sql.VarChar, String(userId));
        result = await reqSql.query("SELECT * FROM Students WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
      } else {
        result = await sql.query('SELECT * FROM Students');
      }
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/students', async (req, res) => {
    try {
      const s = req.body;
      await sql.query`
        INSERT INTO Students (id, tcNo, name, surname, phone, email, roomNumber, registrationDate, bloodType, parentName, parentPhone, status, balance, university, department, healthNotes, address, userId)
        VALUES (${s.id}, ${s.tcNo}, ${s.name}, ${s.surname}, ${s.phone}, ${s.email}, ${s.roomNumber}, ${s.registrationDate}, ${s.bloodType}, ${s.parentName}, ${s.parentPhone}, ${s.status}, ${s.balance}, ${s.university}, ${s.department}, ${s.healthNotes}, ${s.address}, ${s.userId || null})
      `;
      res.json(s);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/students/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const s = req.body;
      await sql.query`
        UPDATE Students SET 
          tcNo = ${s.tcNo}, name = ${s.name}, surname = ${s.surname}, phone = ${s.phone}, email = ${s.email},
          roomNumber = ${s.roomNumber}, registrationDate = ${s.registrationDate}, bloodType = ${s.bloodType},
          parentName = ${s.parentName}, parentPhone = ${s.parentPhone}, status = ${s.status}, balance = ${s.balance},
          university = ${s.university}, department = ${s.department}, healthNotes = ${s.healthNotes}, address = ${s.address},
          userId = COALESCE(${s.userId || null}, userId)
        WHERE id = ${id}
      `;
      res.json(s);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/students/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await sql.query`DELETE FROM Students WHERE id = ${id}`;
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Rooms
  app.get('/api/rooms', async (req, res) => {
    try {
      const { userId } = req.query;
      let result;
      if (userId && userId !== 'ALL') {
        const reqSql = new sql.Request();
        reqSql.input('userId', sql.VarChar, String(userId));
        result = await reqSql.query("SELECT * FROM Rooms WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
      } else {
        result = await sql.query('SELECT * FROM Rooms');
      }
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/rooms', async (req, res) => {
    try {
      const r = req.body;
      await sql.query`
        INSERT INTO Rooms (id, roomNumber, capacity, currentCount, block, floor, price, priceType, status, userId)
        VALUES (${r.id}, ${r.roomNumber}, ${r.capacity}, ${r.currentCount}, ${r.block}, ${r.floor}, ${r.price}, ${r.priceType}, ${r.status}, ${r.userId || null})
      `;
      res.json(r);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/rooms/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const r = req.body;
      await sql.query`
        UPDATE Rooms SET
          roomNumber = ${r.roomNumber}, capacity = ${r.capacity}, currentCount = ${r.currentCount},
          block = ${r.block}, floor = ${r.floor}, price = ${r.price}, priceType = ${r.priceType}, status = ${r.status},
          userId = COALESCE(${r.userId || null}, userId)
        WHERE id = ${id}
      `;
      res.json(r);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/rooms/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await sql.query`DELETE FROM Rooms WHERE id = ${id}`;
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Payments
  app.get('/api/payments', async (req, res) => {
    try {
      const { userId } = req.query;
      let result;
      if (userId && userId !== 'ALL') {
        const reqSql = new sql.Request();
        reqSql.input('userId', sql.VarChar, String(userId));
        result = await reqSql.query("SELECT * FROM Payments WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
      } else {
        result = await sql.query('SELECT * FROM Payments');
      }
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/payments', async (req, res) => {
    try {
      const p = req.body;
      await sql.query`
        INSERT INTO Payments (id, studentId, studentName, amount, date, status, month, userId)
        VALUES (${p.id}, ${p.studentId}, ${p.studentName}, ${p.amount}, ${p.date}, ${p.status}, ${p.month}, ${p.userId || null})
      `;
      res.json(p);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/payments/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const p = req.body;
      await sql.query`
        UPDATE Payments SET
          status = ${p.status}, date = ${p.date},
          userId = COALESCE(${p.userId || null}, userId)
        WHERE id = ${id}
      `;
      res.json(p);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/payments/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await sql.query`DELETE FROM Payments WHERE id = ${id}`;
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Expenses
  app.get('/api/expenses', async (req, res) => {
    try {
      const { userId } = req.query;
      let result;
      if (userId && userId !== 'ALL') {
        const reqSql = new sql.Request();
        reqSql.input('userId', sql.VarChar, String(userId));
        result = await reqSql.query("SELECT * FROM Expenses WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
      } else {
        result = await sql.query('SELECT * FROM Expenses');
      }
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/expenses', async (req, res) => {
    try {
      const e = req.body;
      await sql.query`
        INSERT INTO Expenses (id, category, title, amount, date, notes, userId)
        VALUES (${e.id}, ${e.category}, ${e.title}, ${e.amount}, ${e.date}, ${e.notes}, ${e.userId || null})
      `;
      res.json(e);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/expenses/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await sql.query`DELETE FROM Expenses WHERE id = ${id}`;
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Issues
  app.get('/api/issues', async (req, res) => {
    try {
      const { userId } = req.query;
      let result;
      if (userId && userId !== 'ALL') {
        const reqSql = new sql.Request();
        reqSql.input('userId', sql.VarChar, String(userId));
        result = await reqSql.query("SELECT * FROM Issues WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
      } else {
        result = await sql.query('SELECT * FROM Issues');
      }
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/issues', async (req, res) => {
    try {
      const i = req.body;
      await sql.query`
        INSERT INTO Issues (id, title, description, roomNumber, reportedBy, date, status, priority, userId)
        VALUES (${i.id}, ${i.title}, ${i.description}, ${i.roomNumber}, ${i.reportedBy}, ${i.date}, ${i.status}, ${i.priority}, ${i.userId || null})
      `;
      res.json(i);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/issues/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const i = req.body;
      await sql.query`
        UPDATE Issues SET status = ${i.status} WHERE id = ${id}
      `;
      res.json(i);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/issues/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await sql.query`DELETE FROM Issues WHERE id = ${id}`;
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // MealMenu
  app.get('/api/meal-menu', async (req, res) => {
    try {
      const { userId } = req.query;
      let result;
      if (userId && userId !== 'ALL') {
        const reqSql = new sql.Request();
        reqSql.input('userId', sql.VarChar, String(userId));
        result = await reqSql.query("SELECT * FROM MealMenu WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
        
        // Auto seed menu for new user if empty
        if (result.recordset.length === 0) {
          const initialMenu = [
            { date: 'Pazartesi', dayName: 'Pazartesi', soup: 'Mercimek Çorbası', mainCourse: 'İzmir Köfte', sideDish: 'Pirinç Pilavı', dessertOrFruit: 'Kemalpaşa Tatlısı' },
            { date: 'Salı', dayName: 'Salı', soup: 'Ezogelin Çorbası', mainCourse: 'Tavuk Sote', sideDish: 'Bulgur Pilavı', dessertOrFruit: 'Mevsim Meyvesi' },
            { date: 'Çarşamba', dayName: 'Çarşamba', soup: 'Yayla Çorbası', mainCourse: 'Kuru Fasulye', sideDish: 'Pirinç Pilavı', dessertOrFruit: 'Cacık' },
            { date: 'Perşembe', dayName: 'Perşembe', soup: 'Domates Çorbası', mainCourse: 'Fırın Makarna', sideDish: 'Mevsim Salata', dessertOrFruit: 'Sütlaç' },
            { date: 'Cuma', dayName: 'Cuma', soup: 'Tarhana Çorbası', mainCourse: 'Tas Kebabı', sideDish: 'Arpa Şehriye Pilavı', dessertOrFruit: 'Revani' },
            { date: 'Cumartesi', dayName: 'Cumartesi', soup: 'Şehriye Çorbası', mainCourse: 'Tavuk Şinitzel', sideDish: 'Patates Püresi', dessertOrFruit: 'Puding' },
            { date: 'Pazar', dayName: 'Pazar', soup: 'Brokoli Çorbası', mainCourse: 'Sebzeli Güveç', sideDish: 'Bulgur Pilavı', dessertOrFruit: 'Mevsim Meyvesi' }
          ];
          for (let idx = 0; idx < initialMenu.length; idx++) {
            const item = initialMenu[idx];
            const mId = `m_${idx+1}_${userId}`;
            await sql.query`
              INSERT INTO MealMenu (id, date, dayName, soup, mainCourse, sideDish, dessertOrFruit, active, userId)
              VALUES (${mId}, ${item.date}, ${item.dayName}, ${item.soup}, ${item.mainCourse}, ${item.sideDish}, ${item.dessertOrFruit}, 1, ${String(userId)})
            `;
          }
          const reqSql2 = new sql.Request();
          reqSql2.input('userId', sql.VarChar, String(userId));
          result = await reqSql2.query("SELECT * FROM MealMenu WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
        }
      } else {
        result = await sql.query('SELECT * FROM MealMenu');
      }

      const items = result.recordset.map((r: any) => ({
        id: r.id,
        userId: r.userId,
        date: r.date || '',
        dayName: r.dayName || r.date || '',
        soup: r.soup || '',
        mainCourse: r.mainCourse || '',
        sideDish: r.sideDish || '',
        dessertOrFruit: r.dessertOrFruit || '',
        active: r.active === 1 || r.active === true || r.active === null || r.active === undefined
      }));
      res.json(items);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/meal-menu', async (req, res) => {
    try {
      const m = req.body;
      const active = m.active !== false ? 1 : 0;
      await sql.query`
        INSERT INTO MealMenu (id, date, dayName, soup, mainCourse, sideDish, dessertOrFruit, active, userId)
        VALUES (${m.id}, ${m.date || ''}, ${m.dayName || ''}, ${m.soup || ''}, ${m.mainCourse || ''}, ${m.sideDish || ''}, ${m.dessertOrFruit || ''}, ${active}, ${m.userId || null})
      `;
      res.json(m);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });
  
  app.put('/api/meal-menu/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const m = req.body;
      const active = m.active !== false ? 1 : 0;

      // Check if record exists; if not, INSERT
      const check = await sql.query`SELECT id FROM MealMenu WHERE id = ${id}`;
      if (check.recordset.length === 0) {
        await sql.query`
          INSERT INTO MealMenu (id, date, dayName, soup, mainCourse, sideDish, dessertOrFruit, active, userId)
          VALUES (${id}, ${m.date || ''}, ${m.dayName || ''}, ${m.soup || ''}, ${m.mainCourse || ''}, ${m.sideDish || ''}, ${m.dessertOrFruit || ''}, ${active}, ${m.userId || null})
        `;
      } else {
        await sql.query`
          UPDATE MealMenu 
          SET date = ${m.date || ''}, 
              dayName = ${m.dayName || ''}, 
              soup = ${m.soup || ''}, 
              mainCourse = ${m.mainCourse || ''}, 
              sideDish = ${m.sideDish || ''}, 
              dessertOrFruit = ${m.dessertOrFruit || ''}, 
              active = ${active},
              userId = COALESCE(${m.userId || null}, userId)
          WHERE id = ${id}
        `;
      }
      res.json(m);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // MealLogs
  app.get('/api/meal-logs', async (req, res) => {
    try {
      const { userId } = req.query;
      let result;
      if (userId && userId !== 'ALL') {
        const reqSql = new sql.Request();
        reqSql.input('userId', sql.VarChar, String(userId));
        result = await reqSql.query("SELECT * FROM MealLogs WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
      } else {
        result = await sql.query('SELECT * FROM MealLogs');
      }
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/meal-logs', async (req, res) => {
    try {
      const m = req.body;
      await sql.query`
        INSERT INTO MealLogs (id, studentId, studentName, time, type, date, userId)
        VALUES (${m.id}, ${m.studentId}, ${m.studentName}, ${m.time}, ${m.type}, ${m.date}, ${m.userId || null})
      `;
      res.json(m);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // StudentLogs
  app.get('/api/student-logs', async (req, res) => {
    try {
      const { userId } = req.query;
      let result;
      if (userId && userId !== 'ALL') {
        const reqSql = new sql.Request();
        reqSql.input('userId', sql.VarChar, String(userId));
        result = await reqSql.query("SELECT * FROM StudentLogs WHERE userId = @userId OR userId IS NULL OR @userId = 'u1'");
      } else {
        result = await sql.query('SELECT * FROM StudentLogs');
      }
      res.json(result.recordset.map((r: any) => ({
        ...r,
        isLate: r.isLate === 1 || r.isLate === true
      })));
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/student-logs', async (req, res) => {
    try {
      const m = req.body;
      const isLate = m.isLate ? 1 : 0;
      await sql.query`
        INSERT INTO StudentLogs (id, studentId, studentName, type, time, date, isLate, note, userId)
        VALUES (${m.id}, ${m.studentId}, ${m.studentName}, ${m.type}, ${m.time}, ${m.date}, ${isLate}, ${m.note}, ${m.userId || null})
      `;
      res.json(m);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Users
  app.get('/api/users', async (req, res) => {
    try {
      const result = await sql.query('SELECT * FROM Users');
      const list = (result.recordset || []).map((u: any) => ({
        ...u,
        password: u.password || (u.username?.toLowerCase() === 'admin' ? 'admin' : '123')
      }));
      res.json(list);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/users', async (req, res) => {
    try {
      const u = req.body;
      const quota = u.storageQuotaMB || 0;
      const exp = u.licenseExpiresAt || null;
      const pass = u.password || (u.username?.toLowerCase() === 'admin' ? 'admin' : '123');
      await sql.query`
        INSERT INTO Users (id, username, fullName, role, createdAt, storageQuotaMB, licenseExpiresAt, password)
        VALUES (${u.id}, ${u.username}, ${u.fullName}, ${u.role}, ${u.createdAt}, ${quota}, ${exp}, ${pass})
      `;
      res.json({ ...u, password: pass });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/users/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const u = req.body;
      const quota = u.storageQuotaMB !== undefined ? u.storageQuotaMB : 0;
      const exp = u.licenseExpiresAt !== undefined ? u.licenseExpiresAt : null;
      if (u.password) {
        await sql.query`
          UPDATE Users SET username = ${u.username}, fullName = ${u.fullName}, role = ${u.role}, storageQuotaMB = ${quota}, licenseExpiresAt = ${exp}, password = ${u.password} WHERE id = ${id}
        `;
      } else {
        await sql.query`
          UPDATE Users SET username = ${u.username}, fullName = ${u.fullName}, role = ${u.role}, storageQuotaMB = ${quota}, licenseExpiresAt = ${exp} WHERE id = ${id}
        `;
      }
      res.json(u);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/users/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await sql.query`DELETE FROM Users WHERE id = ${id}`;
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Database & User Storage Statistics
  app.get('/api/database-stats', async (req, res) => {
    try {
      const tableQuery = `
        SELECT 
            t.name AS tableName,
            p.rows AS rowCount,
            ISNULL(SUM(a.total_pages) * 8, 0) AS sizeKB
        FROM sys.tables t
        INNER JOIN sys.indexes i ON t.OBJECT_ID = i.object_id
        INNER JOIN sys.partitions p ON i.object_id = p.object_id AND i.index_id = p.index_id
        INNER JOIN sys.allocation_units a ON p.partition_id = a.container_id
        WHERE t.is_ms_shipped = 0 AND i.OBJECT_ID > 255
        GROUP BY t.name, p.rows
      `;
      let tableRows: any[] = [];
      try {
        const tableRes = await sql.query(tableQuery);
        tableRows = tableRes.recordset || [];
      } catch (err) {
        // Fallback
      }

      const tableNames = ['Students', 'Rooms', 'Payments', 'Expenses', 'Issues', 'MealMenu', 'MealLogs', 'StudentLogs', 'Users', 'Settings'];
      
      const tablesStat: any[] = [];
      let totalKB = 0;

      for (const name of tableNames) {
        const found = tableRows.find((r: any) => r.tableName?.toLowerCase() === name.toLowerCase());
        let count = found ? parseInt(found.rowCount || 0, 10) : 0;
        
        if (!found || count === 0) {
          try {
            const cntRes = await sql.query(`SELECT COUNT(*) as cnt FROM ${name}`);
            count = cntRes.recordset[0]?.cnt || 0;
          } catch (e) { count = 0; }
        }

        let kb = found ? parseFloat(found.sizeKB || 0) : 0;
        if (kb === 0 && count > 0) {
          kb = Math.max(8, Math.round(count * 0.75));
        }

        const mb = parseFloat((kb / 1024).toFixed(3));
        tablesStat.push({
          tableName: name,
          rowCount: count,
          sizeKB: kb,
          sizeMB: mb
        });
        totalKB += kb;
      }

      // Ensure minimum baseline MB for empty/new DB so it displays properly
      if (totalKB === 0) totalKB = 64; 

      const totalMB = parseFloat((totalKB / 1024).toFixed(3));

      const usersRes = await sql.query('SELECT * FROM Users');
      const userList = usersRes.recordset || [];

      const userStats = await Promise.all(userList.map(async (u: any) => {
        const quotaMB = u.storageQuotaMB || 0;
        let userRecordCount = 0;
        for (const name of ['Students', 'Rooms', 'Payments', 'Expenses', 'Issues', 'MealMenu', 'MealLogs', 'StudentLogs']) {
          try {
            const reqSql = new sql.Request();
            reqSql.input('uid', sql.VarChar, String(u.id));
            const cRes = await reqSql.query(`SELECT COUNT(*) as cnt FROM ${name} WHERE userId = @uid OR (userId IS NULL AND @uid = 'u1') OR (userId IS NULL AND @uid = 'personel')`);
            userRecordCount += cRes.recordset[0]?.cnt || 0;
          } catch (e) {
            // ignore
          }
        }

        const usedKB = Math.max(16, parseFloat((userRecordCount * 1.5).toFixed(2)));
        const usedMB = parseFloat((usedKB / 1024).toFixed(3));
        let percentage = 0;
        if (quotaMB > 0) {
          percentage = Math.min(100, Math.round((usedMB / quotaMB) * 100));
        }

        return {
          userId: u.id,
          username: u.username,
          fullName: u.fullName,
          role: u.role,
          usedKB,
          usedMB,
          quotaMB,
          percentage
        };
      }));

      res.json({
        totalSizeMB: totalMB,
        totalSizeKB: totalKB,
        tables: tablesStat,
        userStats
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Settings
  app.get('/api/settings', async (req, res) => {
    try {
      const result = await sql.query('SELECT * FROM Settings');
      const settings = result.recordset.reduce((acc: any, row: any) => {
        acc[row.keyName] = JSON.parse(row.value);
        return acc;
      }, {});
      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/settings', async (req, res) => {
    try {
      const { keyName, value } = req.body;
      const valStr = JSON.stringify(value);
      await sql.query`
        MERGE Settings AS target
        USING (SELECT ${keyName} AS keyName, ${valStr} AS value) AS source
        ON (target.keyName = source.keyName)
        WHEN MATCHED THEN
            UPDATE SET value = source.value
        WHEN NOT MATCHED THEN
            INSERT (keyName, value)
            VALUES (source.keyName, source.value);
      `;
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Export MSSQL SQL Dump File (.sql)
  app.get('/api/export-sql', async (req, res) => {
    try {
      const { userId, role } = req.query;
      const isAdmin = !role || String(role).toLowerCase() === 'admin';

      const formatVal = (v: any) => {
        if (v === null || v === undefined) return 'NULL';
        if (typeof v === 'number') return v.toString();
        if (typeof v === 'boolean') return v ? '1' : '0';
        const str = String(v).replace(/'/g, "''");
        return `N'${str}'`;
      };

      const tableNames = ['Users', 'Students', 'Rooms', 'Payments', 'Expenses', 'Issues', 'MealMenu', 'MealLogs', 'StudentLogs', 'Settings'];
      const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

      let sqlScript = `-- ========================================================\n`;
      sqlScript += `-- Polimersoft Apart Otomasyonu - MSSQL Veritabanı Yedeği\n`;
      sqlScript += `-- Oluşturulma Tarihi: ${dateStr}\n`;
      sqlScript += `-- Mod: ${isAdmin ? 'Tüm Sistem Yedeği (Yönetici)' : 'Kullanıcı Özel Yedeği (' + userId + ')'}\n`;
      sqlScript += `-- ========================================================\n\n`;

      for (const tName of tableNames) {
        try {
          let queryStr = `SELECT * FROM ${tName}`;
          if (!isAdmin && userId) {
            if (tName === 'Users') {
              queryStr = `SELECT * FROM Users WHERE id = '${userId}' OR username = '${userId}'`;
            } else if (tName === 'StudentLogs') {
              queryStr = `SELECT * FROM StudentLogs WHERE studentId = '${userId}' OR studentName LIKE N'%${userId}%'`;
            } else if (tName === 'MealLogs') {
              queryStr = `SELECT * FROM MealLogs WHERE studentId = '${userId}' OR studentName LIKE N'%${userId}%'`;
            } else {
              // Non-admin user does not export system-wide tables
              continue;
            }
          }

          const result = await sql.query(queryStr);
          const rows = result.recordset || [];

          sqlScript += `-- --------------------------------------------------------\n`;
          sqlScript += `-- Tablo: [${tName}] (${rows.length} Kayıt)\n`;
          sqlScript += `-- --------------------------------------------------------\n`;
          sqlScript += `DELETE FROM [${tName}];\n`;

          if (rows.length > 0) {
            const keys = Array.from(new Set(rows.flatMap((r: any) => Object.keys(r))));
            const cols = keys.map(k => `[${k}]`).join(', ');

            sqlScript += `INSERT INTO [${tName}] (${cols}) VALUES\n`;
            const valLines = rows.map((row: any) => {
              const vals = keys.map(k => formatVal(row[k])).join(', ');
              return `(${vals})`;
            });
            sqlScript += valLines.join(',\n') + `;\n\n`;
          } else {
            sqlScript += `-- Tablo boş\n\n`;
          }
        } catch (tableErr) {
          sqlScript += `-- Tablo [${tName}] okunamadı: ${(tableErr as Error).message}\n\n`;
        }
      }

      const formattedDate = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="polimersoft_mssql_yedek_${formattedDate}.sql"`);
      res.send(sqlScript);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Export JSON Backup File (.json)
  app.get('/api/export-json', async (req, res) => {
    try {
      const { userId, role } = req.query;
      const isAdmin = !role || String(role).toLowerCase() === 'admin';

      const tableNames = ['Users', 'Students', 'Rooms', 'Payments', 'Expenses', 'Issues', 'MealMenu', 'MealLogs', 'StudentLogs', 'Settings'];
      const dumpData: Record<string, any> = {};

      for (const tName of tableNames) {
        try {
          let queryStr = `SELECT * FROM ${tName}`;
          if (!isAdmin && userId) {
            if (tName === 'Users') {
              queryStr = `SELECT * FROM Users WHERE id = '${userId}' OR username = '${userId}'`;
            } else if (tName === 'StudentLogs') {
              queryStr = `SELECT * FROM StudentLogs WHERE studentId = '${userId}' OR studentName LIKE N'%${userId}%'`;
            } else if (tName === 'MealLogs') {
              queryStr = `SELECT * FROM MealLogs WHERE studentId = '${userId}' OR studentName LIKE N'%${userId}%'`;
            } else {
              continue;
            }
          }
          const result = await sql.query(queryStr);
          dumpData[tName] = result.recordset || [];
        } catch (e) {
          dumpData[tName] = [];
        }
      }

      const formattedDate = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="polimersoft_yedek_${formattedDate}.json"`);
      res.send(JSON.stringify(dumpData, null, 2));
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Import MSSQL SQL Dump File (.sql)
  app.post('/api/import-sql', async (req, res) => {
    try {
      let script = '';
      if (typeof req.body === 'string') {
        script = req.body;
      } else if (req.body && req.body.sqlScript) {
        script = req.body.sqlScript;
      }

      if (!script || typeof script !== 'string' || script.trim().length === 0) {
        return res.status(400).json({ error: 'Lütfen geçerli bir MSSQL (.sql) yedek dosyası içeriği gönderin.' });
      }

      const cleanScript = script.trim();

      // Try batch execution first
      try {
        await sql.query(cleanScript);
      } catch (batchErr) {
        // Fallback: Split statements by semicolon or GO
        const stmts = cleanScript
          .split(/;\s*[\r\n]+|GO\b/i)
          .map(s => s.trim())
          .filter(s => s.length > 0 && !s.startsWith('--'));

        for (const stmt of stmts) {
          if (stmt) {
            try {
              await sql.query(stmt);
            } catch (singleErr) {
              console.warn("SQL statement execution warning:", singleErr);
            }
          }
        }
      }

      res.json({ success: true, message: 'MSSQL veritabanı yedeği başarıyla geri yüklendi!' });
    } catch (err) {
      res.status(500).json({ error: 'Geri yükleme hatası: ' + (err as Error).message });
    }
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
