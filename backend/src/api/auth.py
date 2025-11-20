from flask import Blueprint, request, jsonify
from backend.src.models.user import User
from backend.src.models.role import Role
from backend.src.utils.auth import hash_password, verify_password, create_token
from backend.src.utils.errors import APIException
from backend.src import db
import secrets
import string

bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@bp.route('/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        # Get data from request
        data = request.get_json()
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        verification_code = data.get('verification_code')
        
        # Validate input
        if not username or not email or not password or not verification_code:
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Check if user already exists
        if User.query.filter_by(username=username).first():
            return jsonify({'error': 'Username already exists'}), 400
        
        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already exists'}), 400
        
        # In a real implementation, you would verify the email verification code
        # For now, we'll just check if it's present
        if not verification_code:
            return jsonify({'error': 'Email verification required'}), 400
        
        # Get default role (regular user)
        user_role = Role.query.filter_by(name='user').first()
        if not user_role:
            # Create default roles if they don't exist
            super_role = Role(name='super', description='Super Administrator')
            admin_role = Role(name='admin', description='Administrator')
            user_role = Role(name='user', description='Regular User')
            
            db.session.add(super_role)
            db.session.add(admin_role)
            db.session.add(user_role)
            db.session.commit()
        
        # Hash password
        hashed_password = hash_password(password)
        
        # Create user
        user = User(
            username=username,
            email=email,
            hashed_password=hashed_password,
            role_id=user_role.id,
            group_id=1  # Default group
        )
        db.session.add(user)
        db.session.commit()
        
        # Create token
        token = create_token(user.id)
        
        return jsonify({
            'message': 'User registered successfully',
            'token': token,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'role': user_role.name
            }
        }), 201
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/login', methods=['POST'])
def login():
    """Login user"""
    try:
        # Get data from request
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        # Validate input
        if not username or not password:
            return jsonify({'error': 'Missing username or password'}), 400
        
        # Find user
        user = User.query.filter_by(username=username).first()
        if not user:
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Verify password
        if not verify_password(password, user.hashed_password):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Create token
        token = create_token(user.id)
        
        return jsonify({
            'message': 'Login successful',
            'token': token,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'role': user.role.name
            }
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/refresh', methods=['POST'])
def refresh():
    """Refresh JWT token"""
    try:
        # In a real implementation, you would verify the refresh token
        # For now, we'll just create a new access token
        from backend.src.utils.auth import get_current_user_id
        user_id = get_current_user_id()
        
        # Create new token
        token = create_token(user_id)
        
        return jsonify({
            'token': token
        })
    except Exception as e:
        return jsonify({'error': 'Invalid refresh token'}), 401

@bp.route('/send-verification-code', methods=['POST'])
def send_verification_code():
    """Send email verification code"""
    try:
        # Get data from request
        data = request.get_json()
        email = data.get('email')
        
        if not email:
            return jsonify({'error': 'Email is required'}), 400
        
        # Generate verification code
        verification_code = ''.join(secrets.choice(string.digits) for _ in range(6))
        
        # In a real implementation, you would send the code to the user's email
        # For now, we'll just return it in the response (NOT recommended for production)
        return jsonify({
            'message': 'Verification code sent',
            'verification_code': verification_code  # REMOVE IN PRODUCTION
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/reset-password', methods=['POST'])
def reset_password():
    """Reset user password"""
    try:
        # Get data from request
        data = request.get_json()
        email = data.get('email')
        verification_code = data.get('verification_code')
        new_password = data.get('new_password')
        
        # Validate input
        if not email or not verification_code or not new_password:
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Find user
        user = User.query.filter_by(email=email).first()
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # In a real implementation, you would verify the email verification code
        # For now, we'll just check if it's present
        if not verification_code:
            return jsonify({'error': 'Invalid verification code'}), 400
        
        # Hash new password
        hashed_password = hash_password(new_password)
        user.hashed_password = hashed_password
        db.session.commit()
        
        return jsonify({
            'message': 'Password reset successfully'
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500