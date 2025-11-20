from functools import wraps
from flask import request, jsonify
from backend.src.utils.auth import get_current_user_id
from backend.src.models.user import User
from backend.src import db

def role_required(required_roles):
    """Decorator to require specific roles for accessing endpoints"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            try:
                # Get user ID from JWT token
                user_id = get_current_user_id()
                
                # Get user with role information
                user = User.query.join(User.role).filter(User.id == user_id).first()
                
                if not user:
                    return jsonify({'error': 'User not found'}), 404
                
                # Check if user has required role
                if user.role.name not in required_roles:
                    return jsonify({'error': 'Insufficient permissions'}), 403
                
                # Add user to request context
                request.current_user = user
                
                return f(*args, **kwargs)
            except Exception as e:
                return jsonify({'error': 'Authentication required'}), 401
        return decorated_function
    return decorator

def get_current_user():
    """Get current user from request context"""
    return getattr(request, 'current_user', None)