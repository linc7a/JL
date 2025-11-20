from flask import Blueprint, request, jsonify
from backend.src.services.llm_agent import create_agent
from backend.src.models.chat_history import ChatHistory
from backend.src.utils.auth import get_current_user_id
from backend.src import db
import json

bp = Blueprint('chat', __name__, url_prefix='/api/chat')

@bp.route('/message', methods=['POST'])
def chat_message():
    """Handle chat messages with LLM agent"""
    try:
        # Get user ID from JWT token
        user_id = get_current_user_id()
        
        # Get message from request
        data = request.get_json()
        message = data.get('message')
        
        if not message:
            return jsonify({'error': 'Message is required'}), 400
        
        # Create agent
        agent = create_agent()
        
        # Get response from agent
        response = agent.invoke({"input": message})
        response_text = response["output"]
        
        # Save to chat history
        chat_entry = ChatHistory(
            user_id=user_id,
            message=message,
            response=response_text
        )
        db.session.add(chat_entry)
        db.session.commit()
        
        # Return response
        return jsonify({
            'response': response_text,
            'chat_id': chat_entry.id
        })
    
    except Exception as e:
        print(f"Chat error: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/history', methods=['GET'])
def chat_history():
    """Get chat history for current user"""
    try:
        # Get user ID from JWT token
        user_id = get_current_user_id()
        
        # Get chat history
        history = ChatHistory.query.filter_by(user_id=user_id).order_by(ChatHistory.created_at.desc()).limit(20).all()
        
        # Format history
        formatted_history = [{
            'id': entry.id,
            'message': entry.message,
            'response': entry.response,
            'timestamp': entry.created_at.isoformat()
        } for entry in history]
        
        return jsonify({
            'history': formatted_history
        })
    
    except Exception as e:
        print(f"Chat history error: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500