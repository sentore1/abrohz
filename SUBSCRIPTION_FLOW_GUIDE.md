# Subscription Flow Guide - Polar Integration

## Complete User Journey: Subscribe, Cancel, and Switch Plans

---

## 🎯 Overview

Your app uses **Polar.sh** for subscription management. Here's how everything works from the user's perspective and technically.

---

## 📋 Table of Contents

1. [New Subscription Flow](#new-subscription-flow)
2. [Cancellation Flow](#cancellation-flow)
3. [Plan Switching/Upgrade Flow](#plan-switchingupgrade-flow)
4. [Reactivation Flow](#reactivation-flow)
5. [Technical Implementation](#technical-implementation)
6. [Webhook Handling](#webhook-handling)

---

## 1. New Subscription Flow

### User Journey

```
User clicks "Get Started" → Checkout Dialog → Polar Checkout → Payment → Webhook → Access Granted
```

### Step-by-Step

#### Step 1: User Clicks "Get Started" or "Select Plan"
**Location:** Pricing page or Billing Dialog

```typescript
// User sees pricing cards with plans:
- Basic: $40/month
- Premium: $99/month  
- Enterprise: $6,000/month
```

#### Step 2: Checkout Dialog Opens
**Component:** `src/components/checkout-dialog.tsx`

User enters:
- Full Name
- Email (auto-filled if logged in)
- Billing Cycle (Monthly or Yearly)

**Pricing Display:**
- Monthly: Shows `$99/month`
- Yearly: Shows `$990/year` ($82.50/month - Save 17%)

#### Step 3: User Clicks "Continue to Checkout"

**API Call:** `POST /api/polar-checkout`

```typescript
{
  email: "user@example.com",
  customerName: "John Doe",
  planName: "Premium",
  productId: "prod_xxxxx", // Polar product ID
  billingCycle: "month" // or "year"
}
```

#### Step 4: Redirect to Polar Checkout

**What happens:**
1. Backend creates Polar checkout session
2. User redirected to Polar's secure payment page
3. User enters payment details (Polar handles this)
4. Payment processed by Polar

#### Step 5: Webhook Receives Event

**Webhook:** `POST /api/polar-webhook`

Polar sends event:
```json
{
  "type": "subscription.created",
  "data": {
    "id": "sub_xxxxx",
    "customer_id": "cus_xxxxx",
    "status": "active",
    "product_id": "prod_xxxxx",
    "current_period_start": 1234567890,
    "current_period_end": 1237159890,
    "metadata": {
      "userId": "uuid",
      "planName": "Premium"
    }
  }
}
```

#### Step 6: Database Updated

**Table:** `subscriptions`

```sql
INSERT INTO subscriptions (
  user_id,
  stripe_id,
  plan_name,
  status,
  current_period_start,
  current_period_end,
  billing_cycle,
  amount
) VALUES (
  'user-uuid',
  'sub_xxxxx',
  'Premium',
  'active',
  1234567890,
  1237159890,
  'monthly',
  9900
);
```

**Table:** `subscription_changes` (audit log)

```sql
INSERT INTO subscription_changes (
  user_id,
  subscription_id,
  change_type,
  new_plan,
  new_status
) VALUES (
  'user-uuid',
  'sub_xxxxx',
  'created',
  'Premium',
  'active'
);
```

#### Step 7: User Redirected Back

**Success URL:** `/dashboard?subscription=success`

User sees:
- ✅ Subscription activated
- Premium features unlocked
- No more lock icons on Analytics, Playground

---

## 2. Cancellation Flow

### User Journey

```
User clicks "Billing" → "Cancel Subscription" → Confirm → Canceled at Period End
```

### Step-by-Step

#### Step 1: User Opens Billing Dialog
**Component:** `src/components/billing-dialog.tsx`

Shows current subscription:
```
Active Plan: Premium
Billing: monthly
Expires: May 31, 2026
```

#### Step 2: User Clicks "Cancel Subscription"

**API Call:** `POST /api/subscription/cancel`

```typescript
// Backend calls:
await SubscriptionService.cancelSubscription(userId);
```

#### Step 3: Polar API Called

**Service:** `src/lib/polar.ts`

```typescript
await polarService.cancelSubscription(subscriptionId);
```

**What Polar does:**
- Sets `cancel_at_period_end = true`
- Subscription remains active until end date
- No refund (user keeps access until period ends)

#### Step 4: Database Updated

```sql
UPDATE subscriptions 
SET 
  cancel_at_period_end = true,
  updated_at = NOW()
WHERE stripe_id = 'sub_xxxxx';
```

**Audit log:**
```sql
INSERT INTO subscription_changes (
  user_id,
  subscription_id,
  change_type,
  old_status,
  new_status
) VALUES (
  'user-uuid',
  'sub_xxxxx',
  'canceled',
  'active',
  'active' -- Still active until period end
);
```

#### Step 5: User Sees Confirmation

```
✅ Subscription will be cancelled on May 31, 2026
You'll keep access until then
```

#### Step 6: Period Ends - Webhook Fires

**Event:** `subscription.canceled`

```json
{
  "type": "subscription.canceled",
  "data": {
    "id": "sub_xxxxx",
    "status": "canceled",
    "canceled_at": 1234567890
  }
}
```

#### Step 7: Access Revoked

```sql
UPDATE subscriptions 
SET 
  status = 'canceled',
  canceled_at = 1234567890
WHERE stripe_id = 'sub_xxxxx';
```

**User experience:**
- Premium features now show lock icons 🔒
- Clicking locked features redirects to `/pricing`
- User can resubscribe anytime

---

## 3. Plan Switching/Upgrade Flow

### User Journey

```
User clicks "Upgrade Plan" → Select New Plan → Checkout → Immediate Switch
```

### Step-by-Step

#### Step 1: User Opens Billing Dialog

Shows current plan with "Upgrade Plan" button

#### Step 2: User Clicks "Upgrade Plan"

**Shows upgrade options:**

If user has **Basic**:
- ✅ Upgrade to Premium ($99/month)
- ✅ Upgrade to Enterprise ($6,000/month)

If user has **Premium**:
- ✅ Upgrade to Enterprise ($6,000/month)

#### Step 3: User Selects New Plan

**Opens Checkout Dialog** with new plan details

#### Step 4: User Completes Checkout

**Same flow as new subscription**, but with metadata:

```json
{
  "metadata": {
    "userId": "uuid",
    "planName": "Enterprise",
    "isUpgrade": "true",
    "previousPlan": "Premium"
  }
}
```

#### Step 5: Webhook Handles Upgrade

**Event:** `subscription.updated`

```json
{
  "type": "subscription.updated",
  "data": {
    "id": "sub_xxxxx",
    "product_id": "prod_enterprise",
    "status": "active"
  }
}
```

#### Step 6: Database Updated

**Option A: Update existing subscription**
```sql
UPDATE subscriptions 
SET 
  plan_name = 'Enterprise',
  price_id = 'prod_enterprise',
  amount = 600000,
  updated_at = NOW()
WHERE stripe_id = 'sub_xxxxx';
```

**Option B: Create new subscription, cancel old**
```sql
-- Cancel old
UPDATE subscriptions SET status = 'canceled' WHERE stripe_id = 'sub_old';

-- Create new
INSERT INTO subscriptions (...) VALUES (...);
```

**Audit log:**
```sql
INSERT INTO subscription_changes (
  user_id,
  subscription_id,
  change_type,
  old_plan,
  new_plan,
  old_status,
  new_status
) VALUES (
  'user-uuid',
  'sub_xxxxx',
  'upgraded',
  'Premium',
  'Enterprise',
  'active',
  'active'
);
```

#### Step 7: Features Unlocked Immediately

User now has access to:
- ✅ All Premium features
- ✅ Experiments
- ✅ Comparison tools
- ✅ Templates
- ✅ Community access

---

## 4. Reactivation Flow

### User Journey

```
Canceled subscription → User clicks "Reactivate" → Subscription continues
```

### Step-by-Step

#### Step 1: User Has Canceled Subscription

Status shows:
```
⚠️ Subscription will end on May 31, 2026
[Reactivate Subscription]
```

#### Step 2: User Clicks "Reactivate"

**API Call:** `POST /api/subscription/reactivate`

```typescript
await SubscriptionService.reactivateSubscription(userId);
```

#### Step 3: Database Updated

```sql
UPDATE subscriptions 
SET 
  cancel_at_period_end = false,
  updated_at = NOW()
WHERE stripe_id = 'sub_xxxxx';
```

#### Step 4: User Sees Confirmation

```
✅ Subscription reactivated!
Your Premium access will continue beyond May 31, 2026
```

**Note:** This only works if subscription hasn't ended yet. If already canceled, user must create new subscription.

---

## 5. Technical Implementation

### Key Files

#### Subscription Service
**File:** `src/lib/subscription.ts`

**Methods:**
- `getUserSubscription(userId)` - Get active subscription
- `cancelSubscription(userId)` - Cancel at period end
- `reactivateSubscription(userId)` - Undo cancellation
- `createCheckoutSession(params)` - Start new subscription
- `handleSubscriptionChange(data)` - Process webhook events

#### Polar Service
**File:** `src/lib/polar.ts`

**Methods:**
- `createCheckoutSession(params)` - Create Polar checkout
- `cancelSubscription(subscriptionId)` - Cancel via Polar API
- `getSubscription(subscriptionId)` - Fetch subscription details
- `getProduct(productId)` - Get product/plan info

#### API Routes

1. **`/api/polar-checkout`** - Create checkout session
2. **`/api/polar-webhook`** - Receive Polar events
3. **`/api/subscription/cancel`** - Cancel subscription
4. **`/api/subscription/reactivate`** - Reactivate subscription
5. **`/api/subscription/status`** - Get subscription status

#### UI Components

1. **`checkout-dialog.tsx`** - Checkout form
2. **`billing-dialog.tsx`** - Manage subscription
3. **`subscription-status.tsx`** - Display status
4. **`pricing-card.tsx`** - Pricing display

---

## 6. Webhook Handling

### Webhook Events

**Endpoint:** `POST /api/polar-webhook`

**Events handled:**

#### 1. `subscription.created`
- New subscription started
- Create record in database
- Grant feature access

#### 2. `subscription.updated`
- Plan changed
- Billing cycle changed
- Update database

#### 3. `subscription.canceled`
- Subscription ended
- Revoke feature access
- Update status to 'canceled'

#### 4. `subscription.past_due`
- Payment failed
- Send notification
- Grace period before cancellation

#### 5. `checkout.completed`
- Payment successful
- Activate subscription

### Webhook Security

**Verification:**
```typescript
const signature = request.headers.get('polar-signature');
const isValid = polarService.verifyWebhookSignature(payload, signature);

if (!isValid) {
  return new Response('Invalid signature', { status: 401 });
}
```

**Environment Variable:**
```
POLAR_WEBHOOK_SECRET=polar_whs_xxxxx
```

---

## 7. Database Schema

### `subscriptions` Table

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  stripe_id TEXT UNIQUE,           -- Polar subscription ID
  customer_id TEXT,                -- Polar customer ID
  price_id TEXT,                   -- Polar price ID
  plan_name TEXT,                  -- Basic, Premium, Enterprise
  status TEXT,                     -- active, canceled, past_due
  current_period_start BIGINT,     -- Unix timestamp
  current_period_end BIGINT,       -- Unix timestamp
  cancel_at_period_end BOOLEAN,    -- Will cancel?
  canceled_at BIGINT,              -- When canceled
  interval TEXT,                   -- month, year
  amount BIGINT,                   -- Price in cents
  currency TEXT,                   -- usd
  billing_cycle TEXT,              -- monthly, yearly
  metadata JSONB,                  -- Extra data
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

### `subscription_changes` Table (Audit Log)

```sql
CREATE TABLE subscription_changes (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  subscription_id TEXT,
  change_type TEXT,                -- created, updated, canceled, upgraded
  old_plan TEXT,
  new_plan TEXT,
  old_status TEXT,
  new_status TEXT,
  changed_at TIMESTAMPTZ
);
```

---

## 8. Testing the Flow

### Test Cancellation

```powershell
# Create test script
$userId = "your-user-id"
$token = "your-auth-token"

Invoke-RestMethod -Uri "http://localhost:3000/api/subscription/cancel" `
  -Method POST `
  -Headers @{ "Authorization" = "Bearer $token" }
```

### Test Webhook Locally

```bash
# Use ngrok to expose local server
ngrok http 3000

# Update Polar webhook URL to:
https://your-ngrok-url.ngrok.io/api/polar-webhook
```

### Simulate Subscription Events

```sql
-- Manually create subscription
INSERT INTO subscriptions (user_id, plan_name, status) 
VALUES ('user-uuid', 'Premium', 'active');

-- Manually cancel
UPDATE subscriptions 
SET cancel_at_period_end = true 
WHERE user_id = 'user-uuid';

-- Check feature access
SELECT * FROM subscriptions WHERE user_id = 'user-uuid';
```

---

## 9. Common Issues & Solutions

### Issue 1: Subscription not showing after payment

**Cause:** Webhook not received or failed

**Solution:**
1. Check Polar webhook logs
2. Verify webhook URL is correct
3. Check webhook secret matches
4. Look for errors in `/api/polar-webhook` logs

### Issue 2: Features still locked after subscribing

**Cause:** `plan_name` not set correctly

**Solution:**
```sql
-- Check subscription
SELECT user_id, plan_name, status FROM subscriptions WHERE user_id = 'uuid';

-- Fix if NULL
UPDATE subscriptions SET plan_name = 'Premium' WHERE user_id = 'uuid';
```

### Issue 3: Can't cancel subscription

**Cause:** Polar API error or subscription not found

**Solution:**
1. Check subscription exists in database
2. Verify `stripe_id` matches Polar subscription ID
3. Check Polar API credentials
4. Look at error logs

### Issue 4: Upgrade creates duplicate subscription

**Cause:** Webhook creates new instead of updating

**Solution:**
Update webhook handler to check for existing subscription:
```typescript
const existing = await supabase
  .from('subscriptions')
  .select('*')
  .eq('user_id', userId)
  .eq('status', 'active')
  .single();

if (existing) {
  // Update existing
} else {
  // Create new
}
```

---

## 10. Summary

### What Works

✅ New subscriptions via Polar checkout
✅ Cancellation at period end
✅ Plan upgrades/downgrades
✅ Reactivation before period ends
✅ Feature access based on plan
✅ Webhook event handling
✅ Audit logging

### User Experience

- **Subscribe:** Click → Checkout → Pay → Instant access
- **Cancel:** Click → Confirm → Access until period end
- **Upgrade:** Click → Pay difference → Instant access to new features
- **Reactivate:** Click → Subscription continues

### Next Steps

1. ✅ Test full flow in sandbox mode
2. ✅ Verify webhooks are working
3. ✅ Test all plan combinations
4. ✅ Switch to production mode
5. ✅ Monitor subscription changes table
