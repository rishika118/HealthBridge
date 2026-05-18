from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app import db
from models import Patient, User
from utils.decorators import role_required

patients_bp = Blueprint('patients', __name__)

@patients_bp.route('/', methods=['GET'])
@jwt_required()
@role_required('doctor', 'admin')
def list_patients():
    patients = Patient.query.join(User).filter(User.is_active == True).all()
    return jsonify({"patients": [p.to_dict() for p in patients]}), 200

@patients_bp.route('/<int:patient_id>', methods=['GET'])
@jwt_required()
def get_patient(patient_id):
    user_id = int(get_jwt_identity())
    claims  = get_jwt()
    role    = claims.get('role')

    if role == 'patient':
        patient = Patient.query.filter_by(user_id=user_id).first()
        if not patient or patient.id != patient_id:
            return jsonify({"error": "Not authorized"}), 403

    patient = Patient.query.get_or_404(patient_id)
    return jsonify({"patient": patient.to_dict()}), 200

@patients_bp.route('/profile', methods=['PUT'])
@jwt_required()
@role_required('patient')
def update_profile():
    user_id = int(get_jwt_identity())
    patient = Patient.query.filter_by(user_id=user_id).first_or_404()
    data = request.get_json()

    editable = ['date_of_birth', 'blood_group', 'allergies', 'emergency_contact', 'emergency_phone', 'address']
    for field in editable:
        if field in data:
            setattr(patient, field, data[field])

    user = User.query.get(user_id)
    for field in ['first_name', 'last_name', 'phone']:
        if field in data:
            setattr(user, field, data[field])

    db.session.commit()
    return jsonify({"patient": patient.to_dict()}), 200