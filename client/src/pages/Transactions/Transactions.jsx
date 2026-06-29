import { useState, useEffect } from 'react';
import api from '../../api/client';
import TransactionModal from '../../components/TransactionModal';

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [filterType, setFilterType] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterType) params.type = filterType;
      if (filterCategory) params.category_id = filterCategory;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const [txRes, catRes] = await Promise.all([
        api.get('/transactions', { params }),
        api.get('/categories')
      ]);

      setTransactions(txRes.data);
      setCategories(catRes.data);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [filterType, filterCategory, startDate, endDate]);

  const handleOpenAddModal = () => {
    setEditTx(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tx) => {
    setEditTx(tx);
    setIsModalOpen(true);
  };

  const handleSaveTransaction = () => {
    fetchTransactions();
  };

  const handleDeleteTransaction = async (id) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
      try {
        await api.delete(`/transactions/${id}`);
        fetchTransactions();
      } catch (err) {
        alert(err.response?.data?.error || 'Gagal menghapus transaksi.');
      }
    }
  };

  const handleResetFilters = () => {
    setFilterType('');
    setFilterCategory('');
    setStartDate('');
    setEndDate('');
    setSearchQuery('');
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(val);
  };

  // Live client side filter by search query (catatan or category name)
  const filteredList = transactions.filter(tx => {
    const descMatch = (tx.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const catMatch = tx.category_name.toLowerCase().includes(searchQuery.toLowerCase());
    return descMatch || catMatch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* ─── Header & Add Button ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.3px' }}>Riwayat Transaksi</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
            Cari, saring, dan tinjau seluruh transaksi finansial Anda.
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenAddModal}>
          ➕ Tambah Transaksi
        </button>
      </div>

      {/* ─── Filter Ribbon ────────────────── */}
      <div className="card" style={{ padding: '24px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
          alignItems: 'flex-end'
        }}>
          {/* Live Search */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Cari Deskripsi / Kategori</label>
            <input
              type="text"
              className="form-input"
              placeholder="Contoh: Makan siang, Gaji..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Filter Type */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Tipe</label>
            <select
              className="form-input"
              value={filterType}
              onChange={e => {
                setFilterType(e.target.value);
                setFilterCategory(''); // Reset category filter since type changed
              }}
            >
              <option value="">Semua Tipe</option>
              <option value="income">📈 Pemasukan</option>
              <option value="expense">📉 Pengeluaran</option>
            </select>
          </div>

          {/* Filter Category */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Kategori</label>
            <select
              className="form-input"
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
            >
              <option value="">Semua Kategori</option>
              {categories
                .filter(c => !filterType || c.type === filterType)
                .map(c => (
                  <option key={c.id} value={c.id}>
                    {c.type === 'income' ? '📈' : '📉'} {c.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Filter Start Date */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Dari Tanggal</label>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>

          {/* Filter End Date */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Sampai Tanggal</label>
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>

          {/* Reset Buttons */}
          <button 
            className="btn btn-secondary" 
            style={{ height: '48px', justifyContent: 'center' }} 
            onClick={handleResetFilters}
          >
            🔄 Reset
          </button>
        </div>
      </div>

      {/* ─── Transactions Table Card ──────── */}
      <div className="card">
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Memuat transaksi...
          </div>
        ) : filteredList.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>🔍</div>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>Tidak Ada Transaksi Ditemukan</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '8px', marginBottom: '20px' }}>
              Tidak ada data transaksi yang cocok dengan kata kunci atau kriteria filter Anda.
            </p>
            <button className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
              Bersihkan Pencarian & Filter
            </button>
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
                {filteredList.map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ fontWeight: 500 }}>
                      {new Date(tx.date).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                        <span style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          backgroundColor: tx.category_color
                        }} />
                        {tx.category_name}
                      </span>
                    </td>
                    <td style={{ color: tx.description ? 'var(--text-primary)' : 'var(--text-secondary)', fontStyle: tx.description ? 'normal' : 'italic' }}>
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
                          ✏️ Edit
                        </button>
                        <button className="btn btn-danger btn-sm" title="Hapus Transaksi" onClick={() => handleDeleteTransaction(tx.id)}>
                          🗑️ Hapus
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

