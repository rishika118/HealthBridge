import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { appointmentsAPI } from '../api';
import { format } from 'date-fns';

export default function ConsultationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [consultation, setConsultation] = useState(null);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [joined, setJoined]             = useState(false);

  useEffect(() => {
    appointmentsAPI.join(id)
      .then(({ data }) => setConsultation(data))
      .catch(err => setError(err.response?.data?.error || 'Failed to load consultation'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <Layout>
      <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>
        Loading consultation...
      </div>
    </Layout>
  );

  if (error) return (
    <Layout>
      <div style={{ textAlign: 'center', padding: 60 }}>
        <p style={{ fontSize: 40, marginBottom: 12 }}>⚠️</p>
        <p style={{ color: '#ef4444', fontSize: 15, marginBottom: 20 }}>{error}</p>
        <button onClick={() => navigate('/appointments')}
          style={{ background: '#0ea5e9', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          Back to Appointments
        </button>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="fade-in" style={{ maxWidth: 700, margin: '0 auto' }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a' }}>Video Consultation</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>Appointment #{id}</p>
        </div>

        {/* Consultation Details */}
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 24, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 20 }}>
            <div style={{ width: 56, height: 56, background: '#f0fdf4', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>
              📹
            </div>
            <div>
              <p style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                {consultation?.doctor_name && `Dr. ${consultation.doctor_name}`}
                {consultation?.patient_name && consultation.patient_name}
              </p>
              {consultation?.start_time && (
                <p style={{ fontSize: 14, color: '#64748b', marginTop: 2 }}>
                  📅 {format(new Date(consultation.start_time), 'MMMM d, yyyy • h:mm a')}
                </p>
              )}
            </div>
            <div style={{ marginLeft: 'auto' }}>
              <span style={{ background: '#f0fdf4', color: '#10b981', fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 20 }}>
                ● Confirmed
              </span>
            </div>
          </div>

          {/* Meeting Link Box */}
          <div style={{ background: '#f0f9ff', border: '1.5px solid #bae6fd', borderRadius: 10, padding: '16px 20px', marginBottom: 20 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: '#0369a1', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Meeting Link
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <p style={{ fontSize: 13, color: '#0f172a', fontFamily: 'monospace', flex: 1, wordBreak: 'break-all' }}>
                {consultation?.meeting_link}
              </p>
              <button
                onClick={() => { navigator.clipboard.writeText(consultation?.meeting_link); }}
                style={{ background: '#0ea5e9', color: '#fff', border: 'none', borderRadius: 7, padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}>
                Copy
              </button>
            </div>
          </div>

          {/* Video Interface Mock */}
          {!joined ? (
            <button onClick={() => setJoined(true)}
              style={{ width: '100%', padding: '14px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>
              📹 Join Video Consultation
            </button>
          ) : (
            <div>
              {/* Mock Video UI */}
              <div style={{ background: '#0f172a', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
                {/* Main video area */}
                <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 80, height: 80, background: '#1e3a5f', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, margin: '0 auto 12px' }}>
                      👨‍⚕️
                    </div>
                    <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
                      {consultation?.doctor_name || consultation?.patient_name}
                    </p>
                    <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 4 }}>
                      Connected
                    </p>
                  </div>
                  {/* Self view */}
                  <div style={{ position: 'absolute', bottom: 12, right: 12, width: 100, height: 75, background: '#1e293b', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid rgba(255,255,255,0.1)' }}>
                    <span style={{ fontSize: 24 }}>🙂</span>
                  </div>
                  {/* Live indicator */}
                  <div style={{ position: 'absolute', top: 12, left: 12, background: '#ef4444', borderRadius: 20, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 6, height: 6, background: '#fff', borderRadius: '50%' }} />
                    <span style={{ color: '#fff', fontSize: 11, fontWeight: 700 }}>LIVE</span>
                  </div>
                </div>

                {/* Controls */}
                <div style={{ padding: '14px 20px', display: 'flex', justifyContent: 'center', gap: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  {[
                    { icon: '🎤', label: 'Mute'       },
                    { icon: '📷', label: 'Camera'     },
                    { icon: '💬', label: 'Chat'       },
                    { icon: '🖥️', label: 'Share'      },
                  ].map(btn => (
                    <button key={btn.label}
                      style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: '8px 16px', color: '#fff', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {btn.icon} {btn.label}
                    </button>
                  ))}
                  <button onClick={() => setJoined(false)}
                    style={{ background: '#ef4444', border: 'none', borderRadius: 8, padding: '8px 20px', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                    ✕ End
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Instructions */}
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: 16 }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#92400e', marginBottom: 8 }}>📌 Before you join</p>
          <ul style={{ fontSize: 13, color: '#78350f', paddingLeft: 18, lineHeight: 2 }}>
            <li>Ensure your camera and microphone are working</li>
            <li>Find a quiet, well-lit location</li>
            <li>Have your medical history and current medications ready</li>
            <li>Join 2-3 minutes before your scheduled time</li>
          </ul>
        </div>

        <button onClick={() => navigate('/appointments')}
          style={{ marginTop: 20, padding: '10px 20px', border: '1.5px solid #e2e8f0', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 14, color: '#64748b' }}>
          ← Back to Appointments
        </button>
      </div>
    </Layout>
  );
}