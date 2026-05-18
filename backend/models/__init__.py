from datetime import datetime
from enum import Enum as PyEnum
from app import db
from sqlalchemy import Enum


class UserRole(PyEnum):
    PATIENT = "patient"
    DOCTOR  = "doctor"
    ADMIN   = "admin"

class AppointmentStatus(PyEnum):
    PENDING   = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    COMPLETED = "completed"

class Priority(PyEnum):
    HIGH   = "high"
    MEDIUM = "medium"
    LOW    = "low"

class NotificationType(PyEnum):
    CONFIRMATION = "confirmation"
    CANCELLATION = "cancellation"
    REMINDER     = "reminder"
    GENERAL      = "general"


class User(db.Model):
    __tablename__ = 'users'
    id            = db.Column(db.Integer, primary_key=True)
    email         = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    first_name    = db.Column(db.String(100), nullable=False)
    last_name     = db.Column(db.String(100), nullable=False)
    phone         = db.Column(db.String(20))
    role          = db.Column(Enum(UserRole), nullable=False, default=UserRole.PATIENT)
    is_active     = db.Column(db.Boolean, default=True)
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at    = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    doctor_profile  = db.relationship('Doctor', back_populates='user', uselist=False, cascade='all, delete-orphan')
    patient_profile = db.relationship('Patient', back_populates='user', uselist=False, cascade='all, delete-orphan')
    notifications   = db.relationship('Notification', back_populates='user', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'email': self.email,
            'first_name': self.first_name,
            'last_name': self.last_name,
            'full_name': f"{self.first_name} {self.last_name}",
            'phone': self.phone,
            'role': self.role.value,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat()
        }


class Doctor(db.Model):
    __tablename__ = 'doctors'
    id               = db.Column(db.Integer, primary_key=True)
    user_id          = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    specialization   = db.Column(db.String(150), nullable=False)
    license_number   = db.Column(db.String(100), unique=True, nullable=False)
    bio              = db.Column(db.Text)
    consultation_fee = db.Column(db.Numeric(10, 2), default=0.00)
    years_experience = db.Column(db.Integer, default=0)
    available        = db.Column(db.Boolean, default=True)

    user         = db.relationship('User', back_populates='doctor_profile')
    time_slots   = db.relationship('TimeSlot', back_populates='doctor', cascade='all, delete-orphan')
    appointments = db.relationship('Appointment', back_populates='doctor')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'full_name': self.user.to_dict()['full_name'] if self.user else None,
            'email': self.user.email if self.user else None,
            'specialization': self.specialization,
            'license_number': self.license_number,
            'bio': self.bio,
            'consultation_fee': float(self.consultation_fee),
            'years_experience': self.years_experience,
            'available': self.available
        }


class Patient(db.Model):
    __tablename__ = 'patients'
    id                = db.Column(db.Integer, primary_key=True)
    user_id           = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    date_of_birth     = db.Column(db.Date)
    blood_group       = db.Column(db.String(5))
    allergies         = db.Column(db.Text)
    emergency_contact = db.Column(db.String(100))
    emergency_phone   = db.Column(db.String(20))
    address           = db.Column(db.Text)

    user            = db.relationship('User', back_populates='patient_profile')
    appointments    = db.relationship('Appointment', back_populates='patient')
    medical_records = db.relationship('MedicalRecord', back_populates='patient', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'full_name': self.user.to_dict()['full_name'] if self.user else None,
            'email': self.user.email if self.user else None,
            'date_of_birth': self.date_of_birth.isoformat() if self.date_of_birth else None,
            'blood_group': self.blood_group,
            'allergies': self.allergies,
            'emergency_contact': self.emergency_contact,
            'emergency_phone': self.emergency_phone,
            'address': self.address
        }


class TimeSlot(db.Model):
    __tablename__ = 'time_slots'
    id         = db.Column(db.Integer, primary_key=True)
    doctor_id  = db.Column(db.Integer, db.ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False)
    start_time = db.Column(db.DateTime, nullable=False)
    end_time   = db.Column(db.DateTime, nullable=False)
    is_booked  = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    doctor      = db.relationship('Doctor', back_populates='time_slots')
    appointment = db.relationship('Appointment', back_populates='time_slot', uselist=False)

    __table_args__ = (
        db.UniqueConstraint('doctor_id', 'start_time', name='uq_doctor_slot'),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'doctor_id': self.doctor_id,
            'start_time': self.start_time.isoformat(),
            'end_time': self.end_time.isoformat(),
            'is_booked': self.is_booked
        }


class Appointment(db.Model):
    __tablename__ = 'appointments'
    id             = db.Column(db.Integer, primary_key=True)
    patient_id     = db.Column(db.Integer, db.ForeignKey('patients.id', ondelete='CASCADE'), nullable=False)
    doctor_id      = db.Column(db.Integer, db.ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False)
    time_slot_id   = db.Column(db.Integer, db.ForeignKey('time_slots.id'), nullable=False, unique=True)
    symptoms       = db.Column(db.Text)
    priority       = db.Column(Enum(Priority), default=Priority.LOW)
    status         = db.Column(Enum(AppointmentStatus), default=AppointmentStatus.PENDING)
    notes          = db.Column(db.Text)
    meeting_link   = db.Column(db.String(500))
    created_at     = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at     = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    patient   = db.relationship('Patient', back_populates='appointments')
    doctor    = db.relationship('Doctor', back_populates='appointments')
    time_slot = db.relationship('TimeSlot', back_populates='appointment')

    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'doctor_id': self.doctor_id,
            'time_slot_id': self.time_slot_id,
            'patient_name': self.patient.user.to_dict()['full_name'] if self.patient and self.patient.user else None,
            'doctor_name': self.doctor.user.to_dict()['full_name'] if self.doctor and self.doctor.user else None,
            'specialization': self.doctor.specialization if self.doctor else None,
            'start_time': self.time_slot.start_time.isoformat() if self.time_slot else None,
            'end_time': self.time_slot.end_time.isoformat() if self.time_slot else None,
            'symptoms': self.symptoms,
            'priority': self.priority.value,
            'status': self.status.value,
            'notes': self.notes,
            'meeting_link': self.meeting_link,
            'created_at': self.created_at.isoformat()
        }


class MedicalRecord(db.Model):
    __tablename__ = 'medical_records'
    id             = db.Column(db.Integer, primary_key=True)
    patient_id     = db.Column(db.Integer, db.ForeignKey('patients.id', ondelete='CASCADE'), nullable=False)
    doctor_id      = db.Column(db.Integer, db.ForeignKey('doctors.id'), nullable=False)
    appointment_id = db.Column(db.Integer, db.ForeignKey('appointments.id'), nullable=True)
    diagnosis      = db.Column(db.Text, nullable=False)
    prescription   = db.Column(db.Text)
    notes          = db.Column(db.Text)
    record_date    = db.Column(db.DateTime, default=datetime.utcnow)
    follow_up_date = db.Column(db.DateTime, nullable=True)
    created_at     = db.Column(db.DateTime, default=datetime.utcnow)

    patient = db.relationship('Patient', back_populates='medical_records')
    doctor  = db.relationship('Doctor')

    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'doctor_id': self.doctor_id,
            'appointment_id': self.appointment_id,
            'doctor_name': self.doctor.user.to_dict()['full_name'] if self.doctor and self.doctor.user else None,
            'specialization': self.doctor.specialization if self.doctor else None,
            'diagnosis': self.diagnosis,
            'prescription': self.prescription,
            'notes': self.notes,
            'record_date': self.record_date.isoformat(),
            'follow_up_date': self.follow_up_date.isoformat() if self.follow_up_date else None,
            'created_at': self.created_at.isoformat()
        }


class Notification(db.Model):
    __tablename__ = 'notifications'
    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title      = db.Column(db.String(200), nullable=False)
    message    = db.Column(db.Text, nullable=False)
    type       = db.Column(Enum(NotificationType), default=NotificationType.GENERAL)
    is_read    = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', back_populates='notifications')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'title': self.title,
            'message': self.message,
            'type': self.type.value,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat()
        }