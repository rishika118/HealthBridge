import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { doctorsAPI, appointmentsAPI, getAvatarUrl } from '../api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const PRIORITY_INFO = {
  high:   { label: 'High Priority',   color: '#ef4444', bg: '#fef2f2', icon: '🔴', text: 'Urgent — you may be prioritized for immediate attention.' },
  medium: { label: 'Medium Priority', color: '#f59e0b', bg: '#fffbeb', icon: '🟡', text: 'Moderate urgency — attend within a few hours.'            },
  low:    { label: 'Low Priority',    color: '#10b981', bg: '#f0fdf4', icon: '🟢', text: 'Non-urgent — routine appointment.'                        },
};

function guessPriority(symptoms) {
  if (!symptoms) return 'low';
  const t = symptoms.toLowerCase();
  const high   = ['chest pain','difficulty breathing','stroke','seizure','unconscious','severe bleeding','overdose','can\'t breathe','heart attack'];
  const medium = ['fever','vomiting','migraine','fracture','severe pain','diarrhea','dizzy','rash','swelling','nausea','cough','infection'];
  if (high.some(k   => t.includes(k))) return 'high';
  if (medium.some(k => t.includes(k))) return 'medium';
  return 'low';
}

// Star rating display
const Stars = ({ count = 5 }) => (
  <div style={{ display: 'flex', gap: 2 }}>
    {[...Array(5)].map((_, i) => (
      <span key={i} style={{ fontSize: 12, color: i < count ? '#f59e0b' : '#e2e8f0' }}>★</span>
    ))}
  </div>
);

// Doctor Avatar using DiceBear
const DoctorAvatar = ({ name, size = 64 }) => (
  <img
    src={getAvatarUrl(name)}
    alt={name}
    style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '3px solid #e2e8f0', background: '#f0fdf4' }}
    onError={e => { e.target.style.display = 'none'; }}
  />
);

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const [step, setStep]                     = useState(1);
  const [doctors, setDoctors]               = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [slots, setSlots]                   = useState([]);
  const [selectedSlot, setSelectedSlot]     = useState(null);
  const [symptoms, setSymptoms]             = useState('');
  const [priority, setPriority]             = useState('low');
  const [loading, setLoading]               = useState(false);
  const [specialization, setSpecialization] = useState('');
  const [searchName, setSearchName]         = useState('');

  useEffect(() => {
    doctorsAPI.list(specialization)
      .then(({ data }) => setDoctors(data.doctors || []));
  }, [specialization]);

  const filteredDoctors = doctors.filter(d =>
    d.full_name?.toLowerCase().includes(searchName.toLowerCase())
  );

  const selectDoctor = async (doctor) => {
    setSelectedDoctor(doctor);
    const { data } = await appointmentsAPI.getSlots(doctor.id);
    setSlots(data.slots || []);
    setStep(2);
  };

  const handleSymptomsChange = (val) => {
    setSymptoms(val);
    setPriority(guessPriority(val));
  };

  const handleBook = async () => {
    setLoading(true);
    try {
      await appointmentsAPI.book({
        doctor_id: selectedDoctor.id,
        slot_id: selectedSlot.id,
        symptoms
      });
      toast.success('Appointment booked successfully!');
      navigate('/appointments');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  const pcfg  = PRIORITY_INFO[priority];
  const steps = ['Choose Doctor', 'Pick Slot', 'Symptoms', 'Confirm'];

  // Generate a stable star rating from doctor id
  const getStars = (id) => (id % 2 === 0 ? 5 : 4);

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a' }}>Book Appointment</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
            Find a doctor and schedule your in-person visit
          </p>
        </div>

        {/* Stepper */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 32 }}>
          {steps.map((label, i) => (
            <React.Fragment key={label}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700,
                  background: step > i+1 ? '#10b981' : step === i+1 ? '#0ea5e9' : '#e2e8f0',
                  color: step >= i+1 ? '#fff' : '#94a3b8'
                }}>
                  {step > i+1 ? '✓' : i+1}
                </div>
                <span style={{ fontSize: 13, fontWeight: step === i+1 ? 600 : 400, color: step === i+1 ? '#0f172a' : '#94a3b8' }}>
                  {label}
                </span>
              </div>
              {i < steps.length-1 && (
                <div style={{ flex: 1, height: 2, background: step > i+1 ? '#10b981' : '#e2e8f0', maxWidth: 60, margin: '0 8px' }} />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* ── STEP 1: Choose Doctor ── */}
        {step === 1 && (
          <div>
            {/* Search + Filter bar */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
              <input
                style={s.searchInput}
                placeholder="🔍  Search by doctor name..."
                value={searchName}
                onChange={e => setSearchName(e.target.value)}
              />
              <select
                style={{ ...s.searchInput, width: 220 }}
                value={specialization}
                onChange={e => setSpecialization(e.target.value)}
              >
                <option value="">All Specializations</option>
                {['Cardiology','Dermatology','General Practice','Neurology','Orthopedics','Pediatrics','Psychiatry','Radiology','Surgery','Oncology']
                  .map(sp => <option key={sp}>{sp}</option>)}
              </select>
            </div>

            {/* Results count */}
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
              {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? 's' : ''} available
            </p>

            {/* Doctor Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
              {filteredDoctors.map(doc => (
                <div key={doc.id} style={s.doctorCard} onClick={() => selectDoctor(doc)}>

                  {/* Card Header with avatar */}
                  <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 14 }}>
                    <DoctorAvatar name={doc.full_name} size={72} />

                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 700, color: '#0f172a', fontSize: 16, marginBottom: 2 }}>
                        {doc.full_name}
                      </p>
                      <p style={{ color: '#10b981', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                        {doc.specialization}
                      </p>
                      <Stars count={getStars(doc.id)} />
                      <p style={{ color: '#94a3b8', fontSize: 12, marginTop: 2 }}>
                        {getStars(doc.id)}.0 · {doc.years_experience} yrs exp
                      </p>
                    </div>
                  </div>

                  {/* Divider */}
                  <div style={{ height: 1, background: '#f1f5f9', marginBottom: 12 }} />

                  {/* Bio */}
                  {doc.bio && (
                    <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12, lineHeight: 1.6 }}>
                      {doc.bio.slice(0, 100)}{doc.bio.length > 100 ? '...' : ''}
                    </p>
                  )}

                  {/* Tags */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                    <Tag label="In-Person" color="#10b981" />
                    <Tag label="Video on Request" color="#0ea5e9" />
                    {doc.years_experience >= 10 && <Tag label="Senior Doctor" color="#8b5cf6" />}
                  </div>

                  {/* Fee + CTA */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <p style={{ fontSize: 11, color: '#94a3b8', marginBottom: 2 }}>Consultation Fee</p>
                      <p style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                        Rs.{doc.consultation_fee}
                      </p>
                    </div>
                    <button style={s.selectBtn}>
                      Book Now →
                    </button>
                  </div>
                </div>
              ))}

              {filteredDoctors.length === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 60, background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                  <p style={{ fontSize: 36, marginBottom: 12 }}>🔍</p>
                  <p style={{ color: '#94a3b8', fontSize: 15 }}>No doctors found</p>
                  <p style={{ color: '#cbd5e0', fontSize: 13, marginTop: 4 }}>Try a different name or specialization</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 2: Pick Slot ── */}
        {step === 2 && (
          <div>
            {/* Selected Doctor Summary */}
            <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 20, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
              <DoctorAvatar name={selectedDoctor?.full_name} size={56} />
              <div>
                <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{selectedDoctor?.full_name}</p>
                <p style={{ fontSize: 13, color: '#10b981', fontWeight: 600 }}>{selectedDoctor?.specialization}</p>
                <p style={{ fontSize: 12, color: '#64748b' }}>In-Person Visit · Rs.{selectedDoctor?.consultation_fee}</p>
              </div>
              <button onClick={() => setStep(1)} style={{ marginLeft: 'auto', background: 'none', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 14px', fontSize: 12, color: '#64748b', cursor: 'pointer' }}>
                Change Doctor
              </button>
            </div>

            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 16 }}>
              Select Available Time Slot
            </h3>

            {slots.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                <p style={{ fontSize: 32, marginBottom: 12 }}>📅</p>
                <p style={{ color: '#94a3b8' }}>No available slots for this doctor.</p>
                <button style={{ marginTop: 16, padding: '8px 20px', background: '#0ea5e9', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }} onClick={() => setStep(1)}>
                  Choose Another Doctor
                </button>
              </div>
            ) : (
              <>
                {/* Group slots by date */}
                {(() => {
                  const grouped = {};
                  slots.forEach(slot => {
                    const key = format(new Date(slot.start_time), 'yyyy-MM-dd');
                    if (!grouped[key]) grouped[key] = [];
                    grouped[key].push(slot);
                  });
                  return Object.entries(grouped).map(([dateKey, daySlots]) => (
                    <div key={dateKey} style={{ marginBottom: 20 }}>
                      <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ background: '#f1f5f9', padding: '3px 10px', borderRadius: 20, fontSize: 12 }}>
                          📅 {format(new Date(dateKey), 'EEEE, MMMM d')}
                        </span>
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        {daySlots.map(slot => (
                          <button key={slot.id}
                            onClick={() => { setSelectedSlot(slot); setStep(3); }}
                            style={s.slotBtn}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                              {format(new Date(slot.start_time), 'h:mm a')}
                            </span>
                            <span style={{ fontSize: 11, color: '#64748b' }}>
                              – {format(new Date(slot.end_time), 'h:mm a')}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ));
                })()}
              </>
            )}
            <button style={s.backBtn} onClick={() => setStep(1)}>← Back</button>
          </div>
        )}

        {/* ── STEP 3: Symptoms ── */}
        {step === 3 && (
          <div style={{ maxWidth: 560 }}>
            {/* Mini doctor card */}
            <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 16, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
              <DoctorAvatar name={selectedDoctor?.full_name} size={44} />
              <div>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{selectedDoctor?.full_name}</p>
                <p style={{ fontSize: 12, color: '#0ea5e9', fontWeight: 500 }}>
                  {selectedSlot && format(new Date(selectedSlot.start_time), 'MMMM d, yyyy • h:mm a')}
                </p>
              </div>
            </div>

            <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 20, marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
                Describe your symptoms
              </label>
              <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>
                This helps us assign the right priority for your visit.
              </p>
              <textarea
                style={{ width: '100%', height: 120, padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, resize: 'vertical', fontFamily: 'inherit', outline: 'none' }}
                placeholder="e.g. chest pain, high fever, persistent headache..."
                value={symptoms}
                onChange={e => handleSymptomsChange(e.target.value)}
              />
            </div>

            {/* Live priority preview */}
            {symptoms && (
              <div style={{ background: pcfg.bg, border: `1.5px solid ${pcfg.color}40`, borderRadius: 10, padding: 14, marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 22 }}>{pcfg.icon}</span>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 700, color: pcfg.color }}>{pcfg.label}</p>
                    <p style={{ fontSize: 12, color: '#64748b' }}>{pcfg.text}</p>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button style={s.backBtn} onClick={() => setStep(2)}>← Back</button>
              <button style={{ ...s.primaryBtn, flex: 1 }} onClick={() => setStep(4)}>Continue →</button>
            </div>
          </div>
        )}

        {/* ── STEP 4: Confirm ── */}
        {step === 4 && (
          <div style={{ maxWidth: 520 }}>
            <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 24, marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, color: '#0f172a' }}>
                Appointment Summary
              </h3>

              {/* Doctor info with avatar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20, padding: '14px 16px', background: '#f8fafc', borderRadius: 10 }}>
                <DoctorAvatar name={selectedDoctor?.full_name} size={56} />
                <div>
                  <p style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>{selectedDoctor?.full_name}</p>
                  <p style={{ fontSize: 13, color: '#10b981', fontWeight: 500 }}>{selectedDoctor?.specialization}</p>
                  <Stars count={selectedDoctor ? (selectedDoctor.id % 2 === 0 ? 5 : 4) : 5} />
                </div>
              </div>

              {/* Detail rows */}
              {[
                { label: 'Date',             value: selectedSlot && format(new Date(selectedSlot.start_time), 'MMMM d, yyyy') },
                { label: 'Time',             value: selectedSlot && `${format(new Date(selectedSlot.start_time), 'h:mm a')} – ${format(new Date(selectedSlot.end_time), 'h:mm a')}` },
                { label: 'Appointment Type', value: '🏥 In-Person Visit' },
                { label: 'Location',         value: '📍 Main Clinic, 123 Medical Center Drive' },
                { label: 'Consultation Fee', value: `Rs.${selectedDoctor?.consultation_fee}` },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ fontSize: 13, color: '#64748b' }}>{row.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{row.value}</span>
                </div>
              ))}

              {/* Symptoms */}
              {symptoms && (
                <div style={{ marginBottom: 12 }}>
                  <p style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Symptoms</p>
                  <p style={{ fontSize: 13, color: '#0f172a', background: '#f8fafc', borderRadius: 8, padding: '8px 12px' }}>
                    {symptoms.slice(0, 100)}{symptoms.length > 100 ? '...' : ''}
                  </p>
                </div>
              )}

              {/* Priority badge */}
              <div style={{ padding: '10px 14px', background: pcfg.bg, borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 18 }}>{pcfg.icon}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: pcfg.color }}>{pcfg.label}</span>
              </div>
            </div>

            {/* Reminder */}
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
              <p style={{ fontSize: 12, color: '#92400e', fontWeight: 600, marginBottom: 4 }}>📌 Before your visit</p>
              <p style={{ fontSize: 12, color: '#78350f', lineHeight: 1.7 }}>
                Arrive 10 minutes early · Bring a valid ID · Carry previous reports if any
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button style={s.backBtn} onClick={() => setStep(3)}>← Back</button>
              <button
                style={{ ...s.primaryBtn, flex: 1, opacity: loading ? 0.7 : 1 }}
                onClick={handleBook}
                disabled={loading}
              >
                {loading ? 'Booking...' : '✓ Confirm Booking'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────
const Tag = ({ label, color }) => (
  <span style={{ background: `${color}15`, color, fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, border: `1px solid ${color}30` }}>
    {label}
  </span>
);

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = {
  searchInput: { padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', background: '#fff', width: 280, fontFamily: 'inherit' },
  doctorCard:  { background: '#fff', borderRadius: 14, border: '1.5px solid #e2e8f0', padding: 20, cursor: 'pointer', transition: 'all 0.15s', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' },
  selectBtn:   { background: '#0ea5e9', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 13, fontWeight: 700, cursor: 'pointer' },
  slotBtn:     { background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 10, padding: '10px 16px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 2, transition: 'all 0.15s', minWidth: 110, alignItems: 'center' },
  backBtn:     { padding: '11px 20px', border: '1.5px solid #e2e8f0', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 14, color: '#64748b', fontFamily: 'inherit' },
  primaryBtn:  { padding: '12px 24px', background: '#0ea5e9', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' },
};