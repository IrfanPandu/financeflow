import { useState, useEffect, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import api from '../../api/client';

export default function Reports() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ balance: 0, total_income: 0, total_expense: 0 });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const reportRef = useRef();

  // Filters for Report Generation
  const [month, setMonth] = useState(() => {
    const now = new Date();
    const year = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${m}`; // YYYY-MM
  });

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [year, m] = month.split('-');
      const startDate = `${year}-${m}-01`;
      const lastDay = new Date(year, m, 0).getDate();
      const endDate = `${year}-${m}-${String(lastDay).padStart(2, '0')}`;

      const res = await api.get('/transactions', {
        params: {
          start_date: startDate,
          end_date: endDate
        }
      });
      setTransactions(res.data);

      let income = 0;
      let expense = 0;
      res.data.forEach(t => {
        if (t.type === 'income') income += t.amount;
        else expense += t.amount;
      });
      setSummary({
        total_income: income,
        total_expense: expense,
        balance: income - expense
      });
    } catch (err) {
      console.error('Error fetching report details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [month]);

  const handleExportPDF = async () => {
    setExporting(true);
    const element = reportRef.current;
    
    // Save current theme to restore it later
    const savedTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    
    // Force Light Theme temporarily for printer-friendly output
    document.documentElement.setAttribute('data-theme', 'light');
    
    try {
      // Wait a short moment for DOM repaint
      await new Promise(resolve => setTimeout(resolve, 150));
      
      const canvas = await html2canvas(element, {
        scale: 2.5, // Ultra-sharp print resolution
        useCORS: true,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210; 
      const pageHeight = 295;  
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // Add image to PDF
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      const fileLabel = `Laporan_Keuangan_FinanceFlow_${month}.pdf`;
      pdf.save(fileLabel);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('Gagal mendownload PDF. Silakan coba lagi.');
    } finally {
      // Restore previous theme
      document.documentElement.setAttribute('data-theme', savedTheme);
      setExporting(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(val);
  };

  const getMonthNameStr = (mStr) => {
    const monthNamesIndo = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const [year, m] = mStr.split('-');
    const index = parseInt(m) - 1;
    return `${monthNamesIndo[index] || ''} ${year}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* ─── Filter & Action Bar ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label className="form-label" style={{ fontWeight: 600, fontSize: '0.95rem', whiteSpace: 'nowrap' }}>Pilih Bulan Laporan:</label>
          <input
            type="month"
            className="form-input"
            value={month}
            onChange={e => setMonth(e.target.value)}
            style={{ width: '180px' }}
          />
        </div>
        <button 
          className="btn btn-primary" 
          onClick={handleExportPDF}
          disabled={loading || transactions.length === 0 || exporting}
        >
          {exporting ? '⚡ Membuat PDF...' : '📄 Unduh Laporan PDF'}
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Memuat data laporan...
        </div>
      ) : (
        /* ─── Printable Area ─── */
        <div 
          ref={reportRef} 
          className="card" 
          style={{ 
            padding: '40px',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: '32px',
            boxShadow: 'var(--shadow-lg)'
          }}
        >
          {/* Statement Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--border-color)', paddingBottom: '24px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '2rem' }}>💰</span>
                <span style={{ fontSize: '1.6rem', fontWeight: 800 }} className="gradient-text">FinanceFlow Statement</span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '6px', fontWeight: 500 }}>
                Laporan Arus Keuangan Bulanan Pribadi
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Periode Laporan</h4>
              <p style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)', marginTop: '4px' }}>
                {getMonthNameStr(month)}
              </p>
            </div>
          </div>

          {/* Statement Overview Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '20px',
            backgroundColor: 'var(--bg-app)',
            padding: '24px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700, letterSpacing: '0.5px' }}>TOTAL PEMASUKAN</span>
              <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--color-primary)', letterSpacing: '-0.3px' }}>
                {formatCurrency(summary.total_income)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', borderLeft: '1px solid var(--border-color)', paddingLeft: '20px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700, letterSpacing: '0.5px' }}>TOTAL PENGELUARAN</span>
              <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--color-danger)', letterSpacing: '-0.3px' }}>
                {formatCurrency(summary.total_expense)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', borderLeft: '1px solid var(--border-color)', paddingLeft: '20px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700, letterSpacing: '0.5px' }}>SALDO NETO</span>
              <span style={{
                fontSize: '1.35rem', 
                fontWeight: 800, 
                color: summary.balance >= 0 ? 'var(--color-primary)' : 'var(--color-danger)',
                letterSpacing: '-0.3px'
              }}>
                {formatCurrency(summary.balance)}
              </span>
            </div>
          </div>

          {/* Statement List of Transactions */}
          <div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '18px', letterSpacing: '-0.2px' }}>Rincian Transaksi</h4>
            {transactions.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-md)', fontWeight: 500 }}>
                Tidak ada riwayat transaksi pada periode bulan ini.
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th style={{ paddingBottom: '12px' }}>Tanggal</th>
                      <th style={{ paddingBottom: '12px' }}>Kategori</th>
                      <th style={{ paddingBottom: '12px' }}>Catatan</th>
                      <th style={{ paddingBottom: '12px', textAlign: 'right' }}>Jumlah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td style={{ fontWeight: 500 }}>
                          {new Date(tx.date).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </td>
                        <td>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: tx.category_color }} />
                            {tx.category_name}
                          </span>
                        </td>
                        <td style={{ color: tx.description ? 'var(--text-primary)' : 'var(--text-secondary)', fontStyle: tx.description ? 'normal' : 'italic' }}>
                          {tx.description || 'Tidak ada catatan'}
                        </td>
                        <td style={{
                          textAlign: 'right',
                          fontWeight: 700,
                          color: tx.type === 'income' ? 'var(--color-primary)' : 'var(--color-danger)'
                        }}>
                          {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount).replace('Rp', 'Rp ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Statement Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '24px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <span style={{ fontWeight: 500 }}>Laporan dibuat secara otomatis oleh FinanceFlow pada {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.</span>
            <span style={{ fontWeight: 700 }}>Tanda Tangan Tidak Diperlukan</span>
          </div>
        </div>
      )}
    </div>
  );
}

