import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell 
} from 'recharts';
import api from '../../api/client';
import TransactionModal from '../../components/TransactionModal';

export default function Dashboard() {
  const [stats, setStats] = useState({
    summary: { balance: 0, total_income: 0, total_expense: 0 },
    monthlyComparison: [],
    categoryDistribution: []
  });
  const [recentTx, setRecentTx] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, txRes, catRes] = await Promise.all([
        api.get('/reports/stats'),
        api.get('/transactions?limit=5'),
        api.get('/categories')
      ]);
      setStats(statsRes.data);
      setRecentTx(txRes.data);
      setCategories(catRes.data);
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleOpenAddModal = () => {
    setEditTx(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tx) => {
    setEditTx(tx);
    setIsModalOpen(true);
  };

  const handleSaveTransaction = () => {
    fetchDashboardData();
  };

  const handleDeleteTransaction = async (id) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
      try {
        await api.delete(`/transactions/${id}`);
        fetchDashboardData();
      } catch (err) {
        alert(err.response?.data?.error || 'Gagal menghapus transaksi.');
      }
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(val);
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Memuat data dashboard...
      </div>
    );
  }

  const { balance, total_income, total_expense } = stats.summary;
  const savingsRate = total_income > 0 ? Math.max(0, Math.min(100, Math.round(((total_income - total_expense) / total_income) * 100))) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* ─── Action Ribbon & Quick Info ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.3px' }}>Ringkasan Keuangan</h3>
        </div>
        <button className="btn btn-primary" onClick={handleOpenAddModal}>
          ➕ Tambah Transaksi
        </button>
      </div>

      {/* ─── Stat Cards ─────────────────── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '24px'
      }}>
        {/* Card 1: Balance */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Saldo Total</span>
            <span style={{ fontSize: '1.25rem' }}>💰</span>
          </div>
          <h2 style={{
            fontSize: '2.1rem',
            fontWeight: 800,
            color: balance >= 0 ? 'var(--color-primary)' : 'var(--color-danger)',
            letterSpacing: '-0.5px'
          }}>
            {formatCurrency(balance)}
          </h2>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Akumulasi bersih kas Anda</span>
        </div>

        {/* Card 2: Income */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Total Pemasukan</span>
            <span style={{ fontSize: '1.25rem', color: 'var(--color-primary)' }}>📈</span>
          </div>
          <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--color-primary)', letterSpacing: '-0.5px' }}>
            {formatCurrency(total_income)}
          </h2>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Dana yang berhasil diperoleh</span>
        </div>

        {/* Card 3: Expense */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Total Pengeluaran</span>
            <span style={{ fontSize: '1.25rem', color: 'var(--color-danger)' }}>📉</span>
          </div>
          <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--color-danger)', letterSpacing: '-0.5px' }}>
            {formatCurrency(total_expense)}
          </h2>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Dana yang dialokasikan keluar</span>
        </div>
      </div>

      {/* ─── Savings Rate Card ───────────── */}
      {total_income > 0 && (
        <div className="savings-progress-container animate-fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', letterSpacing: '-0.2px' }}>Persentase Tabungan (Savings Rate)</span>
            <span style={{ fontWeight: 800, color: 'var(--color-primary)', fontSize: '1.1rem' }}>{savingsRate}%</span>
          </div>
          <div className="savings-progress-bar-bg">
            <div className="savings-progress-bar-fill" style={{ width: `${savingsRate}%` }} />
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            {savingsRate >= 20 
              ? '🎉 Kinerja luar biasa! Anda menabung lebih dari 20% pemasukan Anda bulan ini.' 
              : '💡 Coba kurangi beberapa pengeluaran non-esensial Anda untuk mencapai rasio ideal menabung 20%.'}
          </p>
        </div>
      )}

      {/* ─── Charts Row ─────────────────── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: stats.categoryDistribution.length > 0 ? '2fr 1fr' : '1fr',
        gap: '24px'
      }} className="grid-12">
        {/* Monthly Comparison Bar Chart */}
        <div className="card" style={{ gridColumn: 'span 8', minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
          <div className="card-title">
            <span>Pemasukan vs Pengeluaran Bulanan</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>12 Bulan Terakhir</span>
          </div>
          <div style={{ flexGrow: 1, width: '100%', height: '300px' }}>
            {stats.monthlyComparison.length === 0 ? (
              <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Belum ada data untuk visualisasi grafik. Tambahkan beberapa transaksi terlebih dahulu.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlyComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.85}/>
                      <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.2}/>
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-danger)" stopOpacity={0.85}/>
                      <stop offset="95%" stopColor="var(--color-danger)" stopOpacity={0.2}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" tick={{ fontSize: 11, fontWeight: 500 }} />
                  <YAxis stroke="var(--text-secondary)" tick={{ fontSize: 11, fontWeight: 500 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'var(--bg-surface)', 
                      borderColor: 'var(--border-color)', 
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--text-primary)',
                      boxShadow: 'var(--shadow-md)'
                    }} 
                    formatter={(value) => [formatCurrency(value), '']}
                  />
                  <Legend tick={{ fontSize: 12, fontWeight: 500 }} />
                  <Bar dataKey="income" fill="url(#incomeGrad)" name="Pemasukan" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="expense" fill="url(#expenseGrad)" name="Pengeluaran" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Expense Category Distribution Pie Chart */}
        {stats.categoryDistribution.length > 0 && (
          <div className="card" style={{ gridColumn: 'span 4', minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
            <div className="card-title">
              <span>Distribusi Pengeluaran</span>
            </div>
            <div style={{ flexGrow: 1, width: '100%', height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.categoryDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={52}
                    paddingAngle={4}
                  >
                    {stats.categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} style={{ filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.15))' }} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'var(--bg-surface)', 
                      borderColor: 'var(--border-color)', 
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--text-primary)',
                      boxShadow: 'var(--shadow-md)'
                    }}
                    formatter={(value) => [formatCurrency(value), '']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Category Color Legend */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px 12px',
              justifyContent: 'center',
              marginTop: '12px',
              maxHeight: '90px',
              overflowY: 'auto',
              padding: '4px'
            }}>
              {stats.categoryDistribution.slice(0, 5).map((entry) => (
                <div key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: entry.color }} />
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{entry.name}</span>
                </div>
              ))}
              {stats.categoryDistribution.length > 5 && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  +{stats.categoryDistribution.length - 5} lainnya
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ─── Recent Transactions ─────────── */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="card-title">
          <span>Transaksi Terbaru</span>
          <Link to="/transactions" style={{ fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 700 }}>
            Lihat Semua →
          </Link>
        </div>

        {recentTx.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
            Belum ada transaksi terbaru. Silakan tambahkan transaksi.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Kategori</th>
                  <th>Catatan</th>
                  <th>Tipe</th>
                  <th>Jumlah</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {recentTx.map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ fontWeight: 500 }}>
                      {new Date(tx.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: tx.category_color }} />
                        {tx.category_name}
                      </span>
                    </td>
                    <td style={{ color: tx.description ? 'var(--text-primary)' : 'var(--text-muted)', fontStyle: tx.description ? 'normal' : 'italic' }}>
                      {tx.description || 'Tidak ada catatan'}
                    </td>
                    <td>
                      <span className={`badge badge-${tx.type}`}>
                        {tx.type === 'income' ? '📈 Pemasukan' : '📉 Pengeluaran'}
                      </span>
                    </td>
                    <td style={{
                      fontWeight: 700,
                      color: tx.type === 'income' ? 'var(--color-primary)' : 'var(--color-danger)'
                    }}>
                      {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount).replace('Rp', 'Rp ')}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-secondary btn-sm" title="Edit Transaksi" onClick={() => handleOpenEditModal(tx)}>
                          ✏️
                        </button>
                        <button className="btn btn-danger btn-sm" title="Hapus Transaksi" onClick={() => handleDeleteTransaction(tx.id)}>
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Modal */}
      <TransactionModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTransaction}
        categories={categories}
        editTx={editTx}
      />
    </div>
  );
}

