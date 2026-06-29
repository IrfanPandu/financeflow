import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth.js';
import categoriesRouter from './routes/categories.js';
import transactionsRouter from './routes/transactions.js';
import reportsRouter from './routes/reports.js';
import './db.js'; // Init database and tables

const app = express();
const PORT = process.env.PORT || 3001;

// CORS setup to allow request from any localhost ports (e.g. 5173, 5174, etc.)
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || /^http:\/\/localhost:\d+$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json());

// API health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'FinanceFlow API' });
});

// Route handlers
app.use('/api/auth', authRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/reports', reportsRouter);

// 404 Route handler
app.use((req, res) => {
  res.status(404).json({ error: `Rute API ${req.path} tidak ditemukan.` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan internal server.' });
});

app.listen(PORT, () => {
  console.log(`💰 FinanceFlow API running at http://localhost:${PORT}`);
});
