#!/bin/bash

# Admin Features Setup Script
# This script helps set up the admin dashboard and dynamic pricing features

echo "========================================="
echo "Admin Features Setup"
echo "========================================="
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ Error: .env.local file not found"
    echo "Please create .env.local with your configuration"
    exit 1
fi

echo "✅ Found .env.local"
echo ""

# Check for Polar configuration
echo "Checking Polar configuration..."
if grep -q "POLAR_ACCESS_TOKEN=polar_oat_" .env.local; then
    echo "⚠️  Warning: Polar access token not configured"
    echo "   Please update POLAR_ACCESS_TOKEN in .env.local"
else
    echo "✅ Polar access token found"
fi

if grep -q "POLAR_ORGANIZATION_ID=org_" .env.local; then
    echo "⚠️  Warning: Polar organization ID not configured"
    echo "   Please update POLAR_ORGANIZATION_ID in .env.local"
else
    echo "✅ Polar organization ID found"
fi

echo ""
echo "========================================="
echo "Database Migration"
echo "========================================="
echo ""
echo "You need to run the database migration to add admin features."
echo ""
echo "Option 1: Using Supabase CLI"
echo "  supabase db push"
echo ""
echo "Option 2: Manual SQL execution"
echo "  1. Go to your Supabase Dashboard"
echo "  2. Navigate to SQL Editor"
echo "  3. Copy and paste the contents of:"
echo "     supabase/migrations/20260503_admin_features.sql"
echo "  4. Click 'Run'"
echo ""

read -p "Have you run the database migration? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Please run the database migration first."
    exit 1
fi

echo "✅ Database migration confirmed"
echo ""

echo "========================================="
echo "Superadmin Setup"
echo "========================================="
echo ""
echo "The superadmin email is: abdousentore@gmail.com"
echo ""
echo "If this user already exists in your database, they will"
echo "automatically be set as superadmin by the migration."
echo ""
echo "If the user doesn't exist yet, they will be set as"
echo "superadmin when they first sign up."
echo ""

echo "========================================="
echo "Testing the Setup"
echo "========================================="
echo ""
echo "1. Start your development server:"
echo "   npm run dev"
echo ""
echo "2. Visit the pricing page:"
echo "   http://localhost:3000/pricing"
echo "   (Should show Polar pricing or fallback)"
echo ""
echo "3. Sign in as superadmin:"
echo "   Email: abdousentore@gmail.com"
echo ""
echo "4. Access admin dashboard:"
echo "   http://localhost:3000/admin"
echo ""

echo "========================================="
echo "Next Steps"
echo "========================================="
echo ""
echo "1. Configure Polar products:"
echo "   - Log in to https://polar.sh"
echo "   - Create products with pricing"
echo "   - Add benefits (these become features)"
echo ""
echo "2. Test admin features:"
echo "   - User management"
echo "   - Analytics tracking"
echo "   - Pricing refresh"
echo ""
echo "3. Review the guide:"
echo "   - Read ADMIN_FEATURES_GUIDE.md"
echo "   - Understand security features"
echo "   - Plan for production deployment"
echo ""

echo "✅ Setup complete!"
echo ""
