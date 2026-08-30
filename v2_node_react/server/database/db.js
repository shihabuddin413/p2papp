const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'ptwop.db');
const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

function initDb() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Admins table
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // P2P Offers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS p2p_offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT CHECK(type IN ('BUY', 'SELL')) NOT NULL,
      amount REAL NOT NULL,
      price REAL NOT NULL,
      payment_method TEXT NOT NULL,
      status TEXT CHECK(status IN ('ACTIVE', 'IN_TRADE', 'INACTIVE', 'COMPLETED', 'CANCELLED')) DEFAULT 'ACTIVE',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Orders table (Unified for P2P & Direct Exchange)
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      universal_id TEXT UNIQUE,
      offer_id INTEGER,
      order_type TEXT CHECK(order_type IN ('P2P', 'EXCHANGE')) NOT NULL,
      buyer_id INTEGER,
      seller_id INTEGER,
      amount REAL NOT NULL,
      price REAL NOT NULL,
      status TEXT CHECK(status IN ('PENDING', 'PAYMENT_SENT', 'PAYMENT_CONFIRMED', 'SETTLED', 'EXECUTED', 'CANCELLED', 'IN_APPEAL')) DEFAULT 'PENDING',
      payment_method TEXT,
      deposit_reference TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (offer_id) REFERENCES p2p_offers(id),
      FOREIGN KEY (buyer_id) REFERENCES users(id),
      FOREIGN KEY (seller_id) REFERENCES users(id)
    )
  `);

  // Community Blog Posts Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      author_username TEXT NOT NULL DEFAULT 'eTaka Team',
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      cover_image TEXT,
      status TEXT CHECK(status IN ('DRAFT', 'PUBLISHED')) DEFAULT 'PUBLISHED',
      views INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Post Reactions Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS post_reactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      reaction_type TEXT CHECK(reaction_type IN ('LIKE', 'FIRE', 'ROCKET')) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(post_id, user_id, reaction_type),
      FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Customer Support Tickets Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      username TEXT NOT NULL,
      subject TEXT DEFAULT 'General Inquiry',
      status TEXT CHECK(status IN ('OPEN', 'RESOLVED')) DEFAULT 'OPEN',
      last_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Customer Support Messages Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS support_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      sender_type TEXT CHECK(sender_type IN ('USER', 'ADMIN')) NOT NULL,
      sender_name TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
    )
  `);

  // Migration: Add rating columns & universal_id to support_tickets if missing
  try {
    const info = db.prepare("PRAGMA table_info(support_tickets)").all();
    if (!info.some(col => col.name === 'rating_requested')) {
      db.exec("ALTER TABLE support_tickets ADD COLUMN rating_requested INTEGER DEFAULT 0");
    }
    if (!info.some(col => col.name === 'rating')) {
      db.exec("ALTER TABLE support_tickets ADD COLUMN rating INTEGER DEFAULT NULL");
    }
    if (!info.some(col => col.name === 'rating_feedback')) {
      db.exec("ALTER TABLE support_tickets ADD COLUMN rating_feedback TEXT DEFAULT NULL");
    }
    if (!info.some(col => col.name === 'universal_id')) {
      db.exec("ALTER TABLE support_tickets ADD COLUMN universal_id TEXT");
    }

    const ticketsMissingUid = db.prepare("SELECT id FROM support_tickets WHERE universal_id IS NULL OR universal_id = ''").all();
    const updateUidStmt = db.prepare("UPDATE support_tickets SET universal_id = ? WHERE id = ?");
    ticketsMissingUid.forEach(t => {
      const genUid = `CS-${Math.floor(100000 + Math.random() * 900000)}`;
      updateUidStmt.run(genUid, t.id);
    });
  } catch (err) {
    console.error('Migration error for support_tickets rating & universal_id:', err.message);
  }

  // Migration: Add universal_id column if missing from existing SQLite DB
  try {
    const tableInfo = db.prepare("PRAGMA table_info(orders)").all();
    const hasUniversalId = tableInfo.some(col => col.name === 'universal_id');
    if (!hasUniversalId) {
      db.exec("ALTER TABLE orders ADD COLUMN universal_id TEXT");
      const existingOrders = db.prepare("SELECT id FROM orders").all();
      const updateStmt = db.prepare("UPDATE orders SET universal_id = ? WHERE id = ?");
      existingOrders.forEach(o => {
        const genUid = `ET-${Math.floor(100000 + Math.random() * 900000)}`;
        updateStmt.run(genUid, o.id);
      });
    }
  } catch (err) {
    console.error('Migration error for universal_id:', err.message);
  }

  // Exchange rates table
  db.exec(`
    CREATE TABLE IF NOT EXISTS exchange_rates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      buy_rate REAL NOT NULL,
      sell_rate REAL NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Order Messages table (Live Chat)
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      sender_username TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    )
  `);

  // Order Proofs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_proofs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      uploader_id INTEGER NOT NULL,
      uploader_username TEXT NOT NULL,
      uploader_role TEXT NOT NULL,
      proof_url TEXT NOT NULL,
      file_type TEXT NOT NULL DEFAULT 'image',
      caption TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    )
  `);

  // Seed default exchange rate if empty
  const countStmt = db.prepare('SELECT COUNT(*) as count FROM exchange_rates');
  const { count } = countStmt.get();
  if (count === 0) {
    db.prepare('INSERT INTO exchange_rates (buy_rate, sell_rate) VALUES (?, ?)').run(0.79, 0.77);
  }

  // Home Feature Cards Banners Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS home_banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      desc TEXT NOT NULL,
      icon_name TEXT NOT NULL DEFAULT 'Users',
      gradient TEXT NOT NULL DEFAULT 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
      shadow TEXT DEFAULT '0 4px 12px rgba(99, 102, 241, 0.3)',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed default 3 home banners if empty
  const bannerCount = db.prepare('SELECT COUNT(*) as count FROM home_banners').get().count;
  if (bannerCount === 0) {
    const seedBanner = db.prepare(`
      INSERT INTO home_banners (title, desc, icon_name, gradient, shadow, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    seedBanner.run(
      'Direct Peer-to-Peer',
      'Create custom buy or sell offers with your own rates and preferred payment methods.',
      'Users',
      'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
      '0 4px 12px rgba(99, 102, 241, 0.3)',
      1
    );
    seedBanner.run(
      'Instant Exchange',
      'Convert instantly using automated system rates with real-time buy & sell spreads.',
      'ArrowLeftRight',
      'linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)',
      '0 4px 12px rgba(6, 182, 212, 0.3)',
      2
    );
    seedBanner.run(
      'Escrow & Protection',
      'Every trade follows a strict status transition model (`PENDING` → `PAYMENT_SENT` → `SETTLED`).',
      'ShieldCheck',
      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      '0 4px 12px rgba(16, 185, 129, 0.3)',
      3
    );
  }

  // Migrate orders table CHECK constraint to include PAYMENT_CONFIRMED, EXECUTED, and CANCEL_REQUESTED
  try {
    const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='orders'").get();
    const needsRebuild = tableInfo && tableInfo.sql && (
      !tableInfo.sql.includes('EXECUTED') ||
      !tableInfo.sql.includes('PAYMENT_CONFIRMED') ||
      !tableInfo.sql.includes('CANCEL_REQUESTED')
    );
    if (needsRebuild) {
      db.exec("PRAGMA foreign_keys = OFF;");
      db.exec("BEGIN TRANSACTION;");
      db.exec(`
        CREATE TABLE orders_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          universal_id TEXT UNIQUE,
          offer_id INTEGER,
          order_type TEXT CHECK(order_type IN ('P2P', 'EXCHANGE')) NOT NULL,
          buyer_id INTEGER,
          seller_id INTEGER,
          amount REAL NOT NULL,
          price REAL NOT NULL,
          status TEXT CHECK(status IN ('PENDING', 'PAYMENT_SENT', 'PAYMENT_CONFIRMED', 'SETTLED', 'EXECUTED', 'CANCELLED', 'IN_APPEAL', 'CANCEL_REQUESTED')) DEFAULT 'PENDING',
          payment_method TEXT,
          deposit_reference TEXT,
          cancel_feedback TEXT,
          cancel_requested_at DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (offer_id) REFERENCES p2p_offers(id),
          FOREIGN KEY (buyer_id) REFERENCES users(id),
          FOREIGN KEY (seller_id) REFERENCES users(id)
        );
      `);
      db.exec("INSERT INTO orders_new (id, universal_id, offer_id, order_type, buyer_id, seller_id, amount, price, status, payment_method, deposit_reference, created_at, updated_at) SELECT id, universal_id, offer_id, order_type, buyer_id, seller_id, amount, price, status, payment_method, deposit_reference, created_at, updated_at FROM orders;");
      db.exec("DROP TABLE orders;");
      db.exec("ALTER TABLE orders_new RENAME TO orders;");
      db.exec("COMMIT;");
      db.exec("PRAGMA foreign_keys = ON;");
      console.log("Successfully migrated orders table: added CANCEL_REQUESTED status + cancel_feedback + cancel_requested_at!");
    }
  } catch (err) {
    console.error("Migration error:", err);
    try { db.exec("ROLLBACK;"); } catch(_) {}
    try { db.exec("PRAGMA foreign_keys = ON;"); } catch(_) {}
  }

  // Migration: Add cancel_feedback, cancel_requested_at, cancel_rejected columns if missing
  try {
    const colInfo = db.prepare("PRAGMA table_info(orders)").all();
    if (!colInfo.some(c => c.name === 'cancel_feedback')) {
      db.exec("ALTER TABLE orders ADD COLUMN cancel_feedback TEXT");
    }
    if (!colInfo.some(c => c.name === 'cancel_requested_at')) {
      db.exec("ALTER TABLE orders ADD COLUMN cancel_requested_at DATETIME");
    }
    if (!colInfo.some(c => c.name === 'cancel_rejected')) {
      db.exec("ALTER TABLE orders ADD COLUMN cancel_rejected INTEGER DEFAULT 0");
    }
    // Backfill cancel_rejected = 1 for any orders that already have cancel_feedback set
    db.exec("UPDATE orders SET cancel_rejected = 1 WHERE cancel_feedback IS NOT NULL AND cancel_feedback != ''");
  } catch (err) {
    console.error("Migration error adding cancel columns:", err.message);
  }

  // Seed default admin account if empty
  const adminCountStmt = db.prepare('SELECT COUNT(*) as count FROM admins');
  const { count: adminCount } = adminCountStmt.get();
  if (adminCount === 0) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('admin123', salt);
    db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run('admin', hash);
  }

  // Seed default welcome blog posts if empty
  const blogCountStmt = db.prepare('SELECT COUNT(*) as count FROM blog_posts');
  const { count: blogCount } = blogCountStmt.get();
  if (blogCount === 0) {
    db.prepare(`
      INSERT INTO blog_posts (author_username, title, summary, content, cover_image, views)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      'eTaka Official',
      'Welcome to eTaka v2.0: Instant Exchange & Community Portal',
      'We are thrilled to launch the official eTaka P2P & Direct Exchange platform equipped with escrow security and community news.',
      'Welcome to eTaka!\n\nOur platform connects peer-to-peer traders with zero intermediary delays. With automated rate calculations, robust status verification, and live dispute intervention by moderators, trading assets has never been safer or faster.\n\nKey Highlights:\n1. Direct P2P Marketplace with custom payment choices.\n2. Automated System Exchange algorithm.\n3. Escrow Status Verification (`PENDING` -> `SETTLED`).\n4. Digital Banking Receipts and Universal Order IDs.\n\nHappy Trading!',
      'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=800&q=80',
      128
    );

    db.prepare(`
      INSERT INTO blog_posts (author_username, title, summary, content, cover_image, views)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      'CryptoMaster',
      '5 Best Practices for Safe Peer-to-Peer Cash Trades',
      'Learn essential security tips to ensure 100% successful trades on eTaka P2P Marketplace.',
      'Peer-to-peer trading provides freedom and competitive exchange rates. To keep your transactions completely safe:\n\n1. Always verify the counterparty payment details inside the trade room.\n2. Upload clear payment screenshots before marking status as PAYMENT_SENT.\n3. Never release escrow funds until you verify money inside your bank or wallet app.\n4. Use the Live Dispute Appeal button if any issue occurs.',
      'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80',
      94
    );
  }
}

initDb();

module.exports = db;
