#!/bin/bash

# Deploy script for Google Cloud Run
# Usage: ./deploy.sh PROJECT_ID REGION

set -e

# Check if required arguments are provided
if [ $# -ne 2 ]; then
    echo "Usage: $0 PROJECT_ID REGION"
    echo "Example: $0 my-project-id us-central1"
    exit 1
fi

PROJECT_ID=$1
REGION=$2
SERVICE_NAME="drive-to-gcs-app"
IMAGE_NAME="gcr.io/$PROJECT_ID/$SERVICE_NAME"

echo "🚀 Starting deployment to Google Cloud Run..."
echo "Project ID: $PROJECT_ID"
echo "Region: $REGION"
echo "Service Name: $SERVICE_NAME"

# Set the project
echo "📋 Setting Google Cloud project..."
gcloud config set project $PROJECT_ID

# Enable required APIs
echo "🔧 Enabling required APIs..."
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable containerregistry.googleapis.com

# Build the React app
echo "🏗️  Building React frontend..."
cd frontend
npm run build
cd ..

# Copy built files to Flask static directory
echo "📁 Copying built files to Flask static directory..."
cp -r frontend/dist/* backend/src/static/

# Build and push Docker image
echo "🐳 Building Docker image..."
docker build -t $SERVICE_NAME .
docker tag $SERVICE_NAME $IMAGE_NAME

echo "📤 Pushing image to Container Registry..."
docker push $IMAGE_NAME

# Deploy to Cloud Run
echo "🚀 Deploying to Cloud Run..."
gcloud run deploy $SERVICE_NAME \
    --image $IMAGE_NAME \
    --platform managed \
    --region $REGION \
    --allow-unauthenticated \
    --memory 2Gi \
    --cpu 1 \
    --max-instances 10 \
    --min-instances 0 \
    --port 8080 \
    --timeout 300 \
    --concurrency 80

# Get the service URL
SERVICE_URL=$(gcloud run services describe $SERVICE_NAME --platform managed --region $REGION --format 'value(status.url)')

echo "✅ Deployment completed successfully!"
echo "🌐 Service URL: $SERVICE_URL"
echo ""
echo "📝 Next steps:"
echo "1. Update your Google OAuth credentials with the redirect URI:"
echo "   $SERVICE_URL/api/auth/callback"
echo ""
echo "2. Set environment variables (if not using secrets):"
echo "   gcloud run services update $SERVICE_NAME \\"
echo "     --region $REGION \\"
echo "     --set-env-vars GOOGLE_CLIENT_ID=your_client_id,GOOGLE_CLIENT_SECRET=your_client_secret,SECRET_KEY=your_secret_key"
echo ""
echo "3. Test your application at: $SERVICE_URL"
