#!/bin/bash

# Frontend build script
# Usage: ./scripts/build.sh

set -e

echo "🚀 Building frontend application..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm ci

# Run tests
echo "🧪 Running tests..."
npm test -- --coverage --watchAll=false || echo "⚠️  Tests failed, but continuing build..."

# Build for production
echo "🔨 Building for production..."
npm run build

echo "✅ Build completed successfully!"
echo "📦 Output: dist/"
