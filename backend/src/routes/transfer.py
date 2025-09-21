import os
import io
import threading
from flask import Blueprint, request, jsonify, session
from google.cloud import storage
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload
from src.routes.auth import get_authenticated_service

transfer_bp = Blueprint('transfer', __name__)

# Global variable to track transfer progress
transfer_progress = {
    'status': 'idle',
    'progress': 0,
    'current_file': '',
    'total_files': 0,
    'completed_files': 0,
    'error': None,
    'completed': False
}

def reset_progress():
    """Reset transfer progress"""
    global transfer_progress
    transfer_progress = {
        'status': 'idle',
        'progress': 0,
        'current_file': '',
        'total_files': 0,
        'completed_files': 0,
        'error': None,
        'completed': False
    }

def update_progress(status, progress=None, current_file='', error=None, completed=False):
    """Update transfer progress"""
    global transfer_progress
    transfer_progress['status'] = status
    if progress is not None:
        transfer_progress['progress'] = progress
    transfer_progress['current_file'] = current_file
    if error:
        transfer_progress['error'] = error
    transfer_progress['completed'] = completed

def list_drive_files(service, folder_id, folder_path=''):
    """Recursively list all files in a Google Drive folder"""
    files_list = []
    
    try:
        # Query for files in the folder
        query = f"'{folder_id}' in parents and trashed=false"
        results = service.files().list(
            q=query,
            fields="nextPageToken, files(id, name, mimeType, size)"
        ).execute()
        
        items = results.get('files', [])
        
        for item in items:
            file_path = os.path.join(folder_path, item['name']) if folder_path else item['name']
            
            if item['mimeType'] == 'application/vnd.google-apps.folder':
                # Recursively process subfolders
                subfolder_files = list_drive_files(service, item['id'], file_path)
                files_list.extend(subfolder_files)
            else:
                # Skip Google Apps files (Docs, Sheets, etc.) that can't be directly downloaded
                if not item['mimeType'].startswith('application/vnd.google-apps.'):
                    files_list.append({
                        'id': item['id'],
                        'name': item['name'],
                        'path': file_path,
                        'mimeType': item['mimeType'],
                        'size': item.get('size', '0')
                    })
        
        return files_list
        
    except Exception as e:
        raise Exception(f"Error listing files: {str(e)}")

def download_and_upload_file(drive_service, gcs_client, bucket_name, file_info):
    """Download file from Drive and upload to GCS"""
    try:
        # Download file from Google Drive
        request = drive_service.files().get_media(fileId=file_info['id'])
        file_content = io.BytesIO()
        downloader = MediaIoBaseDownload(file_content, request)
        
        done = False
        while done is False:
            status, done = downloader.next_chunk()
        
        # Upload to Google Cloud Storage
        bucket = gcs_client.bucket(bucket_name)
        blob = bucket.blob(file_info['path'])
        
        file_content.seek(0)
        blob.upload_from_file(file_content, content_type=file_info['mimeType'])
        
        return True
        
    except Exception as e:
        raise Exception(f"Error transferring {file_info['name']}: {str(e)}")

def transfer_files_worker(drive_folder_id, bucket_name, project_id):
    """Worker function to handle file transfer in background"""
    try:
        reset_progress()
        update_progress('מתחיל העברה...', 0)
        
        # Get authenticated services
        drive_service = get_authenticated_service('drive', 'v3')
        
        # Initialize GCS client
        gcs_client = storage.Client(project=project_id)
        
        update_progress('סורק קבצים...', 5)
        
        # List all files in the Drive folder
        files_list = list_drive_files(drive_service, drive_folder_id)
        
        if not files_list:
            update_progress('לא נמצאו קבצים להעברה', 100, completed=True)
            return
        
        total_files = len(files_list)
        transfer_progress['total_files'] = total_files
        
        update_progress(f'נמצאו {total_files} קבצים. מתחיל העברה...', 10)
        
        # Transfer each file
        for i, file_info in enumerate(files_list):
            current_progress = 10 + (i * 80 // total_files)
            update_progress(
                f'מעביר: {file_info["name"]}',
                current_progress,
                file_info['name']
            )
            
            download_and_upload_file(drive_service, gcs_client, bucket_name, file_info)
            transfer_progress['completed_files'] = i + 1
        
        update_progress('ההעברה הושלמה בהצלחה!', 100, completed=True)
        
    except Exception as e:
        update_progress('שגיאה בהעברה', error=str(e))

@transfer_bp.route('/', methods=['POST'])
def start_transfer():
    """Start file transfer process"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        drive_id = data.get('driveId')
        bucket_name = data.get('bucketName')
        project_id = data.get('projectId')
        
        if not all([drive_id, bucket_name, project_id]):
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Check if user is authenticated
        if 'credentials' not in session:
            return jsonify({'error': 'User not authenticated'}), 401
        
        # Start transfer in background thread
        thread = threading.Thread(
            target=transfer_files_worker,
            args=(drive_id, bucket_name, project_id)
        )
        thread.daemon = True
        thread.start()
        
        return jsonify({'success': True, 'message': 'Transfer started'})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@transfer_bp.route('/status')
def get_transfer_status():
    """Get current transfer status"""
    return jsonify(transfer_progress)
