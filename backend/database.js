const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'locksmith.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'clerk',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS key_blanks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      brand TEXT,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 0,
      min_stock INTEGER DEFAULT 5,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lock_brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS supplies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 0,
      unit TEXT DEFAULT '个',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      address TEXT,
      id_card TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS masters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      status TEXT DEFAULT 'active',
      skills TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS work_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      customer_id INTEGER,
      customer_name TEXT,
      customer_phone TEXT,
      service_address TEXT NOT NULL,
      appointment_time DATETIME NOT NULL,
      master_id INTEGER,
      lock_brand_id INTEGER,
      key_blank_id INTEGER,
      materials TEXT,
      labor_fee REAL DEFAULT 0,
      material_fee REAL DEFAULT 0,
      total_fee REAL DEFAULT 0,
      security_notes TEXT,
      service_notes TEXT,
      start_time DATETIME,
      end_time DATETIME,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (master_id) REFERENCES masters(id),
      FOREIGN KEY (lock_brand_id) REFERENCES lock_brands(id),
      FOREIGN KEY (key_blank_id) REFERENCES key_blanks(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_work_orders_master ON work_orders(master_id);
    CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
    CREATE INDEX IF NOT EXISTS idx_work_orders_appointment ON work_orders(appointment_time);
  `);

  const adminCheck = db.prepare('SELECT COUNT(*) as count FROM users WHERE username = ?');
  const { count } = adminCheck.get('admin');
  if (count === 0) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    const insertAdmin = db.prepare('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)');
    insertAdmin.run('admin', hashedPassword, '管理员', 'admin');
  }

  const clerkCheck = db.prepare('SELECT COUNT(*) as count FROM users WHERE username = ?');
  const { count: clerkCount } = clerkCheck.get('clerk');
  if (clerkCount === 0) {
    const hashedPassword = bcrypt.hashSync('clerk123', 10);
    const insertClerk = db.prepare('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)');
    insertClerk.run('clerk', hashedPassword, '店员', 'clerk');
  }

  const masterCheck = db.prepare('SELECT COUNT(*) as count FROM masters');
  const { count: masterCount } = masterCheck.get();
  if (masterCount === 0) {
    const insertMaster = db.prepare('INSERT INTO masters (name, phone, skills) VALUES (?, ?, ?)');
    insertMaster.run('张师傅', '13800138001', '配钥匙,换锁芯,上门开锁');
    insertMaster.run('李师傅', '13800138002', '配钥匙,门禁卡');
    insertMaster.run('王师傅', '13800138003', '换锁芯,上门开锁');
  }

  const brandCheck = db.prepare('SELECT COUNT(*) as count FROM lock_brands');
  const { count: brandCount } = brandCheck.get();
  if (brandCount === 0) {
    const insertBrand = db.prepare('INSERT INTO lock_brands (name, description) VALUES (?, ?)');
    insertBrand.run('盼盼', '盼盼防盗门锁芯');
    insertBrand.run('王力', '王力防盗门锁芯');
    insertBrand.run('步阳', '步阳防盗门锁芯');
    insertBrand.run('凯迪仕', '凯迪仕智能锁');
    insertBrand.run('德施曼', '德施曼智能锁');
  }

  const blankCheck = db.prepare('SELECT COUNT(*) as count FROM key_blanks');
  const { count: blankCount } = blankCheck.get();
  if (blankCount === 0) {
    const insertBlank = db.prepare('INSERT INTO key_blanks (model, name, brand, price, stock, min_stock) VALUES (?, ?, ?, ?, ?, ?)');
    insertBlank.run('KB-001', '普通房门钥匙', '通用', 5.00, 50, 10);
    insertBlank.run('KB-002', '防盗门钥匙-A型', '盼盼', 15.00, 30, 5);
    insertBlank.run('KB-003', '防盗门钥匙-B型', '王力', 18.00, 25, 5);
    insertBlank.run('KB-004', '汽车钥匙胚-大众', '大众', 80.00, 10, 3);
    insertBlank.run('KB-005', '信箱钥匙', '通用', 3.00, 100, 20);
  }

  const supplyCheck = db.prepare('SELECT COUNT(*) as count FROM supplies');
  const { count: supplyCount } = supplyCheck.get();
  if (supplyCount === 0) {
    const insertSupply = db.prepare('INSERT INTO supplies (name, category, price, stock, unit) VALUES (?, ?, ?, ?, ?)');
    insertSupply.run('润滑油', '工具', 25.00, 20, '瓶');
    insertSupply.run('螺丝刀套装', '工具', 80.00, 5, '套');
    insertSupply.run('门禁卡-IC', '耗材', 10.00, 100, '张');
    insertSupply.run('门禁卡-ID', '耗材', 8.00, 100, '张');
    insertSupply.run('锁芯固定螺丝', '耗材', 0.50, 500, '个');
  }
}

initDatabase();

module.exports = db;
