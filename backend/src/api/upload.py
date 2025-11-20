from flask import Blueprint, request, jsonify
from backend.src.services.file_parser import parse_emission_data
from backend.src.services.chart_service import generate_trend_chart, calculate_compliance_score, generate_recommendations
from backend.src.utils.auth import get_current_user_id
from backend.src.utils.errors import APIException
import os

bp = Blueprint('upload', __name__, url_prefix='/api/upload')

@bp.route('/carbon-data', methods=['POST'])
def upload_carbon_data():
    """Upload carbon emission data file and generate trend chart"""
    try:
        # Check if file is present in request
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Parse emission data
        data = parse_emission_data(file, file.filename)
        
        # Generate chart
        chart_html = generate_trend_chart(data)
        
        # Calculate compliance score
        compliance_score = calculate_compliance_score(data)
        
        # Generate recommendations
        recommendations = generate_recommendations(compliance_score)
        
        # Return response
        return jsonify({
            'chart': chart_html,
            'compliance_score': compliance_score,
            'recommendations': recommendations,
            'data_points': len(data)
        })
    
    except APIException as e:
        return jsonify({'error': e.message}), e.status_code
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500