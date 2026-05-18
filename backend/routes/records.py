from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app import db
from models import MedicalRecord, Patient, Doctor, Appointment, User
from utils.decorators import role_required

records_bp = Blueprint('records', __name__)


@records_bp.route('/', methods=['POST'])
@jwt_required()
@role_required('doctor')
def create_record():
    """Doctor creates a medical record after consultation."""
    user_id = int(get_jwt_identity())
    doctor  = Doctor.query.filter_by(user_id=user_id).first()
    if not doctor:
        return jsonify({"error": "Doctor profile not found"}), 404

    data       = request.get_json()
    patient_id = data.get('patient_id')
    diagnosis  = data.get('diagnosis', '').strip()

    if not patient_id or not diagnosis:
        return jsonify({"error": "'patient_id' and 'diagnosis' are required"}), 400

    Patient.query.get_or_404(patient_id)

    follow_up = None
    if data.get('follow_up_date'):
        try:
            follow_up = datetime.fromisoformat(data['follow_up_date'])
        except ValueError:
            return jsonify({"error": "Invalid follow_up_date format"}), 400

    record = MedicalRecord(
        patient_id=patient_id,
        doctor_id=doctor.id,
        appointment_id=data.get('appointment_id'),
        diagnosis=diagnosis,
        prescription=data.get('prescription', ''),
        notes=data.get('notes', ''),
        follow_up_date=follow_up,
        record_date=datetime.utcnow()
    )
    db.session.add(record)
    db.session.commit()
    return jsonify({"message": "Medical record created", "record": record.to_dict()}), 201


@records_bp.route('/patient/<int:patient_id>', methods=['GET'])
@jwt_required()
def get_patient_records(patient_id):
    """Get complete EHR for a patient. Doctors see all; patients see own only."""
    user_id = int(get_jwt_identity())
    claims  = get_jwt()
    role    = claims.get('role')

    if role == 'patient':
        patient = Patient.query.filter_by(user_id=user_id).first()
        if not patient or patient.id != patient_id:
            return jsonify({"error": "Not authorized"}), 403

    patient = Patient.query.get_or_404(patient_id)
    records = MedicalRecord.query.filter_by(patient_id=patient_id).order_by(
        MedicalRecord.record_date.desc()
    ).all()

    appointments = Appointment.query.filter_by(patient_id=patient_id).order_by(
        Appointment.created_at.desc()
    ).all()

    return jsonify({
        "patient": patient.to_dict(),
        "medical_records": [r.to_dict() for r in records],
        "appointments": [a.to_dict() for a in appointments],
        "summary": {
            "total_visits": len(appointments),
            "total_records": len(records),
            "latest_diagnosis": records[0].diagnosis if records else None
        }
    }), 200


@records_bp.route('/<int:record_id>', methods=['PUT'])
@jwt_required()
@role_required('doctor')
def update_record(record_id):
    """Doctor updates diagnosis, prescription, notes on a record."""
    user_id = int(get_jwt_identity())
    doctor  = Doctor.query.filter_by(user_id=user_id).first()
    record  = MedicalRecord.query.get_or_404(record_id)

    if record.doctor_id != doctor.id:
        return jsonify({"error": "Not authorized to modify this record"}), 403

    data = request.get_json()
    for field in ['diagnosis', 'prescription', 'notes']:
        if field in data:
            setattr(record, field, data[field])

    if 'follow_up_date' in data:
        try:
            record.follow_up_date = (
                datetime.fromisoformat(data['follow_up_date'])
                if data['follow_up_date'] else None
            )
        except ValueError:
            return jsonify({"error": "Invalid follow_up_date format"}), 400

    db.session.commit()
    return jsonify({"message": "Record updated", "record": record.to_dict()}), 200


@records_bp.route('/my', methods=['GET'])
@jwt_required()
@role_required('patient')
def get_my_records():
    """Patient views their own full EHR including appointments."""
    user_id = int(get_jwt_identity())
    patient = Patient.query.filter_by(user_id=user_id).first()
    if not patient:
        return jsonify({"error": "Patient profile not found"}), 404

    records = MedicalRecord.query.filter_by(patient_id=patient.id).order_by(
        MedicalRecord.record_date.desc()
    ).all()

    appointments = Appointment.query.filter_by(patient_id=patient.id).order_by(
        Appointment.created_at.desc()
    ).all()

    return jsonify({
        "patient": patient.to_dict(),
        "medical_records": [r.to_dict() for r in records],
        "appointments": [a.to_dict() for a in appointments],
        "total_records": len(records),
        "total_visits": len(appointments)
    }), 200


@records_bp.route('/appointment/<int:appointment_id>', methods=['POST'])
@jwt_required()
@role_required('doctor')
def create_record_for_appointment(appointment_id):
    """
    Doctor adds diagnosis + prescription directly from an appointment.
    Called from the doctor's appointment queue after consultation.
    """
    user_id = int(get_jwt_identity())
    doctor  = Doctor.query.filter_by(user_id=user_id).first()
    if not doctor:
        return jsonify({"error": "Doctor profile not found"}), 404

    appointment = Appointment.query.get_or_404(appointment_id)

    if appointment.doctor_id != doctor.id:
        return jsonify({"error": "Not authorized"}), 403

    data      = request.get_json()
    diagnosis = data.get('diagnosis', '').strip()
    if not diagnosis:
        return jsonify({"error": "'diagnosis' is required"}), 400

    # Check if record already exists for this appointment
    existing = MedicalRecord.query.filter_by(appointment_id=appointment_id).first()
    if existing:
        # Update existing
        existing.diagnosis    = diagnosis
        existing.prescription = data.get('prescription', existing.prescription)
        existing.notes        = data.get('notes', existing.notes)
        if data.get('follow_up_date'):
            try:
                existing.follow_up_date = datetime.fromisoformat(data['follow_up_date'])
            except ValueError:
                pass
        db.session.commit()
        return jsonify({"message": "Record updated", "record": existing.to_dict()}), 200

    follow_up = None
    if data.get('follow_up_date'):
        try:
            follow_up = datetime.fromisoformat(data['follow_up_date'])
        except ValueError:
            pass

    record = MedicalRecord(
        patient_id=appointment.patient_id,
        doctor_id=doctor.id,
        appointment_id=appointment_id,
        diagnosis=diagnosis,
        prescription=data.get('prescription', ''),
        notes=data.get('notes', ''),
        follow_up_date=follow_up,
        record_date=datetime.utcnow()
    )
    db.session.add(record)
    db.session.commit()
    return jsonify({"message": "Medical record created", "record": record.to_dict()}), 201


@records_bp.route('/appointment/<int:appointment_id>', methods=['GET'])
@jwt_required()
def get_record_for_appointment(appointment_id):
    """Get medical record for a specific appointment."""
    record = MedicalRecord.query.filter_by(appointment_id=appointment_id).first()
    if not record:
        return jsonify({"record": None}), 200
    return jsonify({"record": record.to_dict()}), 200