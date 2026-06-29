import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth.js';
import categoriesRouter from './routes/categories.js';
import transactionsRouter from './routes/transactions.js';
import reportsRouter from './routes/reports.js';
import './db.js';

const app = express();
const PORT = process.env.PORT || 3001;

const allowedOrigins = [
  /^http:\/\/localhost:\d+$/,                    // semua localhost (development)
  'https://financeflow.vercel.app',              // ganti dengan URL Vercel kamu
  process.env.CLIENT_URL,                        // fallback dari env variable
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);    // allow server-to-server / Postman
    const allowed = allowedOrigins.some(o =>
      o instanceof RegExp ? o.test(origin) : o === origin
    );
    allowed
      ? callback(null, true)
      : callback(new Error(`CORS: origin ${origin} tidak diizinkan`));
  },
  credentials: true
}));

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'FinanceFlow API' });
});

app.use('/api/auth', authRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/reports', reportsRouter);

app.use((req, res) => {
  res.status(404).json({ error: `Rute API ${req.path} tidak ditemukan.` });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan internal server.' });
});

app.listen(PORT, () => {
  console.log(`💰 FinanceFlow API running at http://localhost:${PORT}`);
});