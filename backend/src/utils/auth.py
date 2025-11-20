import bcrypt
from datetime import datetime, timedelta
from flask_jwt_extended import create_access_token, get_jwt_identity

def hash_password(password):
    """Hash a password using bcrypt"""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt)

def verify_password(password, hashed):
    """Verify a password against its hash"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed)

def create_token(user_id):
    """Create a JWT token for a user"""
    expires = timedelta(hours=24)
    return create_access_token(identity=user_id, expires_delta=expires)

def get_current_user_id():
    """Get the current user ID from JWT token"""
    return get_jwt_identity()