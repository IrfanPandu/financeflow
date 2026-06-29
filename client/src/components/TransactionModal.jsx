import { useState, useEffect } from 'react';
import api from '../api/client';

export default function TransactionModal({ isOpen, onClose, onSave, categories, editTx = null }) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If in edit mode, populate fields
  useEffect(() => {
    if (editTx) {
      setType(editTx.type);
      setAmount(editTx.amount);
      setCategoryId(editTx.category_id);
      setDate(editTx.date);
      setDescription(editTx.description || '');
    } else {
      setType('expense');
      setAmount('');
      setCategoryId('');
      setDate(new Date().toISOString().split('T')[0]);
      setDescription('');
    }
    setError('');
  }, [editTx, isOpen]);

  // Set default category when type, categories, or open state change
  useEffect(() => {
    const filtered = categories.filter(c => c.type === type);
    if (filtered.length > 0 && !editTx) {
      setCategoryId(filtered[0].id);
    }
  }, [type, categories, editTx, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
      setError('Masukkan jumlah transaksi yang valid (lebih besar dari 0).');
      return;
    }

    if (!categoryId) {
      setError('Pilih kategori transaksi.');
      return;
    }

    if (!date) {
      setError('Pilih tanggal transaksi.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category_id: parseInt(categoryId),
        type,
        amount: parseFloat(amount),
        description,
        date
      };

      let savedData;
      if (editTx) {
        // Edit Transaction
        const res = await api.put(`/transactions/${editTx.id}`, payload);
        savedData = res.data;
      } else {
        // Create Transaction
        const res = await api.post('/transactions', payload);
        savedData = res.data;
      }

      onSave(savedData, !!editTx);
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCategories = categories.filter(c => c.type === type);

  return (
    <div className="modal-overlay">
      <div className="modal-content animate-fade-in">
        <div className="modal-header">
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            {editTx ? '✏️ Edit Transaksi' : '➕ Tambah Transaksi'}
          </h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>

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

        <form onSubmit={handleSubmit}>
          {/* Transaction Type Toggle */}
          <div className="form-group">
            <label className="form-label">Tipe Transaksi</label>
            <div style={{ display: 'flex', gap: '12px' }}>
              <label style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px',
                borderRadius: 'var(--radius-md)',
                border: `2px solid ${type === 'expense' ? 'var(--color-danger)' : 'var(--border-color)'}`,
                background: type === 'expense' ? 'rgba(239, 68, 68, 0.05)' : 'none',
                cursor: 'pointer',
                fontWeight: 600,
                color: type === 'expense' ? 'var(--color-danger)' : 'var(--text-secondary)'
              }}>
                <input
                  type="radio"
                  name="modal-type"
                  value="expense"
                  checked={type === 'expense'}
                  onChange={() => setType('expense')}
                  style={{ display: 'none' }}
                />
                📉 Pengeluaran
              </label>
              <label style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px',
                borderRadius: 'var(--radius-md)',
                border: `2px solid ${type === 'income' ? 'var(--color-primary)' : 'var(--border-color)'}`,
                background: type === 'income' ? 'rgba(16, 185, 129, 0.05)' : 'none',
                cursor: 'pointer',
                fontWeight: 600,
                color: type === 'income' ? 'var(--color-primary)' : 'var(--text-secondary)'
              }}>
                <input
                  type="radio"
                  name="modal-type"
                  value="income"
                  checked={type === 'income'}
                  onChange={() => setType('income')}
                  style={{ display: 'none' }}
                />
                📈 Pemasukan
              </label>
            </div>
          </div>

          {/* Amount Field */}
          <div className="form-group">
            <label className="form-label">Jumlah (Rp)</label>
            <input
              type="number"
              className="form-input"
              placeholder="Contoh: 50000"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              required
              min="1"
            />
          </div>

          {/* Category Select */}
          <div className="form-group">
            <label className="form-label">Kategori</label>
            <select
              className="form-input"
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
              required
            >
              {filteredCategories.length === 0 ? (
                <option value="">-- Belum ada kategori --</option>
              ) : (
                filteredCategories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Date Input */}
          <div className="form-group">
            <label className="form-label">Tanggal</label>
            <input
              type="date"
              className="form-input"
              value={date}
              onChange={e => setDate(e.target.value)}
              required
            />
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">Catatan / Deskripsi (Opsional)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Contoh: Makan siang nasi padang"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose} disabled={submitting}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
