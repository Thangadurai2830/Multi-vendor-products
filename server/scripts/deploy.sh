#!/bin/bash

# Deployment script for backend
# Usage: ./scripts/deploy.sh [environment]

set -e

ENVIRONMENT=${1:-production}
echo "🚀 Deploying to $ENVIRONMENT environment..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm ci --production

# Run build script
echo "🔨 Running build script..."
node scripts/build.js

# Run database migrations
echo "🗄️  Running database migrations..."
node scripts/migrate.js

# Run tests (optional, can be skipped in production)
if [ "$ENVIRONMENT" != "production" ]; then
    echo "🧪 Running tests..."
    npm test || echo "⚠️  Tests failed, but continuing deployment..."
fi

echo "✅ Deployment preparation complete!"
