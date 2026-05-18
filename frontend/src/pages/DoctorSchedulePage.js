import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { appointmentsAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format, addDays, addHours, startOfHour } from 'date-fns';

export default function DoctorSchedulePage() {
  const { user } = useAuth();
  const [slots, setSlots]       = useState([]);
  const [queue, setQueue]       = useState([]);
  const [loading, setLoading]   = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => { loadQueue(); }, []);

  const loadQueue = async () => {
    setLoading(true);
    try {
      const { data } = await appointmentsAPI.priorityQueue();
      setQueue(data.queue || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Generate next 7 days of slots (9am-5pm, 1hr each)
  const generateSlots = () => {
    const generated = [];
    const now = new Date();
    for (let day = 1; day <= 7; day++) {
      const date = addDays(now, day);
      for (let hour = 9; hour < 17; hour++) {
        const start = startOfHour(new Date(date.setHours(hour, 0, 0, 0)));
        const end   = addHours(start, 1);
        generated.push({ start_time: start.toISOString(), end_time: end.toISOString() });
      }
    }
    setSlots(generated);
  };

  const submitSlots = async () => {
    if (slots.length === 0) { toast.error('Generate slots first'); return; }
    setGenerating(true);
    try {
      const { data } = await appointmentsAPI.createSlots(slots);
      toast.success(`${data.slots.length} slots created!`);
      setSlots([]);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create slots');
    } finally {
      setGenerating(false);
    }
  };

  const priorityCounts = {
    high:   queue.filter(a => a.priority === 'high').length,
    medium: queue.filter(a => a.priority === 'medium').length,
    low:    queue.filter(a => a.priority === 'low').length,
  };

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a' }}>My Schedule</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
            Manage your availability and view today's priority queue
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Slot Generator */}
          <div style={card}>
            <h2 style={cardTitle}>Create Time Slots</h2>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>
              Generate available slots for the next 7 days (9am – 5pm, 1 hour each)
            </p>

            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              <button onClick={generateSlots}
                style={{ flex: 1, padding: '10px', background: '#f0f9ff', color: '#0ea5e9', border: '1.5px solid #bae6fd', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                📅 Generate 7-Day Slots
              </button>
              {slots.length > 0 && (
                <button onClick={submitSlots} disabled={generating}
                  style={{ flex: 1, padding: '10px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: generating ? 0.7 : 1 }}>
                  {generating ? 'Saving...' : `✓ Save ${slots.length} Slots`}
                </button>
              )}
            </div>

            {slots.length > 0 && (
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', marginBottom: 10 }}>
                  Preview ({slots.length} slots)
                </p>
                <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {slots.slice(0, 10).map((slot, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', background: '#f8fafc', borderRadius: 7, padding: '8px 12px', border: '1px solid #e2e8f0' }}>
                      <span style={{ fontSize: 12, color: '#0f172a', fontWeight: 500 }}>
                        {format(new Date(slot.start_time), 'EEE, MMM d')}
                      </span>
                      <span style={{ fontSize: 12, color: '#0ea5e9', fontWeight: 600 }}>
                        {format(new Date(slot.start_time), 'h:mm a')} – {format(new Date(slot.end_time), 'h:mm a')}
                      </span>
                    </div>
                  ))}
                  {slots.length > 10 && (
                    <p style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: 8 }}>
                      + {slots.length - 10} more slots...
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Priority Queue Summary */}
          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={cardTitle}>Today's Priority Queue</h2>
              <button onClick={loadQueue} style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: 7, padding: '5px 12px', fontSize: 12, cursor: 'pointer', color: '#64748b' }}>
                ↺ Refresh
              </button>
            </div>

            {/* Priority Counts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 20 }}>
              {[
                { label: 'High',   count: priorityCounts.high,   color: '#ef4444', bg: '#fef2f2' },
                { label: 'Medium', count: priorityCounts.medium, color: '#f59e0b', bg: '#fffbeb' },
                { label: 'Low',    count: priorityCounts.low,    color: '#10b981', bg: '#f0fdf4' },
              ].map(p => (
                <div key={p.label} style={{ background: p.bg, borderRadius: 10, padding: '12px', textAlign: 'center' }}>
                  <p style={{ fontSize: 22, fontWeight: 700, color: p.color }}>{p.count}</p>
                  <p style={{ fontSize: 11, color: p.color, fontWeight: 600 }}>{p.label}</p>
                </div>
              ))}
            </div>

            {loading ? (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: 20 }}>Loading queue...</p>
            ) : queue.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 30 }}>
                <p style={{ fontSize: 28, marginBottom: 8 }}>✅</p>
                <p style={{ color: '#94a3b8', fontSize: 14 }}>No appointments in queue today</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
                {queue.map((appt, i) => (
                  <div key={appt.id} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', borderRadius: 8, padding: '10px 12px', border: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', width: 20 }}>#{i + 1}</span>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{appt.patient_name}</p>
                      <p style={{ fontSize: 12, color: '#64748b' }}>
                        {appt.start_time ? format(new Date(appt.start_time), 'h:mm a') : 'TBD'}
                      </p>
                    </div>
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 20, textTransform: 'uppercase',
                      background: appt.priority === 'high' ? '#fef2f2' : appt.priority === 'medium' ? '#fffbeb' : '#f0fdf4',
                      color: appt.priority === 'high' ? '#ef4444' : appt.priority === 'medium' ? '#f59e0b' : '#10b981'
                    }}>
                      {appt.priority}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

const card     = { background: '#fff', borderRadius: 12, padding: '20px', border: '1px solid #e2e8f0' };
const cardTitle = { fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 4 };