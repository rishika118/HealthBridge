import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationsAPI } from '../api';

const NAV_LINKS = {
  patient: [
    { path: '/dashboard', icon: '⊡', label: 'Dashboard' },
    { path: '/book-appointment', icon: '＋', label: 'Book Appointment' },
    { path: '/appointments', icon: '◷', label: 'My Appointments' },
    { path: '/history', icon: '📋', label: 'Medical History' },
  ],
  doctor: [
    { path: '/dashboard', icon: '⊡', label: 'Dashboard' },
    { path: '/appointments', icon: '◷', label: 'Appointments' },
    { path: '/schedule', icon: '📅', label: 'My Schedule' },
  ],
  admin: [
    { path: '/dashboard', icon: '⊡', label: 'Dashboard' },
    { path: '/appointments', icon: '◷', label: 'All Appointments' },
  ],
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    notificationsAPI.list()
      .then(({ data }) => setUnread(data.unread_count))
      .catch(() => {});
    const interval = setInterval(() => {
      notificationsAPI.list()
        .then(({ data }) => setUnread(data.unread_count))
        .catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const links = NAV_LINKS[user?.role] || [];
  const roleColors = { patient: '#0ea5e9', doctor: '#10b981', admin: '#8b5cf6' };
  const accentColor = roleColors[user?.role] || '#0ea5e9';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f0f4f8' }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 240 : 64,
        transition: 'width 0.2s',
        background: '#0f172a',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        height: '100vh',
        zIndex: 100,
        overflow: 'hidden'
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, background: accentColor,
              borderRadius: 8, display: 'flex', alignItems: 'center',
              justifyContent: 'center', flexShrink: 0
            }}>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>H</span>
            </div>
            {sidebarOpen && (
              <span style={{ color: '#fff', fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap' }}>
                Health+
              </span>
            )}
          </div>
        </div>

        {/* User Info */}
        {sidebarOpen && (
          <div style={{ padding: '16px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ background: `${accentColor}22`, borderRadius: 8, padding: '10px 12px' }}>
              <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                {user?.first_name} {user?.last_name}
              </p>
              <span style={{
                background: accentColor, color: '#fff', fontSize: 10,
                fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                textTransform: 'uppercase', letterSpacing: '0.5px'
              }}>
                {user?.role}
              </span>
            </div>
          </div>
        )}

        {/* Nav Links */}
        <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
          {links.map(link => {
            const active = location.pathname === link.path;
            return (
              <Link key={link.path} to={link.path} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', borderRadius: 8, marginBottom: 2,
                background: active ? `${accentColor}33` : 'transparent',
                color: active ? '#fff' : 'rgba(255,255,255,0.6)',
                fontSize: 13, fontWeight: active ? 600 : 400,
                transition: 'all 0.15s', whiteSpace: 'nowrap',
                borderLeft: active ? `3px solid ${accentColor}` : '3px solid transparent'
              }}>
                <span style={{ fontSize: 16, flexShrink: 0 }}>{link.icon}</span>
                {sidebarOpen && link.label}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div style={{ padding: '12px 8px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <button onClick={handleLogout} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            width: '100%', padding: '10px 12px', borderRadius: 8,
            border: 'none', cursor: 'pointer', background: 'transparent',
            color: 'rgba(255,255,255,0.5)', fontSize: 13,
            transition: 'all 0.15s', whiteSpace: 'nowrap'
          }}>
            <span style={{ fontSize: 16, flexShrink: 0 }}>↩</span>
            {sidebarOpen && 'Logout'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{
        flex: 1,
        marginLeft: sidebarOpen ? 240 : 64,
        transition: 'margin-left 0.2s',
        minHeight: '100vh'
      }}>
        {/* Top Bar */}
        <header style={{
          background: '#fff', borderBottom: '1px solid #e2e8f0',
          padding: '0 24px', height: 64,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 50
        }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            padding: 8, borderRadius: 8, fontSize: 18, color: '#64748b'
          }}>☰</button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ position: 'relative', padding: 8 }}>
              <span style={{ fontSize: 18 }}>🔔</span>
              {unread > 0 && (
                <span style={{
                  position: 'absolute', top: 4, right: 4,
                  background: '#ef4444', color: '#fff',
                  fontSize: 10, fontWeight: 700,
                  width: 16, height: 16, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </div>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: accentColor,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 700, fontSize: 14
            }}>
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
          </div>
        </header>

        <div style={{ padding: 24 }}>
          {children}
        </div>
      </main>
    </div>
  );
}