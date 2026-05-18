from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, create_refresh_token,
    jwt_required, get_jwt_identity, get_jwt
)
from app import db, bcrypt
from models import User, Doctor, Patient, UserRole
from utils.validators import validate_email, validate_password
from utils.decorators import role_required

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body required"}), 400

    required = ['email', 'password', 'first_name', 'last_name']
    for field in required:
        if not data.get(field):
            return jsonify({"error": f"'{field}' is required"}), 400

    if not validate_email(data['email']):
        return jsonify({"error": "Invalid email format"}), 400

    if not validate_password(data['password']):
        return jsonify({"error": "Password must be at least 8 characters with 1 uppercase, 1 number"}), 400

    if User.query.filter_by(email=data['email'].lower()).first():
        return jsonify({"error": "Email already registered"}), 409

    role_map = {'patient': UserRole.PATIENT, 'doctor': UserRole.DOCTOR, 'admin': UserRole.ADMIN}
    role = role_map.get(data.get('role', 'patient'), UserRole.PATIENT)

    hashed_pw = bcrypt.generate_password_hash(data['password']).decode('utf-8')
    user = User(
        email=data['email'].lower(),
        password_hash=hashed_pw,
        first_name=data['first_name'],
        last_name=data['last_name'],
        phone=data.get('phone'),
        role=role
    )
    db.session.add(user)
    db.session.flush()

    if role == UserRole.DOCTOR:
        if not data.get('specialization') or not data.get('license_number'):
            db.session.rollback()
            return jsonify({"error": "Doctor requires 'specialization' and 'license_number'"}), 400
        doctor = Doctor(
            user_id=user.id,
            specialization=data['specialization'],
            license_number=data['license_number'],
            bio=data.get('bio', ''),
            consultation_fee=data.get('consultation_fee', 0),
            years_experience=data.get('years_experience', 0)
        )
        db.session.add(doctor)

    elif role == UserRole.PATIENT:
        patient = Patient(
            user_id=user.id,
            date_of_birth=data.get('date_of_birth'),
            blood_group=data.get('blood_group'),
            allergies=data.get('allergies'),
            emergency_contact=data.get('emergency_contact'),
            emergency_phone=data.get('emergency_phone'),
            address=data.get('address')
        )
        db.session.add(patient)

    db.session.commit()

    additional_claims = {"role": role.value}
    access_token  = create_access_token(identity=str(user.id), additional_claims=additional_claims)
    refresh_token = create_refresh_token(identity=str(user.id), additional_claims=additional_claims)

    return jsonify({
        "message": "Registration successful",
        "user": user.to_dict(),
        "access_token": access_token,
        "refresh_token": refresh_token
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({"error": "Email and password required"}), 400

    user = User.query.filter_by(email=data['email'].lower()).first()
    if not user or not bcrypt.check_password_hash(user.password_hash, data['password']):
        return jsonify({"error": "Invalid email or password"}), 401

    if not user.is_active:
        return jsonify({"error": "Account is deactivated"}), 403

    additional_claims = {"role": user.role.value}
    access_token  = create_access_token(identity=str(user.id), additional_claims=additional_claims)
    refresh_token = create_refresh_token(identity=str(user.id), additional_claims=additional_claims)

    profile = None
    if user.role == UserRole.DOCTOR and user.doctor_profile:
        profile = user.doctor_profile.to_dict()
    elif user.role == UserRole.PATIENT and user.patient_profile:
        profile = user.patient_profile.to_dict()

    return jsonify({
        "message": "Login successful",
        "user": user.to_dict(),
        "profile": profile,
        "access_token": access_token,
        "refresh_token": refresh_token
    }), 200


@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    identity = get_jwt_identity()
    claims = get_jwt()
    new_token = create_access_token(
        identity=identity,
        additional_claims={"role": claims.get("role")}
    )
    return jsonify({"access_token": new_token}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)

    profile = None
    if user.role == UserRole.DOCTOR and user.doctor_profile:
        profile = user.doctor_profile.to_dict()
    elif user.role == UserRole.PATIENT and user.patient_profile:
        profile = user.patient_profile.to_dict()

    return jsonify({"user": user.to_dict(), "profile": profile}), 200


@auth_bp.route('/change-password', methods=['PUT'])
@jwt_required()
def change_password():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    if not bcrypt.check_password_hash(user.password_hash, data.get('current_password', '')):
        return jsonify({"error": "Current password incorrect"}), 400

    if not validate_password(data.get('new_password', '')):
        return jsonify({"error": "Password must be at least 8 characters with 1 uppercase, 1 number"}), 400

    user.password_hash = bcrypt.generate_password_hash(data['new_password']).decode('utf-8')
    db.session.commit()
    return jsonify({"message": "Password updated successfully"}), 200