import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const BLOOD_GROUPS    = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const SPECIALIZATIONS = ['Cardiology','Dermatology','General Practice','Neurology','Orthopedics','Pediatrics','Psychiatry','Radiology','Surgery','Oncology'];

export default function RegisterPage() {
  const [role, setRole]   = useState('patient');
  const [form, setForm]   = useState({ email:'', password:'', first_name:'', last_name:'', phone:'' });
  const [extra, setExtra] = useState({});
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const update      = (f, v) => setForm(p  => ({ ...p,  [f]: v }));
  const updateExtra = (f, v) => setExtra(p => ({ ...p,  [f]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register({ ...form, role, ...extra });
      toast.success('Account created! Welcome!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.container}>
      <div style={s.card}>
        <div style={s.header}>
          <div style={s.logo}>H+</div>
          <h1 style={s.title}>Create Account</h1>
          <p style={s.subtitle}>Join the Health+ platform</p>
        </div>

        <div style={s.roleRow}>
          {['patient','doctor'].map(r => (
            <button key={r} type="button" onClick={() => setRole(r)}
              style={{ ...s.roleBtn, ...(role === r ? s.roleBtnActive : {}) }}>
              {r === 'patient' ? '👤' : '⚕️'} {r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div style={s.grid2}>
            <Field label="First Name" value={form.first_name} onChange={v => update('first_name', v)} required />
            <Field label="Last Name"  value={form.last_name}  onChange={v => update('last_name',  v)} required />
          </div>
          <Field label="Email"    type="email"    value={form.email}    onChange={v => update('email',    v)} required />
          <Field label="Password" type="password" value={form.password} onChange={v => update('password', v)} placeholder="Min 8 chars, 1 uppercase, 1 number" required />
          <Field label="Phone"    type="tel"      value={form.phone}    onChange={v => update('phone',    v)} />

          {role === 'patient' && <>
            <div style={s.grid2}>
              <Field label="Date of Birth" type="date" value={extra.date_of_birth || ''} onChange={v => updateExtra('date_of_birth', v)} />
              <div style={s.field}>
                <label style={s.label}>Blood Group</label>
                <select style={s.input} value={extra.blood_group || ''} onChange={e => updateExtra('blood_group', e.target.value)}>
                  <option value="">Select</option>
                  {BLOOD_GROUPS.map(bg => <option key={bg}>{bg}</option>)}
                </select>
              </div>
            </div>
            <Field label="Emergency Contact" value={extra.emergency_contact || ''} onChange={v => updateExtra('emergency_contact', v)} />
            <Field label="Allergies"         value={extra.allergies || ''}         onChange={v => updateExtra('allergies', v)} />
          </>}

          {role === 'doctor' && <>
            <div style={s.field}>
              <label style={s.label}>Specialization *</label>
              <select style={s.input} value={extra.specialization || ''} onChange={e => updateExtra('specialization', e.target.value)} required>
                <option value="">Select specialization</option>
                {SPECIALIZATIONS.map(sp => <option key={sp}>{sp}</option>)}
              </select>
            </div>
            <Field label="License Number *" value={extra.license_number || ''} onChange={v => updateExtra('license_number', v)} required />
            <div style={s.grid2}>
              <Field label="Years Experience"    type="number" value={extra.years_experience  || ''} onChange={v => updateExtra('years_experience',  v)} />
              <Field label="Consultation Fee(Rs.)" type="number" value={extra.consultation_fee  || ''} onChange={v => updateExtra('consultation_fee',   v)} />
            </div>
            <div style={s.field}>
              <label style={s.label}>Bio</label>
              <textarea style={{ ...s.input, height: 80, resize: 'vertical' }}
                value={extra.bio || ''} onChange={e => updateExtra('bio', e.target.value)}
                placeholder="Brief professional bio..." />
            </div>
          </>}

          <button type="submit" style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={s.footer}>
          Already have an account? <Link to="/login" style={s.link}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}

const Field = ({ label, type = 'text', value, onChange, placeholder, required }) => (
  <div style={s.field}>
    <label style={s.label}>{label}{required && ' *'}</label>
    <input style={s.input} type={type} value={value} placeholder={placeholder}
      onChange={e => onChange(e.target.value)} required={required} />
  </div>
);

const s = {
  container:    { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)', padding:24 },
  card:         { background:'#fff', borderRadius:16, padding:40, width:'100%', maxWidth:500, boxShadow:'0 25px 50px rgba(0,0,0,0.25)' },
  header:       { textAlign:'center', marginBottom:24 },
  logo:         { width:48, height:48, background:'#10b981', borderRadius:12, display:'inline-flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:16, marginBottom:10 },
  title:        { fontSize:22, fontWeight:700, color:'#0f172a', marginBottom:4 },
  subtitle:     { color:'#64748b', fontSize:14 },
  roleRow:      { display:'flex', gap:8, marginBottom:20 },
  roleBtn:      { flex:1, padding:'10px', border:'1.5px solid #e2e8f0', borderRadius:8, background:'#f8fafc', cursor:'pointer', fontSize:14, fontWeight:500, color:'#64748b' },
  roleBtnActive:{ background:'#f0fdf4', borderColor:'#10b981', color:'#059669', fontWeight:700 },
  grid2:        { display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 },
  field:        { marginBottom:14 },
  label:        { display:'block', fontSize:12, fontWeight:600, color:'#374151', marginBottom:5, textTransform:'uppercase', letterSpacing:'0.3px' },
  input:        { width:'100%', padding:'9px 12px', border:'1.5px solid #e2e8f0', borderRadius:7, fontSize:14, outline:'none', background:'#f8fafc', fontFamily:'inherit' },
  btn:          { width:'100%', padding:'12px', background:'#10b981', color:'#fff', border:'none', borderRadius:8, fontSize:15, fontWeight:600, cursor:'pointer', marginTop:8 },
  footer:       { textAlign:'center', fontSize:13, color:'#64748b', marginTop:20 },
  link:         { color:'#10b981', fontWeight:600 },
};