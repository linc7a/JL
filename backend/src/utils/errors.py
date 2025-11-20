from flask import jsonify
from werkzeug.exceptions import HTTPException

class APIException(Exception):
    status_code = 500

    def __init__(self, message, status_code=None, payload=None):
        Exception.__init__(self)
        self.message = message
        if status_code is not None:
            self.status_code = status_code
        self.payload = payload

    def to_dict(self):
        rv = dict(self.payload or ())
        rv['message'] = self.message
        return rv

def register_error_handlers(app):
    @app.errorhandler(APIException)
    def handle_api_exception(error):
        response = jsonify(error.to_dict())
        response.status_code = error.status_code
        return response

    @app.errorhandler(HTTPException)
    def handle_http_exception(error):
        return jsonify({
            'message': error.description
        }), error.code

    @app.errorhandler(Exception)
    def handle_exception(error):
        # For debugging, log the error
        app.logger.error(f"Unhandled exception: {str(error)}")
        
        # Return a generic error for production
        return jsonify({
            'message': 'An internal server error occurred'
        }), 500