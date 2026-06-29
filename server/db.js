import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Pakai DB_PATH dari env jika ada (production), fallback ke lokal (development)
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'financeflow.db');
const db = new Database(DB_PATH);


db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Create Tables ───────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,       -- 'income' | 'expense'
    color TEXT NOT NULL,      -- Hex color code (e.g., #10b981)
    user_id INTEGER,          -- NULL for default categories, otherwise custom per-user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    category_id INTEGER NOT NULL,
    type TEXT NOT NULL,       -- 'income' | 'expense'
    amount INTEGER NOT NULL,
    description TEXT,
    date TEXT NOT NULL,       -- "YYYY-MM-DD"
    created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
  );
`);

// ─── Seed Default Categories ─────────────────────────────────
const categoryCount = db.prepare('SELECT COUNT(*) as c FROM categories WHERE user_id IS NULL').get().c;
if (categoryCount === 0) {
  const insertCategory = db.prepare(`
    INSERT INTO categories (name, type, color, user_id)
    VALUES (?, ?, ?, NULL)
  `);

  const defaultCategories = [
    // Income Categories
    ['Gaji', 'income', '#10b981'],          // Emerald green
    ['Investasi', 'income', '#3b82f6'],     // Blue
    ['Freelance', 'income', '#8b5cf6'],     // Purple
    ['Lainnya (Pemasukan)', 'income', '#6b7280'], // Gray

    // Expense Categories
    ['Makanan', 'expense', '#ef4444'],      // Red
    ['Belanja', 'expense', '#f59e0b'],      // Amber/Yellow
    ['Transportasi', 'expense', '#06b6d4'], // Cyan
    ['Hiburan', 'expense', '#ec4899'],      // Pink
    ['Tagihan & Utilitas', 'expense', '#6366f1'], // Indigo
    ['Kesehatan', 'expense', '#14b8a6'],    // Teal
    ['Pendidikan', 'expense', '#f97316'],   // Orange
    ['Lainnya (Pengeluaran)', 'expense', '#9ca3af'] // Light gray
  ];

  const transaction = db.transaction(() => {
    for (const cat of defaultCategories) {
      insertCategory.run(cat[0], cat[1], cat[2]);
    }
  });
  transaction();

  console.log('✅ Database initialized and default categories seeded.');
}

export default db;
