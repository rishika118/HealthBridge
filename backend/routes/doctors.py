from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app import db
from models import Doctor, User
from utils.decorators import role_required

doctors_bp = Blueprint('doctors', __name__)

@doctors_bp.route('/', methods=['GET'])
@jwt_required()
def list_doctors():
    specialization = request.args.get('specialization')
    query = Doctor.query.join(User).filter(User.is_active == True, Doctor.available == True)
    if specialization:
        query = query.filter(Doctor.specialization.ilike(f'%{specialization}%'))
    doctors = query.all()
    return jsonify({"doctors": [d.to_dict() for d in doctors]}), 200

@doctors_bp.route('/<int:doctor_id>', methods=['GET'])
@jwt_required()
def get_doctor(doctor_id):
    doctor = Doctor.query.get_or_404(doctor_id)
    return jsonify({"doctor": doctor.to_dict()}), 200

@doctors_bp.route('/profile', methods=['PUT'])
@jwt_required()
@role_required('doctor')
def update_profile():
    user_id = int(get_jwt_identity())
    doctor  = Doctor.query.filter_by(user_id=user_id).first_or_404()
    data    = request.get_json()

    editable = ['specialization', 'bio', 'consultation_fee', 'years_experience', 'available']
    for field in editable:
        if field in data:
            setattr(doctor, field, data[field])

    user = User.query.get(user_id)
    for field in ['first_name', 'last_name', 'phone']:
        if field in data:
            setattr(user, field, data[field])

    db.session.commit()
    return jsonify({"doctor": doctor.to_dict()}), 200