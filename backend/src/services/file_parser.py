import pandas as pd
import os
from werkzeug.utils import secure_filename
from backend.src.utils.errors import APIException

# Allowed file extensions and their MIME types
ALLOWED_EXTENSIONS = {
    'csv': 'text/csv',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
}

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def validate_file_size(file):
    """Validate file size is within limit (50MB)"""
    file.seek(0, os.SEEK_END)
    file_length = file.tell()
    file.seek(0)
    return file_length <= 50 * 1024 * 1024  # 50MB

def parse_emission_data(file, filename):
    """Parse emission data from CSV or XLSX file"""
    # Validate file
    if not allowed_file(filename):
        raise APIException("File format not allowed", 400)
    
    if not validate_file_size(file):
        raise APIException("File size exceeds 50MB limit", 400)
    
    # Parse based on file extension
    extension = filename.rsplit('.', 1)[1].lower()
    
    try:
        if extension == 'csv':
            df = pd.read_csv(file)
        elif extension == 'xlsx':
            df = pd.read_excel(file)
        else:
            raise APIException("Unsupported file format", 400)
    except Exception as e:
        raise APIException(f"Error parsing file: {str(e)}", 400)
    
    # Validate required columns
    if 'date' not in df.columns or 'emission_value' not in df.columns:
        raise APIException("File must contain 'date' and 'emission_value' columns", 400)
    
    # Convert date column to datetime
    try:
        df['date'] = pd.to_datetime(df['date'])
    except Exception as e:
        raise APIException("Invalid date format in file", 400)
    
    # Convert emission_value to numeric
    try:
        df['emission_value'] = pd.to_numeric(df['emission_value'])
    except Exception as e:
        raise APIException("Invalid emission_value format in file", 400)
    
    # Return as list of dictionaries
    return df[['date', 'emission_value']].to_dict('records')