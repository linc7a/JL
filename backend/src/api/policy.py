from flask import Blueprint, request, jsonify
from backend.src.services.policy_crawler import create_policy_crawler
from backend.src.services.policy_upload import save_policy_document, delete_policy_document, revectorize_policy_document
from backend.src.services.vector_service import create_vector_service
from backend.src.models.policy import Policy
from backend.src.models.policy_document import PolicyDocument
from backend.src import db
from backend.src.utils.auth import get_current_user_id
import json

bp = Blueprint('policy', __name__, url_prefix='/api/policy')

@bp.route('/urls', methods=['GET'])
def get_policy_urls():
    """Get all policy URLs"""
    try:
        policies = Policy.query.all()
        policy_list = [{
            'id': policy.id,
            'url': policy.url,
            'name': policy.name,
            'last_crawled': policy.last_crawled.isoformat() if policy.last_crawled else None,
            'created_at': policy.created_at.isoformat()
        } for policy in policies]
        
        return jsonify({
            'policies': policy_list
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/urls', methods=['POST'])
def add_policy_url():
    """Add a new policy URL"""
    try:
        data = request.get_json()
        url = data.get('url')
        name = data.get('name', url)
        
        if not url:
            return jsonify({'error': 'URL is required'}), 400
        
        # Check if URL already exists
        existing_policy = Policy.query.filter_by(url=url).first()
        if existing_policy:
            return jsonify({'error': 'URL already exists'}), 400
        
        # Create new policy
        policy = Policy(url=url, name=name)
        db.session.add(policy)
        db.session.commit()
        
        return jsonify({
            'id': policy.id,
            'url': policy.url,
            'name': policy.name,
            'created_at': policy.created_at.isoformat()
        }), 201
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/urls/<int:policy_id>', methods=['DELETE'])
def delete_policy_url(policy_id):
    """Delete a policy URL"""
    try:
        policy = Policy.query.get(policy_id)
        if not policy:
            return jsonify({'error': 'Policy not found'}), 404
        
        # Delete associated policy documents
        policy_docs = PolicyDocument.query.filter_by(policy_id=policy_id).all()
        for doc in policy_docs:
            db.session.delete(doc)
        
        # Delete policy
        db.session.delete(policy)
        db.session.commit()
        
        return jsonify({'message': 'Policy deleted successfully'})
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/crawl/<int:policy_id>', methods=['POST'])
def crawl_policy(policy_id):
    """Crawl a specific policy URL"""
    try:
        policy = Policy.query.get(policy_id)
        if not policy:
            return jsonify({'error': 'Policy not found'}), 404
        
        # Create crawler and crawl
        crawler = create_policy_crawler()
        result = crawler.crawl_policy_website(policy.url, policy_id)
        
        if result['success']:
            return jsonify({
                'message': 'Policy crawled successfully',
                'file_path': result['file_path']
            })
        else:
            return jsonify({'error': result['error']}), 500
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/crawl-all', methods=['POST'])
def crawl_all_policies():
    """Crawl all policy URLs"""
    try:
        policies = Policy.query.all()
        policy_urls = [policy.url for policy in policies]
        
        # Create crawler and crawl all
        crawler = create_policy_crawler()
        results = crawler.crawl_multiple_policies(policy_urls)
        
        return jsonify({
            'message': 'All policies crawled',
            'results': results
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/documents', methods=['POST'])
def upload_policy_document():
    """Upload a policy document"""
    try:
        # Check if file is present in request
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Save policy document
        result = save_policy_document(file, file.filename)
        
        return jsonify({
            'message': 'Policy document uploaded successfully',
            'policy_id': result['policy_id'],
            'policy_doc_id': result['policy_doc_id']
        }), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/documents', methods=['GET'])
def get_policy_documents():
    """Get all policy documents"""
    try:
        policy_docs = PolicyDocument.query.all()
        doc_list = [{
            'id': doc.id,
            'policy_id': doc.policy_id,
            'file_name': doc.file_name,
            'file_path': doc.file_path,
            'vector_id': doc.vector_id,
            'created_at': doc.created_at.isoformat()
        } for doc in policy_docs]
        
        return jsonify({
            'documents': doc_list
        })
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/documents/<int:doc_id>', methods=['DELETE'])
def delete_policy_document_endpoint(doc_id):
    """Delete a policy document"""
    try:
        result = delete_policy_document(doc_id)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/documents/<int:doc_id>/revectorize', methods=['POST'])
def revectorize_policy_document_endpoint(doc_id):
    """Re-vectorize a policy document"""
    try:
        result = revectorize_policy_document(doc_id)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500