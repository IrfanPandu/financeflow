import express from 'express';
import db from '../db.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

// GET /api/categories — Get both default and user-specific custom categories
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;
    const categories = db.prepare(`
      SELECT * FROM categories 
      WHERE user_id IS NULL OR user_id = ?
      ORDER BY id ASC
    `).all(userId);
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil kategori.' });
  }
});

// POST /api/categories — Create custom category
router.post('/', (req, res) => {
  const { name, type, color } = req.body;
  const userId = req.user.id;

  if (!name || !type || !color) {
    return res.status(400).json({ error: 'Nama, tipe (income/expense), dan warna wajib diisi.' });
  }

  if (type !== 'income' && type !== 'expense') {
    return res.status(400).json({ error: 'Tipe kategori harus "income" atau "expense".' });
  }

  try {
    // Check if category name already exists for this user (either custom or default)
    const existing = db.prepare(`
      SELECT id FROM categories 
      WHERE (user_id IS NULL OR user_id = ?) AND LOWER(name) = LOWER(?) AND type = ?
    `).get(userId, name, type);

    if (existing) {
      return res.status(400).json({ error: 'Kategori dengan nama dan tipe tersebut sudah ada.' });
    }

    const info = db.prepare(`
      INSERT INTO categories (name, type, color, user_id)
      VALUES (?, ?, ?, ?)
    `).run(name, type, color, userId);

    const newCategory = {
      id: info.lastInsertRowid,
      name,
      type,
      color,
      user_id: userId
    };

    res.status(210).json(newCategory);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal membuat kategori kustom.' });
  }
});

// DELETE /api/categories/:id — Delete user-specific custom category
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const userId = Number(req.user.id);

  try {
    // Check if it is a custom category and belongs to this user
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    
    if (!category) {
      return res.status(404).json({ error: 'Kategori tidak ditemukan.' });
    }

    if (category.user_id === null) {
      return res.status(403).json({ error: 'Kategori default tidak dapat dihapus.' });
    }

    if (category.user_id !== userId) {
      return res.status(403).json({ error: 'Anda tidak memiliki akses untuk menghapus kategori ini.' });
    }

    // Check if category is currently used by any transactions
    const inUse = db.prepare('SELECT COUNT(*) as c FROM transactions WHERE category_id = ?').get(id).c;
    if (inUse > 0) {
      return res.status(400).json({ error: 'Kategori ini tidak dapat dihapus karena sedang digunakan dalam transaksi.' });
    }

    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    res.json({ message: 'Kategori berhasil dihapus.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menghapus kategori.' });
  }
});

export default router;
