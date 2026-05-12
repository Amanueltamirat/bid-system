#!/bin/bash

# Hospital Bid System Deployment Script
# HIPAA Compliant Configuration

set -e

echo "🏥 Hospital Bid System Deployment"
echo "=================================="

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "Docker is required but not installed. Aborting." >&2; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "Docker Compose is required but not installed. Aborting." >&2; exit 1; }

# Load environment variables
if [ -f .env.production ]; then
    export $(cat .env.production | grep -v '^#' | xargs)
else
    echo "⚠️  .env.production file not found. Creating from template..."
    cp .env.example .env.production
    echo "Please edit .env.production with your production values and run again."
    exit 1
fi

# Create required directories
mkdir -p server/logs
mkdir -p server/uploads
mkdir -p ssl

# Generate SSL certificates if not exists
if [ ! -f ssl/cert.pem ]; then
    echo "🔒 Generating self-signed SSL certificates..."
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout ssl/key.pem \
        -out ssl/cert.pem \
        -subj "/C=US/ST=State/L=City/O=Hospital/CN=localhost"
fi

# Build and deploy
echo "📦 Building Docker images..."
docker-compose build

echo "🚀 Starting services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Run database migrations
echo "🗄️ Running database migrations..."
docker-compose exec backend npm run migrate

# Seed initial data
echo "🌱 Seeding initial data..."
docker-compose exec backend npm run seed

# Check service health
echo "🏥 Checking service health..."
curl -f http://localhost:5000/health || { echo "❌ Backend health check failed"; exit 1; }
curl -f http://localhost:3000 || { echo "❌ Frontend health check failed"; exit 1; }

echo "✅ Deployment complete!"
echo ""
echo "📋 Access Information:"
echo "   Frontend: https://localhost"
echo "   Backend API: https://localhost/api"
echo "   API Documentation: https://localhost/api/docs"
echo ""
echo "🔐 Default Admin Credentials:"
echo "   Email: admin@hospital.com"
echo "   Password: ChangeMe123!"
echo ""
echo "⚠️  IMPORTANT: Change the default admin password immediately!"
echo ""
echo "📊 Monitoring:"
echo "   Logs: docker-compose logs -f [service_name]"
echo "   Status: docker-compose ps"