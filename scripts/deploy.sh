#!/bin/bash

# Manual deployment script for Contabo server
# Run this script on your Contabo server to manually deploy

set -e  # Exit on error

echo "🚀 Starting deployment..."

# Configuration
PROJECT_DIR="/var/www/4dna"
BRANCH="main"
PM2_APP_NAME="4dna"

# Navigate to project directory
cd $PROJECT_DIR

echo "📥 Pulling latest changes from Git..."
git fetch origin
git reset --hard origin/$BRANCH

echo "📦 Installing dependencies..."
npm ci --production

echo "🔨 Building application..."
npm run build

echo "♻️  Restarting application with PM2..."
if pm2 describe $PM2_APP_NAME > /dev/null 2>&1; then
  pm2 restart $PM2_APP_NAME
else
  pm2 start ecosystem.config.js
fi

pm2 save

echo "✅ Deployment completed successfully!"
echo "📊 Application status:"
pm2 status $PM2_APP_NAME
