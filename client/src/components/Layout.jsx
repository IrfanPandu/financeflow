import { useContext, useState, useEffect } from 'react';
import { Link, useLocation, Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import api from '../api/client';

export default function Layout() {
  const { user, loading, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [isOnline, setIsOnline] = useState(true);
  const location = useLocation();

  useEffect(() => {
    const checkBackendHealth = async () => {
      try {
        await api.get('/health');
        setIsOnline(true);
      } catch {
        setIsOnline(false);
      }
    };
    checkBackendHealth();
    const interval = setInterval(checkBackendHealth, 20000); // Check health every 20s
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        height: '100vh',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div className="status-dot" style={{ width: '16px', height: '16px', boxShadow: '0 0 12px var(--color-primary)' }} />
          <div style={{ fontSize: '1.1rem', fontWeight: 600, letterSpacing: '0.5px' }}>Memuat sesi FinanceFlow...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/transactions', label: 'Transaksi', icon: '💸' },
    { path: '/categories', label: 'Kategori', icon: '🏷️' },
    { path: '/reports', label: 'Laporan', icon: '📄' }
  ];

  return (
    <div className="app-wrapper animate-fade-in">
      {/* ─── Sidebar ─────────────────────────── */}
      <aside className="sidebar">
        <div>
          <div className="brand" style={{ justifyContent: 'flex-start' }}>
            <span style={{ fontSize: '2rem', filter: 'drop-shadow(0 4px 8px rgba(16, 185, 129, 0.3))' }}>💰</span>
            <span className="gradient-text">FinanceFlow</span>
          </div>
          <nav>
            <ul className="menu-list">
              {menuItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <li key={item.path} className={`menu-item ${isActive ? 'active' : ''}`}>
                    <Link to={item.path}>
                      <span style={{ fontSize: '1.25rem' }}>{item.icon}</span>
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Connection Status Card */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 14px',
            backgroundColor: 'var(--bg-app)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-color)',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)'
          }}>
            <span className={`status-dot ${isOnline ? '' : 'offline'}`} />
            <span>{isOnline ? 'Server Terhubung' : 'Server Terputus'}</span>
          </div>

          {/* Theme Toggle */}
          <button className="btn btn-secondary" onClick={toggleTheme} style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 16px' }}>
            <span>{theme === 'dark' ? '☀️ Mode Terang' : '🌙 Mode Gelap'}</span>
          </button>
          
          {/* Logout Button */}
          <button className="btn btn-danger" onClick={logout} style={{ width: '100%', justifyContent: 'center', padding: '10px 16px' }}>
            🚪 Keluar
          </button>
        </div>
      </aside>

      {/* ─── Main Content ────────────────────── */}
      <main className="main-content">
        {/* Topbar */}
        <div className="topbar">
          <div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Halo, <span className="gradient-text">{user.username}</span> 👋
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px' }}>
              Pantau dan kelola arus kas keuangan Anda di satu tempat.
            </p>
          </div>
          <div className="topbar-actions">
            <div className="user-badge" style={{ padding: '8px 18px' }}>
              <span style={{ filter: 'drop-shadow(0 2px 4px rgba(6, 182, 212, 0.2))' }}>👤</span>
              <span>{user.username}</span>
            </div>
          </div>
        </div>

        {/* Page Render */}
        <div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

