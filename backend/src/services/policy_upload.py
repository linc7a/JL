import os
from werkzeug.utils import secure_filename
from backend.src.models.policy import Policy
from backend.src.models.policy_document import PolicyDocument
from backend.src import db
from backend.src.utils.errors import APIException

# Allowed file extensions and their MIME types for policy documents
ALLOWED_EXTENSIONS = {
    'pdf': 'application/pdf',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'txt': 'text/plain'
}

def allowed_file(filename):
    """Check if file extension is allowed for policy documents"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def validate_file_size(file):
    """Validate file size is within limit (50MB)"""
    file.seek(0, os.SEEK_END)
    file_length = file.tell()
    file.seek(0)
    return file_length <= 50 * 1024 * 1024  # 50MB

def save_policy_document(file, filename, policy_id=None):
    """Save uploaded policy document to disk and database"""
    # Validate file
    if not allowed_file(filename):
        raise APIException("File format not allowed for policy documents", 400)
    
    if not validate_file_size(file):
        raise APIException("File size exceeds 50MB limit", 400)
    
    # Secure filename
    secured_filename = secure_filename(filename)
    
    # Create directory if it doesn't exist
    policy_dir = os.path.join("data", "policies")
    os.makedirs(policy_dir, exist_ok=True)
    
    # Save file to disk
    file_path = os.path.join(policy_dir, secured_filename)
    file.save(file_path)
    
    # Create or update policy record if policy_id is provided
    policy = None
    if policy_id:
        policy = Policy.query.get(policy_id)
    
    if not policy:
        # Create new policy record
        policy = Policy(
            url=f"file://{secured_filename}",
            name=secured_filename
        )
        db.session.add(policy)
        db.session.flush()  # Get the policy ID
    
    # Create policy document record
    policy_doc = PolicyDocument(
        policy_id=policy.id,
        file_name=secured_filename,
        file_path=file_path,
        group_id=1  # Default group ID
    )
    db.session.add(policy_doc)
    db.session.commit()
    
    return {
        'policy_id': policy.id,
        'policy_doc_id': policy_doc.id,
        'file_path': file_path
    }

def delete_policy_document(policy_doc_id):
    """Delete policy document from disk and database"""
    # Get policy document record
    policy_doc = PolicyDocument.query.get(policy_doc_id)
    
    if not policy_doc:
        raise APIException("Policy document not found", 404)
    
    # Delete file from disk
    if os.path.exists(policy_doc.file_path):
        os.remove(policy_doc.file_path)
    
    # Delete record from database
    db.session.delete(policy_doc)
    db.session.commit()
    
    return {
        'success': True,
        'message': 'Policy document deleted successfully'
    }

def revectorize_policy_document(policy_doc_id):
    """Re-vectorize policy document"""
    # In a real implementation, this would re-process the document with the vectorization service
    # For now, we'll just return a mock response
    return {
        'success': True,
        'message': 'Policy document re-vectorization triggered',
        'policy_doc_id': policy_doc_id
    }