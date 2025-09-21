import os
import json
from flask import Blueprint, request, jsonify, session, redirect, url_for
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build

auth_bp = Blueprint('auth', __name__)

# OAuth 2.0 configuration
SCOPES = [
    'https://www.googleapis.com/auth/drive.readonly',
    'https://www.googleapis.com/auth/cloud-platform'
]

# This should be set from environment variables in production
CLIENT_CONFIG = {
    "web": {
        "client_id": os.getenv('GOOGLE_CLIENT_ID', ''),
        "client_secret": os.getenv('GOOGLE_CLIENT_SECRET', ''),
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token",
        "redirect_uris": [os.getenv('REDIRECT_URI', 'http://localhost:5000/api/auth/callback')]
    }
}

@auth_bp.route('/google', methods=['POST'])
def google_auth():
    """Initiate Google OAuth flow"""
    try:
        # Create flow instance
        flow = Flow.from_client_config(
            CLIENT_CONFIG,
            scopes=SCOPES
        )
        flow.redirect_uri = CLIENT_CONFIG['web']['redirect_uris'][0]
        
        # Generate authorization URL
        authorization_url, state = flow.authorization_url(
            access_type='offline',
            include_granted_scopes='true'
        )
        
        # Store state in session for security
        session['state'] = state
        
        return jsonify({
            'auth_url': authorization_url,
            'state': state
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/callback')
def auth_callback():
    """Handle OAuth callback"""
    try:
        # Verify state parameter
        if request.args.get('state') != session.get('state'):
            return jsonify({'error': 'Invalid state parameter'}), 400
        
        # Create flow instance
        flow = Flow.from_client_config(
            CLIENT_CONFIG,
            scopes=SCOPES,
            state=session['state']
        )
        flow.redirect_uri = CLIENT_CONFIG['web']['redirect_uris'][0]
        
        # Fetch token
        flow.fetch_token(authorization_response=request.url)
        
        # Store credentials in session
        credentials = flow.credentials
        session['credentials'] = {
            'token': credentials.token,
            'refresh_token': credentials.refresh_token,
            'token_uri': credentials.token_uri,
            'client_id': credentials.client_id,
            'client_secret': credentials.client_secret,
            'scopes': credentials.scopes
        }
        
        # Redirect back to frontend with success
        return redirect('/?auth=success')
        
    except Exception as e:
        return redirect(f'/?auth=error&message={str(e)}')

@auth_bp.route('/status')
def auth_status():
    """Check authentication status"""
    try:
        if 'credentials' not in session:
            return jsonify({'authenticated': False})
        
        # Try to refresh credentials if needed
        credentials = Credentials(**session['credentials'])
        
        if credentials.expired and credentials.refresh_token:
            credentials.refresh(Request())
            # Update session with new token
            session['credentials']['token'] = credentials.token
        
        return jsonify({'authenticated': True})
        
    except Exception as e:
        return jsonify({'authenticated': False, 'error': str(e)})

@auth_bp.route('/logout', methods=['POST'])
def logout():
    """Logout user"""
    session.pop('credentials', None)
    session.pop('state', None)
    return jsonify({'success': True})

def get_authenticated_service(service_name, version):
    """Get authenticated Google API service"""
    if 'credentials' not in session:
        raise Exception('User not authenticated')
    
    credentials = Credentials(**session['credentials'])
    
    if credentials.expired and credentials.refresh_token:
        credentials.refresh(Request())
        # Update session with new token
        session['credentials']['token'] = credentials.token
    
    return build(service_name, version, credentials=credentials)
