#!/bin/bash

# Feature Access Testing Script
# This script tests the subscription feature access system

SUPABASE_URL="https://hxasxwcbatbhjzqhauxl.supabase.co"
SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI5Mzg4OTMsImV4cCI6MjA1ODUxNDg5M30.ibRLha4AxqfkgoWTOo0aSpMsYAVX_weT9r_O-mBLjjE"
SUPABASE_SERVICE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzODg5MywiZXhwIjoyMDU4NTE0ODkzfQ.Ucs0ZZkl289riUXcYpR4NnhdsHwLT6s4YZkkg5RrR8o"

echo "=========================================="
echo "Feature Access System Test"
echo "=========================================="
echo ""

# Test 1: Check if subscriptions table exists
echo "Test 1: Checking subscriptions table structure..."
curl -s -X POST "${SUPABASE_URL}/rest/v1/rpc/check_table_columns" \
  -H "apikey: ${SUPABASE_SERVICE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"table_name": "subscriptions"}' | jq '.'

echo ""
echo "=========================================="
echo ""

# Test 2: Query subscriptions table schema
echo "Test 2: Querying subscriptions table columns..."
curl -s -X GET "${SUPABASE_URL}/rest/v1/subscriptions?select=*&limit=0" \
  -H "apikey: ${SUPABASE_SERVICE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_KEY}" \
  -H "Prefer: return=representation" | jq '.'

echo ""
echo "=========================================="
echo ""

# Test 3: Check if plan_name column exists by trying to select it
echo "Test 3: Checking if plan_name column exists..."
RESPONSE=$(curl -s -X GET "${SUPABASE_URL}/rest/v1/subscriptions?select=plan_name&limit=1" \
  -H "apikey: ${SUPABASE_SERVICE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_KEY}")

if echo "$RESPONSE" | grep -q "column"; then
  echo "❌ FAILED: plan_name column does NOT exist"
  echo "Response: $RESPONSE"
else
  echo "✅ PASSED: plan_name column exists"
  echo "Response: $RESPONSE"
fi

echo ""
echo "=========================================="
echo ""

# Test 4: List all subscriptions with their plan names
echo "Test 4: Listing all subscriptions..."
curl -s -X GET "${SUPABASE_URL}/rest/v1/subscriptions?select=user_id,status,plan_name,billing_cycle" \
  -H "apikey: ${SUPABASE_SERVICE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_KEY}" | jq '.'

echo ""
echo "=========================================="
echo ""

# Test 5: Count subscriptions by plan
echo "Test 5: Counting subscriptions by plan..."
curl -s -X GET "${SUPABASE_URL}/rest/v1/subscriptions?select=plan_name&status=eq.active" \
  -H "apikey: ${SUPABASE_SERVICE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_KEY}" | jq 'group_by(.plan_name) | map({plan: .[0].plan_name, count: length})'

echo ""
echo "=========================================="
echo ""

echo "Test Summary:"
echo "-------------"
echo "1. If you see 'column \"plan_name\" does not exist' - Run the migration!"
echo "2. If you see empty arrays [] - The column exists but no data"
echo "3. If you see data with plan_name - System is working!"
echo ""
echo "To fix: Run the SQL migration in Supabase Dashboard"
echo "File: supabase/migrations/20260504_add_plan_name_to_subscriptions.sql"
