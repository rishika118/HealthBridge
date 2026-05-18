import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.container}>
      <div style={s.card}>
        <div style={s.logoArea}>
          <div style={s.logo}>H</div>
          <h1 style={s.title}>Health+</h1>
          <p style={s.subtitle}>Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={s.field}>
            <label style={s.label}>Email Address</label>
            <input style={s.input} type="email" placeholder="you@example.com"
              required value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <div style={s.field}>
            <label style={s.label}>Password</label>
            <input style={s.input} type="password" placeholder="••••••••"
              required value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })} />
          </div>
          <button type="submit" style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        

        <p style={s.footer}>
          Don't have an account?{' '}
          <Link to="/register" style={s.link}>Register here</Link>
        </p>
      </div>
    </div>
  );
}

const s = {
  container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)', padding: 24 },
  card:      { background: '#fff', borderRadius: 16, padding: 40, width: '100%', maxWidth: 420, boxShadow: '0 25px 50px rgba(0,0,0,0.25)' },
  logoArea:  { textAlign: 'center', marginBottom: 32 },
  logo:      { width: 56, height: 56, background: '#0ea5e9', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 22, margin: '0 auto 12px' },
  title:     { fontSize: 24, fontWeight: 700, color: '#0f172a', marginBottom: 4 },
  subtitle:  { color: '#64748b', fontSize: 14 },
  field:     { marginBottom: 16 },
  label:     { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 },
  input:     { width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', background: '#f8fafc' },
  btn:       { width: '100%', padding: '12px', background: '#0ea5e9', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer', marginTop: 8 },
  demoBox:   { background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: 16, marginTop: 20 },
  demoTitle: { fontSize: 12, fontWeight: 600, color: '#0369a1', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' },
  demoGrid:  { display: 'flex', gap: 8 },
  demoBtn:   { flex: 1, padding: '7px 4px', background: '#fff', border: '1px solid #bae6fd', borderRadius: 6, fontSize: 12, fontWeight: 600, color: '#0369a1', cursor: 'pointer' },
  footer:    { textAlign: 'center', fontSize: 13, color: '#64748b', marginTop: 20 },
  link:      { color: '#0ea5e9', fontWeight: 600 },
};