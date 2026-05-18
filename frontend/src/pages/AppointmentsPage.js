import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { appointmentsAPI, recordsAPI, getAvatarUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const STATUS_CFG = {
  confirmed: { bg: '#f0fdf4', color: '#10b981', label: 'Confirmed' },
  pending:   { bg: '#fffbeb', color: '#f59e0b', label: 'Pending'   },
  cancelled: { bg: '#fef2f2', color: '#ef4444', label: 'Cancelled' },
  completed: { bg: '#eef2ff', color: '#6366f1', label: 'Completed' },
};

const PRIORITY_CFG = {
  high:   { color: '#ef4444', bg: '#fef2f2', label: '🔴 High',   strip: '#ef4444' },
  medium: { color: '#f59e0b', bg: '#fffbeb', label: '🟡 Medium', strip: '#f59e0b' },
  low:    { color: '#10b981', bg: '#f0fdf4', label: '🟢 Low',    strip: '#10b981' },
};

const DoctorAvatar = ({ name, size = 40 }) => (
  <img
    src={getAvatarUrl(name)}
    alt={name}
    style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0', background: '#f0fdf4', flexShrink: 0 }}
    onError={e => { e.target.style.display = 'none'; }}
  />
);

const InfoBox = ({ icon, label, value, highlight }) => (
  <div style={{ background: highlight ? '#f0f9ff' : '#f8fafc', borderRadius: 8, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
    <span style={{ fontSize: 16 }}>{icon}</span>
    <div>
      <p style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase' }}>{label}</p>
      <p style={{ fontSize: 13, color: highlight ? '#0ea5e9' : '#0f172a', fontWeight: highlight ? 700 : 600 }}>{value}</p>
    </div>
  </div>
);

// ─── VIDEO STATUS BADGE ───────────────────────────────────────────────────────
const VideoStatusBadge = ({ requested, linkSent, meetingLink }) => {
  if (linkSent && meetingLink) {
    return (
      <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: 10, padding: '12px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: 18 }}>📹</span>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#15803d' }}>Video Link Ready!</p>
        </div>
        <a href={meetingLink} target="_blank" rel="noreferrer"
          style={{ display: 'block', background: '#10b981', color: '#fff', borderRadius: 8, padding: '9px 14px', fontSize: 12, fontWeight: 700, textAlign: 'center', marginBottom: 6 }}>
          🎥 Join Video Consultation
        </a>
        <p style={{ fontSize: 11, color: '#64748b', wordBreak: 'break-all' }}>{meetingLink}</p>
      </div>
    );
  }
  if (requested) {
    return (
      <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 16 }}>⏳</span>
        <div>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#92400e' }}>Video Requested</p>
          <p style={{ fontSize: 11, color: '#78350f' }}>Awaiting doctor confirmation</p>
        </div>
      </div>
    );
  }
  return null;
};

// ─── DOCTOR VIEW ──────────────────────────────────────────────────────────────
function DoctorAppointments({ appointments, loading, filter, setFilter, load }) {
  const [videoStatuses, setVideoStatuses]   = useState({});
  const [sendingVideo, setSendingVideo]     = useState({});
  const [completeModal, setCompleteModal]   = useState(null);
  const [notesForm, setNotesForm]           = useState({ diagnosis: '', prescription: '', notes: '', follow_up_date: '' });
  const [savingNotes, setSavingNotes]       = useState(false);
  const [savedRecords, setSavedRecords]     = useState({});

  const loadVideoStatuses = useCallback(async () => {
    const confirmed = appointments.filter(a => a.status === 'confirmed');
    const results   = await Promise.allSettled(
      confirmed.map(a => appointmentsAPI.getVideoStatus(a.id))
    );
    const statuses = {};
    confirmed.forEach((a, i) => {
      if (results[i].status === 'fulfilled') {
        statuses[a.id] = results[i].value.data;
      }
    });
    setVideoStatuses(statuses);
  }, [appointments]);

  useEffect(() => {
    if (appointments.length > 0) {
      loadVideoStatuses();
      const interval = setInterval(loadVideoStatuses, 10000);
      return () => clearInterval(interval);
    }
  }, [appointments, loadVideoStatuses]);

  // Open the complete modal — pre-check if a record already exists
  const handleMarkComplete = async (appt) => {
    setNotesForm({ diagnosis: '', prescription: '', notes: '', follow_up_date: '' });
    try {
      const { data } = await recordsAPI.getForAppointment(appt.id);
      if (data.record) {
        setNotesForm({
          diagnosis:      data.record.diagnosis      || '',
          prescription:   data.record.prescription   || '',
          notes:          data.record.notes          || '',
          follow_up_date: data.record.follow_up_date
            ? data.record.follow_up_date.slice(0, 10)
            : '',
        });
      }
    } catch (e) {}
    setCompleteModal(appt);
  };

  const saveAndComplete = async () => {
    if (!notesForm.diagnosis.trim()) {
      toast.error('Diagnosis is required');
      return;
    }
    setSavingNotes(true);
    try {
      await recordsAPI.createForAppointment(completeModal.id, notesForm);
      setSavedRecords(prev => ({ ...prev, [completeModal.id]: true }));
      toast.success('Appointment completed and record saved!');
      setCompleteModal(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSendVideoLink = async (apptId) => {
    setSendingVideo(prev => ({ ...prev, [apptId]: true }));
    try {
      const { data } = await appointmentsAPI.sendVideoLink(apptId);
      toast.success('Video link sent to patient!');
      setVideoStatuses(prev => ({
        ...prev,
        [apptId]: { video_requested: false, video_link_sent: true, meeting_link: data.meeting_link }
      }));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send link');
    } finally {
      setSendingVideo(prev => ({ ...prev, [apptId]: false }));
    }
  };

  const priorityCounts = {
    high:   appointments.filter(a => a.priority === 'high'   && a.status === 'confirmed').length,
    medium: appointments.filter(a => a.priority === 'medium' && a.status === 'confirmed').length,
    low:    appointments.filter(a => a.priority === 'low'    && a.status === 'confirmed').length,
    total:  appointments.filter(a => a.status === 'confirmed').length,
  };

  const videoRequestCount = Object.values(videoStatuses).filter(v => v?.video_requested).length;

  const grouped = {};
  appointments.forEach(a => {
    const key = a.start_time ? format(new Date(a.start_time), 'yyyy-MM-dd') : 'unscheduled';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(a);
  });

  return (
    <div className="fade-in">

      {/* ── COMPLETE + RECORD MODAL ── */}
      {completeModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 540, boxShadow: '0 25px 60px rgba(0,0,0,0.3)', overflow: 'hidden' }}>

            {/* Modal header */}
            <div style={{ background: '#0f172a', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                  Mark as complete
                </p>
                <h2 style={{ color: '#fff', fontSize: 16, fontWeight: 700, margin: 0 }}>
                  Post-Consultation Record
                </h2>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 }}>
                  Patient: {completeModal.patient_name} · Token #{String(completeModal.id).padStart(3,'0')}
                </p>
              </div>
              <button onClick={() => setCompleteModal(null)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', color: '#fff', fontSize: 18 }}>✕</button>
            </div>

            {/* Modal body */}
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Diagnosis */}
              <div>
                <label style={mLabel}>
                  Diagnosis <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <textarea
                  style={{ ...mInput, borderColor: notesForm.diagnosis ? '#e2e8f0' : '#fca5a5' }}
                  rows={2}
                  placeholder="e.g. Viral fever, Hypertension stage 1..."
                  value={notesForm.diagnosis}
                  onChange={e => setNotesForm(f => ({ ...f, diagnosis: e.target.value }))}
                />
              </div>

              {/* Prescription */}
              <div>
                <label style={mLabel}>Prescription</label>
                <textarea
                  style={mInput}
                  rows={3}
                  placeholder="Medication name · dosage · frequency&#10;e.g. Paracetamol 500mg · twice daily · 5 days"
                  value={notesForm.prescription}
                  onChange={e => setNotesForm(f => ({ ...f, prescription: e.target.value }))}
                />
              </div>

              {/* Notes */}
              <div>
                <label style={mLabel}>Doctor Notes</label>
                <textarea
                  style={mInput}
                  rows={2}
                  placeholder="Additional observations, lifestyle advice..."
                  value={notesForm.notes}
                  onChange={e => setNotesForm(f => ({ ...f, notes: e.target.value }))}
                />
              </div>

              {/* Follow-up */}
              <div>
                <label style={mLabel}>Follow-up Date <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span></label>
                <input
                  type="date"
                  style={{ ...mInput, height: 40, resize: 'none' }}
                  value={notesForm.follow_up_date}
                  onChange={e => setNotesForm(f => ({ ...f, follow_up_date: e.target.value }))}
                />
              </div>

              {/* Info note */}
              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '10px 14px', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <span style={{ fontSize: 16 }}>ℹ️</span>
                <p style={{ fontSize: 12, color: '#0369a1', lineHeight: 1.6 }}>
                  This record will appear in the patient's Medical History page immediately after saving.
                </p>
              </div>
            </div>

            {/* Modal footer */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: 10 }}>
              <button
                onClick={() => setCompleteModal(null)}
                style={{ flex: 1, padding: '11px', border: '1.5px solid #e2e8f0', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 14, color: '#64748b', fontFamily: 'inherit' }}>
                Cancel
              </button>
              <button
                onClick={saveAndComplete}
                disabled={savingNotes}
                style={{ flex: 2, padding: '11px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', opacity: savingNotes ? 0.7 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                {savingNotes ? 'Saving...' : '✓ Complete & Save Record'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a' }}>Patient Queue</h1>
        <p style={{ color: '#64748b', fontSize: 14, marginTop: 2 }}>
          In-person appointments sorted by triage priority
        </p>
      </div>

      {/* Priority Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Total Today',     count: priorityCounts.total,  color: '#0ea5e9', bg: '#f0f9ff', icon: '📅' },
          { label: 'High Priority',   count: priorityCounts.high,   color: '#ef4444', bg: '#fef2f2', icon: '🔴' },
          { label: 'Medium Priority', count: priorityCounts.medium, color: '#f59e0b', bg: '#fffbeb', icon: '🟡' },
          { label: 'Low Priority',    count: priorityCounts.low,    color: '#10b981', bg: '#f0fdf4', icon: '🟢' },
          { label: 'Video Requests',  count: videoRequestCount,     color: '#8b5cf6', bg: '#f5f3ff', icon: '📹' },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 12, padding: '14px 16px', border: `1px solid ${s.color}25` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ fontSize: 26, fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.count}</p>
                <p style={{ fontSize: 11, color: s.color, marginTop: 4, fontWeight: 500 }}>{s.label}</p>
              </div>
              <span style={{ fontSize: 20 }}>{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Video Alert Banner */}
      {videoRequestCount > 0 && (
        <div style={{ background: '#f5f3ff', border: '1.5px solid #c4b5fd', borderRadius: 10, padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 24 }}>📹</span>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#6d28d9' }}>
              {videoRequestCount} patient{videoRequestCount > 1 ? 's have' : ' has'} requested video consultation
            </p>
            <p style={{ fontSize: 12, color: '#7c3aed' }}>Scroll down to find highlighted appointments.</p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 4, borderRadius: 10, marginBottom: 20, width: 'fit-content' }}>
        {['all', 'confirmed', 'pending', 'completed', 'cancelled'].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            padding: '7px 16px', borderRadius: 7, border: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: filter === f ? 600 : 400,
            background: filter === f ? '#fff' : 'transparent',
            color: filter === f ? '#0f172a' : '#64748b',
            boxShadow: filter === f ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            textTransform: 'capitalize'
          }}>{f}</button>
        ))}
      </div>

      {/* Queue */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>Loading queue...</div>
      ) : appointments.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>✅</p>
          <p style={{ color: '#94a3b8', fontSize: 15 }}>No appointments found</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {Object.entries(grouped).map(([dateKey, appts]) => (
            <div key={dateKey}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ background: '#0f172a', color: '#fff', borderRadius: 8, padding: '4px 14px', fontSize: 12, fontWeight: 700 }}>
                  {dateKey === 'unscheduled' ? 'Unscheduled' : format(new Date(dateKey), 'EEEE, MMMM d, yyyy')}
                </div>
                <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{appts.length} patient{appts.length > 1 ? 's' : ''}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {appts.map((appt, idx) => {
                  const sc      = STATUS_CFG[appt.status]     || STATUS_CFG.pending;
                  const pc      = PRIORITY_CFG[appt.priority] || PRIORITY_CFG.low;
                  const vstat   = videoStatuses[appt.id] || {};
                  const hasReq  = vstat.video_requested;
                  const hasSent = vstat.video_link_sent;
                  const isDone  = savedRecords[appt.id];

                  return (
                    <div key={appt.id} style={{ background: '#fff', borderRadius: 12, border: `1.5px solid ${hasReq ? '#c4b5fd' : '#e2e8f0'}`, overflow: 'hidden' }}>
                      <div style={{ height: 4, background: hasReq ? '#8b5cf6' : pc.strip }} />

                      <div style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>

                          {/* Left: Patient Info */}
                          <div style={{ display: 'flex', gap: 14, flex: 1 }}>
                            <div style={{ width: 48, height: 48, borderRadius: '50%', background: pc.bg, border: `2px solid ${pc.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <span style={{ fontSize: 15, fontWeight: 800, color: pc.color }}>
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                            </div>

                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                                <p style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>{appt.patient_name}</p>
                                <span style={{ background: sc.bg, color: sc.color, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, textTransform: 'uppercase' }}>{sc.label}</span>
                                <span style={{ background: pc.bg, color: pc.color, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, textTransform: 'uppercase' }}>{appt.priority}</span>
                                {hasReq && !hasSent && (
                                  <span style={{ background: '#f5f3ff', color: '#7c3aed', fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, border: '1px solid #c4b5fd' }}>
                                    📹 Video Requested
                                  </span>
                                )}
                                {hasSent && (
                                  <span style={{ background: '#f0fdf4', color: '#15803d', fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, border: '1px solid #86efac' }}>
                                    ✅ Link Sent
                                  </span>
                                )}
                                {isDone && (
                                  <span style={{ background: '#eef2ff', color: '#6366f1', fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, border: '1px solid #c7d2fe' }}>
                                    ✓ Record Saved
                                  </span>
                                )}
                              </div>

                              <div style={{ display: 'flex', gap: 16, marginBottom: 10, flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontSize: 14 }}>🕐</span>
                                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                                    {appt.start_time ? format(new Date(appt.start_time), 'h:mm a') : 'TBD'}
                                  </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontSize: 14 }}>🎫</span>
                                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0ea5e9' }}>
                                    Token #{String(appt.id).padStart(3, '0')}
                                  </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontSize: 14 }}>🏥</span>
                                  <span style={{ fontSize: 13, color: '#64748b' }}>In-Person</span>
                                </div>
                              </div>

                              {appt.symptoms && (
                                <div style={{ background: '#fafafa', borderRadius: 8, padding: '8px 12px', borderLeft: `3px solid ${pc.color}` }}>
                                  <p style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>Symptoms</p>
                                  <p style={{ fontSize: 13, color: '#374151' }}>{appt.symptoms}</p>
                                </div>
                              )}

                              {hasSent && vstat.meeting_link && (
                                <div style={{ marginTop: 10, background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, padding: '8px 12px' }}>
                                  <p style={{ fontSize: 11, color: '#15803d', fontWeight: 600, marginBottom: 2 }}>✅ Video link sent</p>
                                  <p style={{ fontSize: 11, color: '#64748b', wordBreak: 'break-all' }}>{vstat.meeting_link}</p>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Right: Doctor Actions */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 160 }}>

                            {appt.status === 'confirmed' && (
                              <>
                                {/* MARK COMPLETE — opens modal */}
                                <button
                                  onClick={() => handleMarkComplete(appt)}
                                  style={{ background: '#10b981', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                                  ✓ Mark Complete
                                </button>

                                {/* SEND VIDEO LINK */}
                                {!hasSent && (
                                  <button
                                    onClick={() => handleSendVideoLink(appt.id)}
                                    disabled={sendingVideo[appt.id]}
                                    style={{ background: hasReq ? '#7c3aed' : '#f8fafc', color: hasReq ? '#fff' : '#64748b', border: hasReq ? 'none' : '1px solid #e2e8f0', borderRadius: 8, padding: '9px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: sendingVideo[appt.id] ? 0.7 : 1, boxShadow: hasReq ? '0 2px 8px rgba(124,58,237,0.3)' : 'none' }}>
                                    {sendingVideo[appt.id] ? '...' : '📹 Send Video Link'}
                                  </button>
                                )}

                                {hasSent && (
                                  <button
                                    onClick={() => handleSendVideoLink(appt.id)}
                                    disabled={sendingVideo[appt.id]}
                                    style={{ background: '#f0fdf4', color: '#15803d', border: '1px solid #86efac', borderRadius: 8, padding: '9px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                                    🔄 Resend Link
                                  </button>
                                )}
                              </>
                            )}

                            {(appt.status === 'completed' || isDone) && (
                              <div style={{ background: '#eef2ff', borderRadius: 8, padding: '9px 14px', textAlign: 'center' }}>
                                <p style={{ fontSize: 12, color: '#6366f1', fontWeight: 600 }}>✓ Completed</p>
                              </div>
                            )}

                            {appt.status === 'cancelled' && (
                              <div style={{ background: '#fef2f2', borderRadius: 8, padding: '9px 14px', textAlign: 'center' }}>
                                <p style={{ fontSize: 12, color: '#ef4444', fontWeight: 600 }}>✕ Cancelled</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ background: '#f8fafc', borderTop: '1px solid #f1f5f9', padding: '8px 20px', display: 'flex', justifyContent: 'space-between' }}>
                        <p style={{ fontSize: 11, color: '#94a3b8' }}>Booked: {format(new Date(appt.created_at), 'MMM d, yyyy')}</p>
                        <p style={{ fontSize: 11, color: '#94a3b8' }}>ID: #{appt.id}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── PATIENT VIEW ─────────────────────────────────────────────────────────────
function PatientAppointments({ appointments, loading, filter, setFilter, load }) {
  const [videoStatuses, setVideoStatuses] = useState({});
  const [requesting, setRequesting]       = useState({});

  // Poll video statuses every 8 seconds so patient sees link appear
  const loadVideoStatuses = useCallback(async () => {
    const confirmed = appointments.filter(a => a.status === 'confirmed');
    const results   = await Promise.allSettled(
      confirmed.map(a => appointmentsAPI.getVideoStatus(a.id))
    );
    const statuses = {};
    confirmed.forEach((a, i) => {
      if (results[i].status === 'fulfilled') {
        statuses[a.id] = results[i].value.data;
      }
    });
    setVideoStatuses(statuses);
  }, [appointments]);

  useEffect(() => {
    if (appointments.length > 0) {
      loadVideoStatuses();
      // Poll every 8s so patient sees the link appear quickly
      const interval = setInterval(loadVideoStatuses, 8000);
      return () => clearInterval(interval);
    }
  }, [appointments, loadVideoStatuses]);

  const handleVideoRequest = async (id) => {
    setRequesting(prev => ({ ...prev, [id]: true }));
    try {
      await appointmentsAPI.requestVideo(id);
      toast.success('Video consultation requested! Doctor will send you a link shortly.');
      setVideoStatuses(prev => ({
        ...prev,
        [id]: { ...prev[id], video_requested: true, video_link_sent: false }
      }));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to request');
    } finally {
      setRequesting(prev => ({ ...prev, [id]: false }));
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await appointmentsAPI.cancel(id);
      toast.success('Appointment cancelled');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel');
    }
  };

  const grouped = {};
  appointments.forEach(a => {
    const key = a.start_time ? format(new Date(a.start_time), 'yyyy-MM-dd') : 'unscheduled';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(a);
  });

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a' }}>My Appointments</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 2 }}>Your scheduled in-person visits</p>
        </div>
        <Link to="/book-appointment" style={{ background: '#0ea5e9', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 700 }}>
          + Book Appointment
        </Link>
      </div>

      <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 10, padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 20 }}>🏥</span>
        <div>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#0369a1' }}>In-Person Appointments</p>
          <p style={{ fontSize: 12, color: '#0369a1' }}>Arrive 10 minutes early. Video consultation available on request.</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 4, borderRadius: 10, marginBottom: 20, width: 'fit-content' }}>
        {['all', 'confirmed', 'pending', 'cancelled', 'completed'].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            padding: '7px 16px', borderRadius: 7, border: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: filter === f ? 600 : 400,
            background: filter === f ? '#fff' : 'transparent',
            color: filter === f ? '#0f172a' : '#64748b',
            boxShadow: filter === f ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            textTransform: 'capitalize'
          }}>{f}</button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>Loading...</div>
      ) : appointments.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>📅</p>
          <p style={{ color: '#94a3b8', fontSize: 15, marginBottom: 16 }}>No appointments found</p>
          <Link to="/book-appointment" style={{ background: '#0ea5e9', color: '#fff', padding: '10px 24px', borderRadius: 8, fontSize: 13, fontWeight: 700, display: 'inline-block' }}>
            Book your first appointment
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {Object.entries(grouped).map(([dateKey, appts]) => (
            <div key={dateKey}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ background: '#0ea5e9', color: '#fff', borderRadius: 8, padding: '4px 12px', fontSize: 12, fontWeight: 700 }}>
                  {dateKey === 'unscheduled' ? 'Unscheduled' : format(new Date(dateKey), 'EEEE, MMMM d, yyyy')}
                </div>
                <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{appts.length} appointment{appts.length > 1 ? 's' : ''}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {appts.map(appt => {
                  const sc     = STATUS_CFG[appt.status]     || STATUS_CFG.pending;
                  const pc     = PRIORITY_CFG[appt.priority] || PRIORITY_CFG.low;
                  const vstat  = videoStatuses[appt.id] || {};
                  const hasReq = vstat.video_requested;
                  const hasSent= vstat.video_link_sent;

                  return (
                    <div key={appt.id} style={{ background: '#fff', borderRadius: 12, border: `1.5px solid ${hasSent ? '#86efac' : '#e2e8f0'}`, overflow: 'hidden', transition: 'border-color 0.3s' }}>
                      <div style={{ height: 4, background: hasSent ? '#10b981' : pc.strip }} />
                      <div style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>

                          {/* Left */}
                          <div style={{ display: 'flex', gap: 14, flex: 1 }}>
                            <DoctorAvatar name={appt.doctor_name} size={52} />
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                                <p style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>Dr. {appt.doctor_name}</p>
                                <span style={{ background: sc.bg, color: sc.color, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, textTransform: 'uppercase' }}>{sc.label}</span>
                                <span style={{ fontSize: 11, fontWeight: 600, color: pc.color }}>{pc.label}</span>
                              </div>
                              <p style={{ fontSize: 13, color: '#0ea5e9', fontWeight: 500, marginBottom: 10 }}>{appt.specialization}</p>

                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8, marginBottom: 10 }}>
                                <InfoBox icon="🕐" label="Time"     value={appt.start_time ? format(new Date(appt.start_time), 'h:mm a') : 'TBD'} />
                                <InfoBox icon="📍" label="Location" value="Main Clinic" />
                                <InfoBox icon="🏥" label="Type"     value="In-Person" />
                                <InfoBox icon="🎫" label="Token"    value={`#${String(appt.id).padStart(3,'0')}`} highlight />
                              </div>

                              {appt.symptoms && (
                                <div style={{ background: '#fafafa', borderRadius: 8, padding: '8px 12px', borderLeft: `3px solid ${pc.color}`, marginBottom: 10 }}>
                                  <p style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>Symptoms</p>
                                  <p style={{ fontSize: 13, color: '#374151' }}>{appt.symptoms.slice(0,120)}{appt.symptoms.length > 120 ? '...' : ''}</p>
                                </div>
                              )}

                              {/* ── VIDEO STATUS SECTION ── */}
                              {appt.status === 'confirmed' && (
                                <VideoStatusBadge
                                  requested={hasReq}
                                  linkSent={hasSent}
                                  meetingLink={vstat.meeting_link}
                                />
                              )}
                            </div>
                          </div>

                          {/* Right: Actions */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 150 }}>
                            {appt.status === 'confirmed' && (
                              <>
                                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
                                  <p style={{ fontSize: 11, color: '#15803d', fontWeight: 600 }}>Arrive 10 min early</p>
                                  <p style={{ fontSize: 11, color: '#16a34a' }}>Bring ID & reports</p>
                                </div>

                                {/* Video request button — only if not yet requested or sent */}
                                {!hasReq && !hasSent && (
                                  <button
                                    onClick={() => handleVideoRequest(appt.id)}
                                    disabled={requesting[appt.id]}
                                    style={{ background: '#f5f3ff', color: '#7c3aed', border: '1.5px solid #c4b5fd', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: requesting[appt.id] ? 0.7 : 1 }}>
                                    {requesting[appt.id] ? 'Requesting...' : '📹 Request Video Call'}
                                  </button>
                                )}

                                <button onClick={() => toast.success('Added to calendar!')} style={{ background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0', padding: '8px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}>
                                  📆 Add to Calendar
                                </button>

                                <button onClick={() => handleCancel(appt.id)} style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                                  ✕ Cancel
                                </button>
                              </>
                            )}

                            {appt.status === 'pending' && (
                              <button onClick={() => handleCancel(appt.id)} style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                                ✕ Cancel
                              </button>
                            )}

                            {appt.status === 'completed' && (
                              <div style={{ background: '#eef2ff', borderRadius: 8, padding: '9px 14px', textAlign: 'center' }}>
                                <p style={{ fontSize: 12, color: '#6366f1', fontWeight: 600 }}>✓ Visit Complete</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {appt.status === 'confirmed' && (
                        <div style={{ background: '#f8fafc', borderTop: '1px solid #f1f5f9', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <p style={{ fontSize: 12, color: '#64748b' }}>📞 Reschedule: <span style={{ fontWeight: 600, color: '#0f172a' }}>+91-XXX-XXX-XXXX</span></p>
                          <p style={{ fontSize: 12, color: '#94a3b8' }}>Booked {format(new Date(appt.created_at), 'MMM d, yyyy')}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Clinic Info */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 20, marginTop: 24 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 14 }}>🏥 Clinic Information</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {[
            { icon: '📍', label: 'Address',      value: '123 Medical Center Drive, Kochi, Kerala' },
            { icon: '🕐', label: 'Working Hours', value: 'Mon–Sat: 9:00 AM – 6:00 PM'             },
            { icon: '📞', label: 'Phone',         value: '+91-XXX-XXX-XXXX'                        },
            { icon: '🚗', label: 'Parking',       value: 'Free parking available on site'          },
          ].map(info => (
            <div key={info.label} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 18 }}>{info.icon}</span>
              <div>
                <p style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>{info.label}</p>
                <p style={{ fontSize: 13, color: '#0f172a', fontWeight: 500 }}>{info.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN EXPORT ──────────────────────────────────────────────────────────────
export default function AppointmentsPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [filter,  setFilter]  = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await appointmentsAPI.myAppointments(filter !== 'all' ? filter : undefined);
      const sorted = (data.appointments || []).sort((a, b) => {
        if (a.status === 'confirmed' && b.status !== 'confirmed') return -1;
        if (b.status === 'confirmed' && a.status !== 'confirmed') return  1;
        const p = { high: 0, medium: 1, low: 2 };
        return (p[a.priority] || 2) - (p[b.priority] || 2);
      });
      setAppointments(sorted);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filter]);

  if (user?.role === 'doctor') {
    return (
      <Layout>
        <DoctorAppointments appointments={appointments} loading={loading} filter={filter} setFilter={setFilter} load={load} />
      </Layout>
    );
  }

  return (
    <Layout>
      <PatientAppointments appointments={appointments} loading={loading} filter={filter} setFilter={setFilter} load={load} />
    </Layout>
  );
}
const mLabel = { display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.3px' };
const mInput = { width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, fontFamily: 'inherit', outline: 'none', resize: 'vertical' };