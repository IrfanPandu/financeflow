import express from 'express';
import db from '../db.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

// GET /api/reports/stats — Get dashboard summary statistics and chart data
router.get('/stats', (req, res) => {
  const userId = req.user.id;

  try {
    // 1. Get overall totals (balance, total_income, total_expense)
    const totals = db.prepare(`
      SELECT 
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expense
      FROM transactions
      WHERE user_id = ?
    `).get(userId);

    const totalIncome = totals.total_income || 0;
    const totalExpense = totals.total_expense || 0;
    const balance = totalIncome - totalExpense;

    // 2. Get monthly comparison (last 12 months)
    // We group by year and month
    const monthlyDataRaw = db.prepare(`
      SELECT 
        strftime('%Y-%m', date) as month_key,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
      FROM transactions
      WHERE user_id = ?
      GROUP BY month_key
      ORDER BY month_key ASC
      LIMIT 12
    `).all(userId);

    // Format month_key like "2026-06" to Indonesian Month Abbreviation (e.g. "Jun 26")
    const monthNames = {
      '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
      '05': 'Mei', '06': 'Jun', '07': 'Jul', '08': 'Agt',
      '09': 'Sep', '10': 'Okt', '11': 'Nov', '12': 'Des'
    };

    const monthlyComparison = monthlyDataRaw.map(row => {
      const [year, month] = row.month_key.split('-');
      const label = `${monthNames[month] || month} ${year.slice(-2)}`;
      return {
        month: label,
        income: row.income,
        expense: row.expense
      };
    });

    // If no transactions exist, let's provide some clean placeholders for visual preview
    if (monthlyComparison.length === 0) {
      // Just return empty array (or default dummy to show in charts)
    }

    // 3. Get category distribution for expenses (Pie Chart data)
    const categoryDistribution = db.prepare(`
      SELECT 
        c.name as name,
        SUM(t.amount) as value,
        c.color as color
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ? AND t.type = 'expense'
      GROUP BY c.id, c.name, c.color
      ORDER BY value DESC
    `).all(userId);

    res.json({
      summary: {
        balance,
        total_income: totalIncome,
        total_expense: totalExpense
      },
      monthlyComparison,
      categoryDistribution
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data laporan statistik.' });
  }
});

export default router;
