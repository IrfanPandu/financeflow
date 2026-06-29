import express from 'express';
import db from '../db.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

// GET /api/transactions — List transactions with optional filters
router.get('/', (req, res) => {
  const userId = req.user.id;
  const { type, category_id, start_date, end_date, limit } = req.query;

  let query = `
    SELECT t.*, c.name as category_name, c.color as category_color 
    FROM transactions t
    JOIN categories c ON t.category_id = c.id
    WHERE t.user_id = ?
  `;
  const params = [userId];

  if (type) {
    query += ' AND t.type = ?';
    params.push(type);
  }

  if (category_id) {
    query += ' AND t.category_id = ?';
    params.push(category_id);
  }

  if (start_date) {
    query += ' AND t.date >= ?';
    params.push(start_date);
  }

  if (end_date) {
    query += ' AND t.date <= ?';
    params.push(end_date);
  }

  query += ' ORDER BY t.date DESC, t.id DESC';

  if (limit) {
    query += ' LIMIT ?';
    params.push(parseInt(limit));
  }

  try {
    const list = db.prepare(query).all(...params);
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data transaksi.' });
  }
});

// POST /api/transactions — Add a new transaction
router.post('/', (req, res) => {
  const userId = req.user.id;
  const { category_id, type, amount, description, date } = req.body;

  if (!category_id || !type || !amount || !date) {
    return res.status(400).json({ error: 'Kategori, tipe, jumlah, dan tanggal wajib diisi.' });
  }

  if (type !== 'income' && type !== 'expense') {
    return res.status(400).json({ error: 'Tipe transaksi harus "income" atau "expense".' });
  }

  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Jumlah transaksi harus berupa angka positif.' });
  }

  try {
    // Verify category exists and belongs to the user or is global
    const category = db.prepare('SELECT id, type FROM categories WHERE id = ? AND (user_id IS NULL OR user_id = ?)')
      .get(category_id, userId);

    if (!category) {
      return res.status(400).json({ error: 'Kategori tidak valid.' });
    }

    if (category.type !== type) {
      return res.status(400).json({ error: 'Tipe kategori tidak cocok dengan tipe transaksi.' });
    }

    const info = db.prepare(`
      INSERT INTO transactions (user_id, category_id, type, amount, description, date)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, category_id, type, amount, description || '', date);

    // Get the newly inserted transaction with its category details
    const newTx = db.prepare(`
      SELECT t.*, c.name as category_name, c.color as category_color 
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `).get(info.lastInsertRowid);

    res.status(210).json(newTx);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal membuat transaksi baru.' });
  }
});

// PUT /api/transactions/:id — Update transaction
router.put('/:id', (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { category_id, type, amount, description, date } = req.body;

  if (!category_id || !type || !amount || !date) {
    return res.status(400).json({ error: 'Kategori, tipe, jumlah, dan tanggal wajib diisi.' });
  }

  if (type !== 'income' && type !== 'expense') {
    return res.status(400).json({ error: 'Tipe transaksi harus "income" atau "expense".' });
  }

  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Jumlah transaksi harus berupa angka positif.' });
  }

  try {
    // Check ownership of the transaction
    const tx = db.prepare('SELECT id FROM transactions WHERE id = ? AND user_id = ?').get(id, userId);
    if (!tx) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan atau tidak memiliki akses.' });
    }

    // Verify category exists
    const category = db.prepare('SELECT id, type FROM categories WHERE id = ? AND (user_id IS NULL OR user_id = ?)')
      .get(category_id, userId);

    if (!category) {
      return res.status(400).json({ error: 'Kategori tidak valid.' });
    }

    if (category.type !== type) {
      return res.status(400).json({ error: 'Tipe kategori tidak cocok dengan tipe transaksi.' });
    }

    db.prepare(`
      UPDATE transactions
      SET category_id = ?, type = ?, amount = ?, description = ?, date = ?
      WHERE id = ? AND user_id = ?
    `).run(category_id, type, amount, description || '', date, id, userId);

    const updatedTx = db.prepare(`
      SELECT t.*, c.name as category_name, c.color as category_color 
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `).get(id);

    res.json(updatedTx);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengupdate transaksi.' });
  }
});

// DELETE /api/transactions/:id — Delete transaction
router.delete('/:id', (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const tx = db.prepare('SELECT id FROM transactions WHERE id = ? AND user_id = ?').get(id, userId);
    if (!tx) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan atau tidak memiliki akses.' });
    }

    db.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?').run(id, userId);
    res.json({ message: 'Transaksi berhasil dihapus.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menghapus transaksi.' });
  }
});

export default router;
