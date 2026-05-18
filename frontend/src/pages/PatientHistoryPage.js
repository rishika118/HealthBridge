import React, { useState, useEffect, useMemo } from 'react';
import Layout from '../components/Layout';
import { recordsAPI, getAvatarUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

// ── Helpers ───────────────────────────────────────────────────────────────────
const val = (v) => v && v.trim() ? v : 'Not Provided';

const STATUS_CFG = {
  confirmed: { bg: '#f0fdf4', color: '#10b981', label: 'Confirmed' },
  pending:   { bg: '#fffbeb', color: '#f59e0b', label: 'Pending'   },
  cancelled: { bg: '#fef2f2', color: '#ef4444', label: 'Cancelled' },
  completed: { bg: '#eef2ff', color: '#6366f1', label: 'Completed' },
};

const PRIORITY_CFG = {
  high:   { color: '#ef4444', bg: '#fef2f2', label: 'High'   },
  medium: { color: '#f59e0b', bg: '#fffbeb', label: 'Medium' },
  low:    { color: '#10b981', bg: '#f0fdf4', label: 'Low'    },
};

const DoctorAvatar = ({ name, size = 36 }) => (
  <img
    src={getAvatarUrl(name)}
    alt={name}
    style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0', flexShrink: 0 }}
    onError={e => { e.target.style.display = 'none'; }}
  />
);

const Badge = ({ label, color, bg }) => (
  <span style={{ background: bg, color, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, textTransform: 'uppercase', border: `1px solid ${color}30` }}>
    {label}
  </span>
);

const InfoChip = ({ icon, label, value, empty }) => (
  <div style={{ flex: 1, minWidth: 160, background: empty ? '#fafafa' : '#fff', borderRadius: 10, padding: '12px 16px', border: `1px solid ${empty ? '#f1f5f9' : '#e2e8f0'}` }}>
    <p style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>
      {icon} {label}
    </p>
    <p style={{ fontSize: 14, fontWeight: empty ? 400 : 600, color: empty ? '#cbd5e0' : '#0f172a', fontStyle: empty ? 'italic' : 'normal' }}>
      {value}
    </p>
  </div>
);

// ── Health Summary Card ───────────────────────────────────────────────────────
const HealthSummaryCard = ({ patient, totalVisits, totalRecords }) => {
  const bloodGroupColors = {
    'A+': '#ef4444', 'A-': '#f97316', 'B+': '#3b82f6', 'B-': '#6366f1',
    'AB+': '#8b5cf6', 'AB-': '#ec4899', 'O+': '#10b981', 'O-': '#14b8a6',
  };
  const bgColor = bloodGroupColors[patient?.blood_group] || '#64748b';
  const hasAllergies = patient?.allergies && patient.allergies.trim();

  return (
    <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)', borderRadius: 16, padding: 24, marginBottom: 28, color: '#fff', position: 'relative', overflow: 'hidden' }}>
      {/* Background decoration */}
      <div style={{ position: 'absolute', top: -30, right: -30, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
      <div style={{ position: 'absolute', bottom: -40, right: 60, width: 100, height: 100, borderRadius: '50%', background: 'rgba(255,255,255,0.03)' }} />

      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4 }}>
            Health Summary
          </p>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: '#fff', marginBottom: 2 }}>
            {patient?.full_name || 'Patient'}
          </h2>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
            Member since {patient?.created_at ? format(new Date(patient.created_at), 'MMMM yyyy') : '—'}
          </p>
        </div>

        {/* Blood Group Badge */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 4, boxShadow: `0 0 0 4px ${bgColor}44` }}>
            <span style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>
              {patient?.blood_group || '?'}
            </span>
          </div>
          <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 600, textTransform: 'uppercase' }}>Blood Type</p>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
        {[
          { label: 'Total Visits',   value: totalVisits  },
          { label: 'Health Records', value: totalRecords },
        ].map(s => (
          <div key={s.label} style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: '10px 18px', flex: 1 }}>
            <p style={{ fontSize: 24, fontWeight: 800, color: '#fff', lineHeight: 1 }}>{s.value}</p>
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Health chips row */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {/* Blood Group */}
        <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>🩸</span>
          <div>
            <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase' }}>Blood Group</p>
            <p style={{ fontSize: 13, fontWeight: 700, color: patient?.blood_group ? bgColor : 'rgba(255,255,255,0.3)', fontStyle: patient?.blood_group ? 'normal' : 'italic' }}>
              {val(patient?.blood_group)}
            </p>
          </div>
        </div>

        {/* Allergies */}
        <div style={{ background: hasAllergies ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, border: hasAllergies ? '1px solid rgba(239,68,68,0.3)' : 'none' }}>
          <span style={{ fontSize: 16 }}>⚠️</span>
          <div>
            <p style={{ fontSize: 10, color: hasAllergies ? 'rgba(252,165,165,0.8)' : 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase' }}>Allergies</p>
            <p style={{ fontSize: 13, fontWeight: 700, color: hasAllergies ? '#fca5a5' : 'rgba(255,255,255,0.3)', fontStyle: hasAllergies ? 'normal' : 'italic' }}>
              {val(patient?.allergies)}
            </p>
          </div>
        </div>

        {/* Chronic Diseases */}
        <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>🫀</span>
          <div>
            <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase' }}>Chronic Diseases</p>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>
              Not Provided
            </p>
          </div>
        </div>

        {/* Emergency Contact */}
        {patient?.emergency_contact && (
          <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16 }}>📞</span>
            <div>
              <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase' }}>Emergency Contact</p>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{patient.emergency_contact}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Appointment Timeline Card ─────────────────────────────────────────────────
const AppointmentCard = ({ appt, record, isLast }) => {
  const sc = STATUS_CFG[appt.status]    || STATUS_CFG.pending;
  const pc = PRIORITY_CFG[appt.priority] || PRIORITY_CFG.low;

  return (
    <div style={{ display: 'flex', gap: 0 }}>
      {/* Timeline line + dot */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginRight: 16, flexShrink: 0 }}>
        <div style={{ width: 14, height: 14, borderRadius: '50%', background: sc.color, border: `3px solid #fff`, boxShadow: `0 0 0 2px ${sc.color}`, marginTop: 18, flexShrink: 0 }} />
        {!isLast && <div style={{ width: 2, flex: 1, background: '#e2e8f0', marginTop: 4 }} />}
      </div>

      {/* Card */}
      <div style={{ flex: 1, background: '#fff', borderRadius: 14, border: '1px solid #e2e8f0', marginBottom: isLast ? 0 : 16, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        {/* Priority top strip */}
        <div style={{ height: 3, background: pc.color }} />

        <div style={{ padding: '16px 20px' }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <DoctorAvatar name={appt.doctor_name} size={42} />
              <div>
                <p style={{ fontWeight: 700, fontSize: 15, color: '#0f172a', marginBottom: 2 }}>
                  Dr. {appt.doctor_name}
                </p>
                <p style={{ fontSize: 12, color: '#0ea5e9', fontWeight: 500 }}>{appt.specialization}</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
              <Badge label={sc.label} color={sc.color} bg={sc.bg} />
              <Badge label={`${pc.label} Priority`} color={pc.color} bg={pc.bg} />
            </div>
          </div>

          {/* Date + Token row */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <div style={{ background: '#f8fafc', borderRadius: 8, padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 14 }}>📅</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                {appt.start_time
                  ? format(new Date(appt.start_time), 'MMM d, yyyy • h:mm a')
                  : format(new Date(appt.created_at), 'MMM d, yyyy')}
              </span>
            </div>
            <div style={{ background: '#f0f9ff', borderRadius: 8, padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 14 }}>🎫</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#0ea5e9' }}>
                Token #{String(appt.id).padStart(3, '0')}
              </span>
            </div>
          </div>

          {/* Symptoms */}
          {appt.symptoms && (
            <div style={{ marginBottom: 12 }}>
              <p style={sectionLabel}>Reported Symptoms</p>
              <div style={{ background: '#fff8f1', borderRadius: 8, padding: '9px 13px', borderLeft: '3px solid #f59e0b' }}>
                <p style={{ fontSize: 13, color: '#374151' }}>{appt.symptoms}</p>
              </div>
            </div>
          )}

          {/* Medical Record — if exists */}
          {record ? (
            <div style={{ background: '#f8fafc', borderRadius: 10, padding: '14px 16px', border: '1px solid #e2e8f0' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#0ea5e9', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
                📋 Medical Record
              </p>

              {/* Diagnosis */}
              <div style={{ marginBottom: 10 }}>
                <p style={sectionLabel}>Diagnosis</p>
                <div style={{ background: '#fef2f2', borderRadius: 8, padding: '9px 13px', borderLeft: '3px solid #ef4444' }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{record.diagnosis}</p>
                </div>
              </div>

              {/* Prescription */}
              <div style={{ marginBottom: 10 }}>
                <p style={sectionLabel}>Prescription</p>
                <div style={{ background: '#f0fdf4', borderRadius: 8, padding: '9px 13px', borderLeft: '3px solid #10b981' }}>
                  <p style={{ fontSize: 13, color: '#0f172a' }}>
                    {record.prescription && record.prescription.trim()
                      ? `💊 ${record.prescription}`
                      : <span style={{ color: '#cbd5e0', fontStyle: 'italic' }}>Not Provided</span>}
                  </p>
                </div>
              </div>

              {/* Doctor Notes */}
              {record.notes && record.notes.trim() && (
                <div style={{ marginBottom: 10 }}>
                  <p style={sectionLabel}>Doctor Notes</p>
                  <div style={{ background: '#f0f9ff', borderRadius: 8, padding: '9px 13px', borderLeft: '3px solid #0ea5e9' }}>
                    <p style={{ fontSize: 13, color: '#0f172a' }}>{record.notes}</p>
                  </div>
                </div>
              )}

              {/* Follow-up */}
              {record.follow_up_date && (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '8px 13px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 14 }}>📅</span>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#92400e' }}>
                    Follow-up: {format(new Date(record.follow_up_date), 'MMMM d, yyyy')}
                  </p>
                </div>
              )}
            </div>
          ) : (
            appt.status === 'confirmed' || appt.status === 'completed' ? (
              <div style={{ background: '#fafafa', borderRadius: 10, padding: '12px 16px', border: '1px dashed #e2e8f0', textAlign: 'center' }}>
                <p style={{ fontSize: 12, color: '#94a3b8' }}>No medical record added yet for this appointment.</p>
              </div>
            ) : null
          )}
        </div>
      </div>
    </div>
  );
};

const sectionLabel = { fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 5 };

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function PatientHistoryPage() {
  const { user } = useAuth();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [tab, setTab]         = useState('timeline'); // 'timeline' | 'records'

  useEffect(() => {
    recordsAPI.myRecords()
      .then(({ data: d }) => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Build a map of appointment_id -> record for quick lookup
  const recordByAppt = useMemo(() => {
    if (!data?.medical_records) return {};
    const map = {};
    data.medical_records.forEach(r => {
      if (r.appointment_id) map[r.appointment_id] = r;
    });
    return map;
  }, [data]);

  // Records without a linked appointment (standalone)
  const standaloneRecords = useMemo(() => {
    if (!data?.medical_records) return [];
    return data.medical_records.filter(r => !r.appointment_id);
  }, [data]);

  // Search filter across appointments + records
  const filteredAppointments = useMemo(() => {
    if (!data?.appointments) return [];
    const q = search.toLowerCase().trim();
    if (!q) return data.appointments;

    return data.appointments.filter(appt => {
      const rec = recordByAppt[appt.id];
      return (
        appt.doctor_name?.toLowerCase().includes(q)         ||
        appt.specialization?.toLowerCase().includes(q)      ||
        appt.symptoms?.toLowerCase().includes(q)            ||
        rec?.diagnosis?.toLowerCase().includes(q)           ||
        rec?.prescription?.toLowerCase().includes(q)        ||
        rec?.notes?.toLowerCase().includes(q)
      );
    });
  }, [data, search, recordByAppt]);

  const filteredRecords = useMemo(() => {
    if (!data?.medical_records) return [];
    const q = search.toLowerCase().trim();
    if (!q) return data.medical_records;
    return data.medical_records.filter(r =>
      r.doctor_name?.toLowerCase().includes(q)    ||
      r.diagnosis?.toLowerCase().includes(q)      ||
      r.prescription?.toLowerCase().includes(q)   ||
      r.notes?.toLowerCase().includes(q)
    );
  }, [data, search]);

  if (loading) return (
    <Layout>
      <div style={{ textAlign: 'center', padding: 80, color: '#94a3b8' }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
        Loading your health records...
      </div>
    </Layout>
  );

  const patient      = data?.patient;
  const totalVisits  = data?.total_visits  || 0;
  const totalRecords = data?.total_records || 0;

  return (
    <Layout>
      <div className="fade-in">

        {/* Page Title */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a' }}>Medical History</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
            Your complete electronic health records
          </p>
        </div>

        {/* ── HEALTH SUMMARY CARD ── */}
        <HealthSummaryCard
          patient={patient}
          totalVisits={totalVisits}
          totalRecords={totalRecords}
        />

        {/* ── SEARCH BAR ── */}
        <div style={{ position: 'relative', marginBottom: 20 }}>
          <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: '#94a3b8' }}>🔍</span>
          <input
            style={{
              width: '100%', padding: '12px 14px 12px 42px',
              border: '1.5px solid #e2e8f0', borderRadius: 10,
              fontSize: 14, outline: 'none', background: '#fff',
              fontFamily: 'inherit', color: '#0f172a',
              transition: 'border-color 0.2s'
            }}
            placeholder="Search by doctor, symptoms, diagnosis, prescription..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#94a3b8' }}>
              ✕
            </button>
          )}
        </div>

        {/* Search results count */}
        {search && (
          <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
            Found <strong>{filteredAppointments.length}</strong> appointment{filteredAppointments.length !== 1 ? 's' : ''} matching <strong>"{search}"</strong>
          </p>
        )}

        {/* ── TABS ── */}
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 4, borderRadius: 10, marginBottom: 24, width: 'fit-content' }}>
          {[
            { key: 'timeline', label: '📅 Appointment Timeline' },
            { key: 'records',  label: '📋 All Records'          },
          ].map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              padding: '8px 18px', borderRadius: 7, border: 'none', cursor: 'pointer',
              fontSize: 13, fontWeight: tab === t.key ? 600 : 400,
              background: tab === t.key ? '#fff' : 'transparent',
              color: tab === t.key ? '#0f172a' : '#64748b',
              boxShadow: tab === t.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}>{t.label}</button>
          ))}
        </div>

        {/* ── TIMELINE TAB ── */}
        {tab === 'timeline' && (
          <div>
            {filteredAppointments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 60, background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                <p style={{ fontSize: 36, marginBottom: 12 }}>📅</p>
                <p style={{ color: '#94a3b8', fontSize: 15 }}>
                  {search ? `No appointments match "${search}"` : 'No appointments yet'}
                </p>
              </div>
            ) : (
              <div style={{ paddingLeft: 8 }}>
                {filteredAppointments.map((appt, i) => (
                  <AppointmentCard
                    key={appt.id}
                    appt={appt}
                    record={recordByAppt[appt.id] || null}
                    isLast={i === filteredAppointments.length - 1}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── ALL RECORDS TAB ── */}
        {tab === 'records' && (
          <div>
            {filteredRecords.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 60, background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                <p style={{ fontSize: 36, marginBottom: 12 }}>📋</p>
                <p style={{ color: '#94a3b8', fontSize: 15 }}>
                  {search ? `No records match "${search}"` : 'No medical records yet'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {filteredRecords.map((r, i) => (
                  <div key={r.id} style={{ background: '#fff', borderRadius: 14, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
                    <div style={{ height: 3, background: '#0ea5e9' }} />
                    <div style={{ padding: '16px 20px' }}>
                      {/* Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <DoctorAvatar name={r.doctor_name} size={40} />
                          <div>
                            <p style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Dr. {r.doctor_name}</p>
                            <p style={{ fontSize: 12, color: '#0ea5e9' }}>{r.specialization}</p>
                          </div>
                        </div>
                        <p style={{ fontSize: 12, color: '#94a3b8' }}>
                          {format(new Date(r.record_date), 'MMM d, yyyy')}
                        </p>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                        <InfoChip icon="🔬" label="Diagnosis"    value={val(r.diagnosis)}    empty={!r.diagnosis}    />
                        <InfoChip icon="💊" label="Prescription" value={val(r.prescription)} empty={!r.prescription} />
                        <InfoChip icon="📝" label="Notes"        value={val(r.notes)}        empty={!r.notes}        />
                      </div>

                      {r.follow_up_date && (
                        <div style={{ marginTop: 10, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '8px 13px', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span>📅</span>
                          <p style={{ fontSize: 12, fontWeight: 600, color: '#92400e' }}>
                            Follow-up: {format(new Date(r.follow_up_date), 'MMMM d, yyyy')}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}