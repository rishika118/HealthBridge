import uuid
from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    jwt_required,
    get_jwt_identity,
    get_jwt
)

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app import db

from models import (
    Appointment,
    TimeSlot,
    Doctor,
    Patient,
    AppointmentStatus,
    Priority,
    NotificationType
)

from services.triage import assess_priority
from services.notification_service import create_notification
from utils.decorators import role_required

appointments_bp = Blueprint('appointments', __name__)


def generate_meeting_link(appointment_id):
    token = uuid.uuid4().hex[:12]
    return f"https://meet.healthcare-platform.com/consult/{appointment_id}-{token}"


@appointments_bp.route('/slots', methods=['POST'])
@jwt_required()
@role_required('doctor')
def create_slots():

    user_id = int(get_jwt_identity())

    doctor = Doctor.query.filter_by(
        user_id=user_id
    ).first()

    if not doctor:
        return jsonify({
            "error": "Doctor profile not found"
        }), 404

    data = request.get_json()

    slots = data.get('slots', [])

    if not slots:
        return jsonify({
            "error": "At least one slot required"
        }), 400

    created = []

    for slot_data in slots:

        try:
            start = datetime.fromisoformat(
                slot_data['start_time']
            )

            end = datetime.fromisoformat(
                slot_data['end_time']
            )

        except (KeyError, ValueError):

            return jsonify({
                "error": "Invalid datetime format"
            }), 400

        if end <= start:
            return jsonify({
                "error": "end_time must be after start_time"
            }), 400

        slot = TimeSlot(
            doctor_id=doctor.id,
            start_time=start,
            end_time=end
        )

        db.session.add(slot)

        try:
            db.session.flush()
            created.append(slot.to_dict())

        except IntegrityError:
            db.session.rollback()

            return jsonify({
                "error": "Slot already exists"
            }), 409

    db.session.commit()

    return jsonify({
        "message": "Slots created",
        "slots": created
    }), 201


@appointments_bp.route('/slots/doctor/<int:doctor_id>', methods=['GET'])
@jwt_required()
def get_available_slots(doctor_id):

    slots = TimeSlot.query.filter_by(
        doctor_id=doctor_id,
        is_booked=False
    ).filter(
        TimeSlot.start_time > datetime.utcnow()
    ).order_by(
        TimeSlot.start_time
    ).all()

    return jsonify({
        "slots": [s.to_dict() for s in slots]
    }), 200


@appointments_bp.route('/book', methods=['POST'])
@jwt_required()
@role_required('patient')
def book_appointment():

    user_id = int(get_jwt_identity())

    patient = Patient.query.filter_by(
        user_id=user_id
    ).first()

    if not patient:
        return jsonify({
            "error": "Patient profile not found"
        }), 404

    data = request.get_json()

    slot_id = data.get('slot_id')
    doctor_id = data.get('doctor_id')
    symptoms = data.get('symptoms', '')

    if not slot_id or not doctor_id:
        return jsonify({
            "error": "slot_id and doctor_id required"
        }), 400

    slot = db.session.execute(
        select(TimeSlot)
        .where(TimeSlot.id == slot_id)
        .with_for_update()
    ).scalar_one_or_none()

    if not slot:
        return jsonify({
            "error": "Slot not found"
        }), 404

    if slot.is_booked:
        return jsonify({
            "error": "Slot already booked"
        }), 409

    priority_value = assess_priority(symptoms)

    priority_enum = Priority[
        priority_value.upper()
    ]

    slot.is_booked = True

    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=doctor_id,
        time_slot_id=slot.id,
        symptoms=symptoms,
        priority=priority_enum,
        status=AppointmentStatus.CONFIRMED,
        meeting_link=None
    )

    db.session.add(appointment)
    db.session.flush()

    appointment.meeting_link = generate_meeting_link(
        appointment.id
    )

    create_notification(
        user_id=patient.user_id,
        title="Appointment Confirmed",
        message="Your appointment has been confirmed.",
        notif_type=NotificationType.CONFIRMATION
    )

    db.session.commit()

    return jsonify({
        "message": "Appointment booked successfully",
        "appointment": appointment.to_dict(),
        "meeting_link": appointment.meeting_link
    }), 201


@appointments_bp.route('/my', methods=['GET'])
@jwt_required()
def get_my_appointments():

    user_id = int(get_jwt_identity())

    claims = get_jwt()

    role = claims.get('role')

    if role == 'patient':

        patient = Patient.query.filter_by(
            user_id=user_id
        ).first()

        if not patient:
            return jsonify({
                "appointments": []
            }), 200

        appointments = Appointment.query.filter_by(
            patient_id=patient.id
        ).all()

    elif role == 'doctor':

        doctor = Doctor.query.filter_by(
            user_id=user_id
        ).first()

        if not doctor:
            return jsonify({
                "appointments": []
            }), 200

        appointments = Appointment.query.filter_by(
            doctor_id=doctor.id
        ).all()

    else:
        appointments = Appointment.query.all()

    return jsonify({
        "appointments": [
            a.to_dict() for a in appointments
        ]
    }), 200


@appointments_bp.route('/<int:appointment_id>/cancel', methods=['PUT'])
@jwt_required()
def cancel_appointment(appointment_id):

    appointment = Appointment.query.get_or_404(
        appointment_id
    )

    appointment.status = AppointmentStatus.CANCELLED

    if appointment.time_slot:
        appointment.time_slot.is_booked = False

    db.session.commit()

    return jsonify({
        "message": "Appointment cancelled"
    }), 200


@appointments_bp.route('/<int:appointment_id>/join', methods=['GET'])
@jwt_required()
def join_consultation(appointment_id):

    appointment = Appointment.query.get_or_404(
        appointment_id
    )

    return jsonify({
        "meeting_link": appointment.meeting_link
    }), 200


@appointments_bp.route('/queue/priority', methods=['GET'])
@jwt_required()
@role_required('doctor', 'admin')
def get_priority_queue():

    appointments = Appointment.query.filter_by(
        status=AppointmentStatus.CONFIRMED
    ).all()

    return jsonify({
        "queue": [
            a.to_dict() for a in appointments
        ]
    }), 200


@appointments_bp.route('/<int:appointment_id>/request-video', methods=['POST'])
@jwt_required()
@role_required('patient')
def request_video(appointment_id):

    appointment = Appointment.query.get_or_404(
        appointment_id
    )

    appointment.notes = (
        appointment.notes or ''
    ) + '[VIDEO_REQUESTED]'

    db.session.commit()

    return jsonify({
        "message": "Video consultation requested"
    }), 200


@appointments_bp.route('/<int:appointment_id>/send-video-link', methods=['POST'])
@jwt_required()
@role_required('doctor')
def send_video_link(appointment_id):

    appointment = Appointment.query.get_or_404(
        appointment_id
    )

    link = generate_meeting_link(
        appointment_id
    )

    appointment.meeting_link = link

    appointment.notes = (
        appointment.notes or ''
    ) + '[VIDEO_LINK_SENT]'

    db.session.commit()

    return jsonify({
        "message": "Video link sent",
        "meeting_link": link
    }), 200


@appointments_bp.route('/<int:appointment_id>/video-status', methods=['GET'])
@jwt_required()
def get_video_status(appointment_id):

    appointment = Appointment.query.get_or_404(
        appointment_id
    )

    notes = appointment.notes or ''

    return jsonify({
        "video_requested": '[VIDEO_REQUESTED]' in notes,
        "video_link_sent": '[VIDEO_LINK_SENT]' in notes,
        "meeting_link": appointment.meeting_link
    }), 200