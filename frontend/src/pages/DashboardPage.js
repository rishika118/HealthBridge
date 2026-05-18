import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { appointmentsAPI, notificationsAPI, recordsAPI } from '../api';
import { format } from 'date-fns';

export default function DashboardPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [records, setRecords]   = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptRes, notifRes] = await Promise.all([
          appointmentsAPI.myAppointments(),
          notificationsAPI.list(),
        ]);
        setAppointments(apptRes.data.appointments || []);
        setNotifications(notifRes.data.notifications || []);
        if (user?.role === 'patient') {
          const recRes = await recordsAPI.myRecords();
          setRecords(recRes.data.medical_records || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const upcoming = appointments.filter(a => a.status === 'confirmed').slice(0, 5);
  const unread   = notifications.filter(n => !n.is_read).length;

  if (loading) return (
    <Layout>
      <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>Loading...</div>
    </Layout>
  );

  return (
    <Layout>
      <div className="fade-in">
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
            Hello, {user?.first_name} 
          </h1>
          <p style={{ color: '#64748b', fontSize: 15 }}>
            {new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
          </p>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:16, marginBottom:28 }}>
          <StatCard icon="📅" label="Total Appointments"    value={appointments.length}                                              color="#0ea5e9" />
          <StatCard icon="✅" label="Confirmed"             value={appointments.filter(a => a.status === 'confirmed').length}        color="#10b981" />
          <StatCard icon="🔔" label="Unread Notifications"  value={unread}                                                           color="#f59e0b" />
          {user?.role === 'patient' && <StatCard icon="📋" label="Medical Records" value={records.length}                           color="#8b5cf6" />}
          {user?.role === 'doctor'  && <StatCard icon="👥" label="Total Patients"  value={new Set(appointments.map(a => a.patient_id)).size} color="#8b5cf6" />}
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
          {/* Upcoming Appointments */}
          <div style={card}>
            <div style={cardHeader}>
              <h2 style={cardTitle}>Upcoming Appointments</h2>
              <Link to="/appointments" style={viewAll}>View all →</Link>
            </div>
            {upcoming.length === 0 ? (
              <div style={{ textAlign:'center', padding:'32px 16px' }}>
                <p style={{ fontSize:32, marginBottom:8 }}>📅</p>
                <p style={{ color:'#94a3b8', fontSize:14, marginBottom: user?.role === 'patient' ? 16 : 0 }}>No upcoming appointments</p>
                {user?.role === 'patient' && (
                  <Link to="/book-appointment" style={{ display:'inline-block', background:'#0ea5e9', color:'#fff', padding:'8px 20px', borderRadius:8, fontSize:13, fontWeight:600 }}>
                    Book Appointment
                  </Link>
                )}
              </div>
            ) : (
              upcoming.map(appt => (
                <div key={appt.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid #f1f5f9' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:38, height:38, background:'#f0f9ff', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>🩺</div>
                    <div>
                      <p style={{ fontWeight:600, fontSize:13, color:'#0f172a', marginBottom:2 }}>
                        {user?.role === 'patient' ? `Dr. ${appt.doctor_name}` : appt.patient_name}
                      </p>
                      <p style={{ fontSize:12, color:'#64748b' }}>
                        {appt.start_time ? format(new Date(appt.start_time), 'MMM d, yyyy • h:mm a') : 'TBD'}
                      </p>
                    </div>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:4 }}>
                    <span style={{ background: appt.priority === 'high' ? '#fef2f2' : appt.priority === 'medium' ? '#fffbeb' : '#f0fdf4', color: appt.priority === 'high' ? '#ef4444' : appt.priority === 'medium' ? '#f59e0b' : '#10b981', fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:20, textTransform:'uppercase' }}>
                      {appt.priority}
                    </span>
                    <Link to={`/consultation/${appt.id}`} style={{ background:'#0ea5e9', color:'#fff', fontSize:11, fontWeight:700, padding:'4px 12px', borderRadius:6 }}>
                      Join
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Notifications */}
          <div style={card}>
            <div style={cardHeader}>
              <h2 style={cardTitle}>Notifications</h2>
              {unread > 0 && <span style={{ background:'#ef4444', color:'#fff', fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:20 }}>{unread} new</span>}
            </div>
            {notifications.length === 0 ? (
              <div style={{ textAlign:'center', padding:'32px 16px' }}>
                <p style={{ fontSize:32, marginBottom:8 }}>🔔</p>
                <p style={{ color:'#94a3b8', fontSize:14 }}>No notifications yet</p>
              </div>
            ) : (
              notifications.slice(0, 5).map(n => (
                <div key={n.id} style={{ display:'flex', gap:10, padding:'10px 8px', borderRadius:8, marginBottom:4, background: n.is_read ? 'transparent' : '#f0f9ff' }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background: n.is_read ? '#e2e8f0' : '#0ea5e9', flexShrink:0, marginTop:4 }} />
                  <div>
                    <p style={{ fontSize:13, fontWeight: n.is_read ? 400 : 600, color:'#0f172a', marginBottom:2 }}>{n.title}</p>
                    <p style={{ fontSize:12, color:'#64748b' }}>{n.message}</p>
                    <p style={{ fontSize:11, color:'#94a3b8', marginTop:3 }}>
                      {format(new Date(n.created_at), 'MMM d • h:mm a')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Medical Records - patients only */}
        {user?.role === 'patient' && records.length > 0 && (
          <div style={{ ...card, marginTop:20 }}>
            <div style={cardHeader}>
              <h2 style={cardTitle}>Recent Medical Records</h2>
              <Link to="/history" style={viewAll}>View all →</Link>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(240px, 1fr))', gap:12 }}>
              {records.slice(0, 3).map(r => (
                <div key={r.id} style={{ background:'#f8fafc', borderRadius:10, padding:'14px 16px', border:'1px solid #e2e8f0' }}>
                  <p style={{ fontSize:12, color:'#64748b', marginBottom:4 }}>
                    {format(new Date(r.record_date), 'MMM d, yyyy')}
                  </p>
                  <p style={{ fontSize:13, fontWeight:600, color:'#0f172a', marginBottom:6 }}>{r.diagnosis}</p>
                  {r.prescription && <p style={{ fontSize:12, color:'#64748b' }}>💊 {r.prescription.slice(0, 60)}...</p>}
                  <p style={{ fontSize:12, color:'#0ea5e9', marginTop:6 }}>Dr. {r.doctor_name}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div style={{ ...card, marginTop:20 }}>
          <h2 style={{ ...cardTitle, marginBottom:16 }}>Quick Actions</h2>
          <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
            {user?.role === 'patient' && <>
              <QuickAction to="/book-appointment" color="#0ea5e9" icon="＋" label="Book Appointment" />
              <QuickAction to="/history"          color="#8b5cf6" icon="📋" label="Medical History"  />
            </>}
            {user?.role === 'doctor' && <>
              <QuickAction to="/schedule"     color="#10b981" icon="📅" label="Manage Schedule"   />
              <QuickAction to="/appointments" color="#0ea5e9" icon="👥" label="Patient Queue"      />
            </>}
            <QuickAction to="/appointments" color="#f59e0b" icon="◷" label="All Appointments" />
          </div>
        </div>
      </div>
    </Layout>
  );
}

const StatCard = ({ icon, label, value, color }) => (
  <div style={{ background:'#fff', borderRadius:12, padding:'18px 20px', border:'1px solid #e2e8f0', display:'flex', alignItems:'center', gap:14 }}>
    <div style={{ width:44, height:44, borderRadius:10, background:`${color}18`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>{icon}</div>
    <div>
      <p style={{ fontSize:26, fontWeight:700, color:'#0f172a', lineHeight:1 }}>{value}</p>
      <p style={{ fontSize:12, color:'#64748b', marginTop:3 }}>{label}</p>
    </div>
  </div>
);

const QuickAction = ({ to, color, icon, label }) => (
  <Link to={to} style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 18px', background:`${color}15`, borderRadius:8, color, fontSize:13, fontWeight:600, border:`1px solid ${color}30` }}>
    <span style={{ fontSize:16 }}>{icon}</span> {label}
  </Link>
);

const card       = { background:'#fff', borderRadius:12, padding:'20px', border:'1px solid #e2e8f0' };
const cardHeader = { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 };
const cardTitle  = { fontSize:15, fontWeight:700, color:'#0f172a' };
const viewAll    = { fontSize:12, color:'#0ea5e9', fontWeight:600 };