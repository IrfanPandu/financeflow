import { useState, useEffect } from 'react';
import api from '../../api/client';

const PRESET_COLORS = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber/Yellow
  '#10b981', // Emerald Green
  '#14b8a6', // Teal
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Purple
  '#ec4899', // Pink
  '#4b5563'  // Dark Gray
];

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [type, setType] = useState('expense');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data);
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Nama kategori tidak boleh kosong.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/categories', {
        name: name.trim(),
        type,
        color
      });
      setSuccess('Kategori kustom berhasil ditambahkan!');
      setName('');
      setColor(PRESET_COLORS[0]);
      fetchCategories();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Gagal menambahkan kategori kustom.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus kategori kustom ini?')) {
      setError('');
      setSuccess('');
      try {
        await api.delete(`/categories/${id}`);
        setSuccess('Kategori kustom berhasil dihapus.');
        fetchCategories();
      } catch (err) {
        console.error(err);
        setError(err.response?.data?.error || 'Gagal menghapus kategori. Kategori mungkin sedang digunakan oleh transaksi.');
      }
    }
  };

  const incomeCategories = categories.filter(c => c.type === 'income');
  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <div className="grid-12" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px' }}>
      {/* ─── Add Category Form ──────────────── */}
      <div className="card" style={{ gridColumn: 'span 4', height: 'fit-content' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '20px', letterSpacing: '-0.3px' }}>
          ➕ Kategori Baru
        </h3>

        {error && (
          <div style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            color: 'var(--color-danger)',
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            marginBottom: '16px',
            border: '1px solid rgba(239, 68, 68, 0.15)'
          }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            color: 'var(--color-primary)',
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            marginBottom: '16px',
            border: '1px solid rgba(16, 185, 129, 0.15)'
          }}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Category Type */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Tipe Kategori</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn"
                style={{
                  flex: 1,
                  backgroundColor: type === 'expense' ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-app)',
                  borderColor: type === 'expense' ? 'var(--color-danger)' : 'var(--border-color)',
                  color: type === 'expense' ? 'var(--color-danger)' : 'var(--text-secondary)',
                  borderStyle: 'solid',
                  borderWidth: '1px'
                }}
                onClick={() => setType('expense')}
              >
                📉 Pengeluaran
              </button>
              <button
                type="button"
                className="btn"
                style={{
                  flex: 1,
                  backgroundColor: type === 'income' ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-app)',
                  borderColor: type === 'income' ? 'var(--color-primary)' : 'var(--border-color)',
                  color: type === 'income' ? 'var(--color-primary)' : 'var(--text-secondary)',
                  borderStyle: 'solid',
                  borderWidth: '1px'
                }}
                onClick={() => setType('income')}
              >
                📈 Pemasukan
              </button>
            </div>
          </div>

          {/* Category Name */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Nama Kategori</label>
            <input
              type="text"
              className="form-input"
              placeholder="Contoh: Transport Online, Freelance"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          </div>

          {/* Color Presets */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Warna Representasi</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              {PRESET_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    backgroundColor: c,
                    border: color === c ? '3px solid var(--text-primary)' : '1px solid rgba(0,0,0,0.1)',
                    cursor: 'pointer',
                    transform: color === c ? 'scale(1.1)' : 'scale(1)',
                    transition: 'transform 0.15s ease'
                  }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
            {/* Custom Color Input */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="color"
                value={color}
                onChange={e => setColor(e.target.value)}
                style={{
                  width: '36px',
                  height: '36px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'transparent',
                  cursor: 'pointer'
                }}
              />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Pilih warna kustom</span>
            </div>
          </div>

          {/* Pratinjau Badge Terang/Gelap */}
          <div style={{
            backgroundColor: 'var(--bg-app)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Pratinjau Badge</span>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-full)',
              fontWeight: 700,
              fontSize: '0.85rem',
              backgroundColor: `${color}15`,
              color: color,
              border: `1px solid ${color}35`
            }}>
              {type === 'income' ? '📈' : '📉'} {name.trim() || 'Nama Kategori'}
            </span>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={submitting}>
            {submitting ? 'Menyimpan...' : 'Simpan Kategori'}
          </button>
        </form>
      </div>

      {/* ─── Categories Lists Grid ──────────── */}
      <div style={{ gridColumn: 'span 8', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {loading ? (
          <div className="card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Memuat daftar kategori...
          </div>
        ) : (
          <>
            {/* Income Categories */}
            <div className="card">
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--color-primary)', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📈 Kategori Pemasukan</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>({incomeCategories.length})</span>
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
                {incomeCategories.map(c => (
                  <div 
                    key={c.id} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      backgroundColor: 'var(--bg-app)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      transition: 'all 0.2s'
                    }}
                    className="category-list-item"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: c.color }} />
                      <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{c.name}</span>
                    </div>
                    {c.user_id !== null ? (
                      <button 
                        onClick={() => handleDelete(c.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.95rem', opacity: 0.7 }}
                        title="Hapus Kategori Kustom"
                      >
                        🗑️
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }} title="Kategori Sistem">🛡️</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Expense Categories */}
            <div className="card">
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--color-danger)', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📉 Kategori Pengeluaran</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>({expenseCategories.length})</span>
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
                {expenseCategories.map(c => (
                  <div 
                    key={c.id} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      backgroundColor: 'var(--bg-app)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      transition: 'all 0.2s'
                    }}
                    className="category-list-item"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: c.color }} />
                      <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{c.name}</span>
                    </div>
                    {c.user_id !== null ? (
                      <button 
                        onClick={() => handleDelete(c.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.95rem', opacity: 0.7 }}
                        title="Hapus Kategori Kustom"
                      >
                        🗑️
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }} title="Kategori Sistem">🛡️</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

