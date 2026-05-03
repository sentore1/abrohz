#!/bin/bash

# Polar.sh Setup Script
# This script helps you set up Polar.sh integration

echo "🚀 Polar.sh Setup for 4DNA"
echo "================================"
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local not found!"
    echo "Creating from .env.polar.example..."
    cp .env.polar.example .env.local
    echo "✅ Created .env.local"
    echo ""
fi

echo "📋 Setup Checklist:"
echo ""
echo "1. Create Polar.sh Account"
echo "   → Visit: https://polar.sh"
echo "   → Sign up and complete organization setup"
echo ""

echo "2. Create Products"
echo "   → Go to: https://polar.sh/dashboard/products"
echo "   → Create 4 products:"
echo "     • Basic Plan: \$40/month"
echo "     • Premium Plan: \$99/month"
echo "     • Family Plan: \$199/month"
echo "     • Enterprise Plan: \$6000/month"
echo "   → Copy each Product ID"
echo ""

echo "3. Generate Access Token"
echo "   → Go to: https://polar.sh/dashboard/settings/tokens"
echo "   → Create Organization Access Token (OAT)"
echo "   → Copy the token"
echo ""

echo "4. Set Up Webhook"
echo "   → Go to: https://polar.sh/dashboard/settings/webhooks"
echo "   → Add endpoint: https://yourdomain.com/api/polar-webhook"
echo "   → Select events: subscription.*, order.*, checkout.*"
echo "   → Copy Webhook Secret"
echo ""

echo "5. Update .env.local"
echo "   → Add your Polar credentials"
echo "   → Add product IDs"
echo "   → Set POLAR_SERVER=sandbox for testing"
echo ""

echo "6. Test Integration"
echo "   → Run: npm run dev"
echo "   → Visit: http://localhost:3000/pricing"
echo "   → Test checkout flow"
echo ""

echo "📖 For detailed instructions, see: POLAR_MIGRATION_GUIDE.md"
echo ""

# Check if required packages are installed
if ! grep -q "@polar-sh/sdk" package.json; then
    echo "⚠️  Warning: @polar-sh/sdk not found in package.json"
    echo "Installing..."
    npm install @polar-sh/sdk
else
    echo "✅ @polar-sh/sdk is installed"
fi

echo ""
echo "🎉 Setup script complete!"
echo ""
echo "Next steps:"
echo "1. Complete the checklist above"
echo "2. Update .env.local with your Polar credentials"
echo "3. Run: npm run dev"
echo "4. Test the checkout flow"
echo ""
