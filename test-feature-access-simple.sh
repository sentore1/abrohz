#!/bin/bash

# Simple Feature Access Test
# Tests if plan_name column exists in subscriptions table

SUPABASE_URL="https://hxasxwcbatbhjzqhauxl.supabase.co"
SUPABASE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzODg5MywiZXhwIjoyMDU4NTE0ODkzfQ.Ucs0ZZkl289riUXcYpR4NnhdsHwLT6s4YZkkg5RrR8o"

echo "Testing Feature Access System..."
echo ""

# Test: Try to select plan_name from subscriptions
echo "Checking if plan_name column exists..."
RESPONSE=$(curl -s -X GET "${SUPABASE_URL}/rest/v1/subscriptions?select=user_id,plan_name,status&limit=5" \
  -H "apikey: ${SUPABASE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_KEY}")

echo "Response:"
echo "$RESPONSE" | jq '.'
echo ""

# Check for error
if echo "$RESPONSE" | grep -q "does not exist"; then
  echo "❌ RESULT: plan_name column DOES NOT EXIST"
  echo ""
  echo "ACTION REQUIRED:"
  echo "1. Go to Supabase Dashboard → SQL Editor"
  echo "2. Run this SQL:"
  echo ""
  echo "   ALTER TABLE subscriptions ADD COLUMN plan_name TEXT;"
  echo "   CREATE INDEX idx_subscriptions_plan_name ON subscriptions(plan_name);"
  echo "   UPDATE subscriptions SET plan_name = 'Basic' WHERE status = 'active';"
  echo ""
elif echo "$RESPONSE" | grep -q "user_id"; then
  echo "✅ RESULT: plan_name column EXISTS!"
  echo ""
  echo "Subscription data found:"
  echo "$RESPONSE" | jq -r '.[] | "User: \(.user_id) | Plan: \(.plan_name // "NULL") | Status: \(.status)"'
else
  echo "⚠️  RESULT: Unexpected response"
  echo "Check if subscriptions table exists"
fi
