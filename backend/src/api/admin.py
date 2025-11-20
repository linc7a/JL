from flask import Blueprint, request, jsonify
from backend.src.models.user import User
from backend.src.models.role import Role
from backend.src.middleware.rbac import role_required
from backend.src.utils.auth import hash_password
from backend.src import db

bp = Blueprint('admin', __name__, url_prefix='/api/admin')

@bp.route('/users', methods=['GET'])
@role_required(['super', 'admin'])
def get_users():
    """Get all users (admin only)"""
    try:
        users = User.query.all()
        user_list = [{
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': user.role.name,
            'group_id': user.group_id,
            'created_at': user.created_at.isoformat()
        } for user in users]
        
        return jsonify({
            'users': user_list
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/users/<int:user_id>/approve', methods=['POST'])
@role_required(['super', 'admin'])
def approve_user(user_id):
    """Approve a new user (admin only)"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # In a real implementation, you might want to implement a more sophisticated approval system
        # For now, we'll just return a success message
        return jsonify({
            'message': f'User {user.username} approved successfully'
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/users/<int:user_id>/role', methods=['PUT'])
@role_required(['super'])
def change_user_role(user_id):
    """Change user role (super admin only)"""
    try:
        # Get data from request
        data = request.get_json()
        new_role_name = data.get('role')
        
        if not new_role_name:
            return jsonify({'error': 'Role is required'}), 400
        
        # Check if role exists
        role = Role.query.filter_by(name=new_role_name).first()
        if not role:
            return jsonify({'error': 'Role not found'}), 404
        
        # Get user
        user = User.query.get(user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Change user role
        user.role_id = role.id
        db.session.commit()
        
        return jsonify({
            'message': f'User {user.username} role changed to {role.name}'
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/users/<int:user_id>/reset-password', methods=['POST'])
@role_required(['super', 'admin'])
def reset_user_password(user_id):
    """Reset user password (admin only)"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Generate a random password
        import secrets
        import string
        
        alphabet = string.ascii_letters + string.digits
        new_password = ''.join(secrets.choice(alphabet) for _ in range(12))
        
        # Hash the new password
        hashed_password = hash_password(new_password)
        user.hashed_password = hashed_password
        db.session.commit()
        
        # In a real implementation, you would email the new password to the user
        # For now, we'll just return it in the response (NOT recommended for production)
        return jsonify({
            'message': 'Password reset successfully',
            'new_password': new_password  # REMOVE IN PRODUCTION
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/audit-log', methods=['GET'])
@role_required(['super', 'admin'])
def get_audit_log():
    """Get audit log (admin only)"""
    try:
        # Import AuditLog here to avoid circular imports
        from backend.src.models.audit_log import AuditLog
        
        # Get pagination parameters
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        
        # Query audit log with pagination
        audit_logs = AuditLog.query.order_by(AuditLog.timestamp.desc()).paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        log_list = [{
            'id': log.id,
            'operator': log.operator,
            'action': log.action,
            'target': log.target,
            'ip': log.ip,
            'ua': log.ua,
            'timestamp': log.timestamp.isoformat()
        } for log in audit_logs.items]
        
        return jsonify({
            'logs': log_list,
            'total': audit_logs.total,
            'pages': audit_logs.pages,
            'current_page': page
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500