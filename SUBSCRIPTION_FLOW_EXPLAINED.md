# 🔄 Subscription Flow - Complete Explanation

## How Everything Works Together

### 📊 Overview Diagram

```
User Action → Polar.sh → Webhook → Your System → Database
     ↓                                    ↓
  Checkout                           Update Status
     ↓                                    ↓
  Payment                            User Sees Change
```

---

## 1. 💰 Pricing Display (Automatic)

### How It Works:

```
User visits /pricing page
        ↓
Server calls polarPricingService.getPricingPlans()
        ↓
Check cache (5 minutes)
        ↓
If cached → Return cached pricing
If not cached → Fetch from Polar API
        ↓
If Polar fails → Use fallback pricing
        ↓
Display 3 pricing cards with features
```

### What Happens:
- ✅ Pricing fetches automatically from Polar
- ✅ Updates every 5 minutes
- ✅ Falls back to hardcoded prices if Polar is down
- ✅ Features come from Polar product benefits
- ✅ No manual updates needed!

### Code Location:
- Service: `src/lib/polar-pricing.ts`
- Page: `src/app/pricing/page.tsx`
- Component: `src/components/pricing-card.tsx`

---

## 2. 🛒 User Subscribes (New Subscription)

### Step-by-Step Flow:

```
1. User clicks "Get Started" on pricing card
        ↓
2. CheckoutDialog opens
        ↓
3. User selects monthly/yearly
        ↓
4. System creates Polar checkout session
        ↓
5. User redirected to Polar checkout page
        ↓
6. User enters payment details
        ↓
7. Payment processed by Polar
        ↓
8. Polar sends webhook to your system
        ↓
9. Webhook handler updates database
        ↓
10. User redirected back to success page
        ↓
11. User now has active subscription!
```

### What Gets Stored:

```sql
subscriptions table:
- user_id: User's ID
- stripe_id: Polar subscription ID
- plan_name: "Basic", "Premium", or "Enterprise"
- status: "active"
- current_period_end: When subscription renews
- amount: Price paid
- interval: "month" or "year"

subscription_changes table:
- change_type: "created"
- old_plan: null
- new_plan: "Premium"
- old_status: null
- new_status: "active"
```

### Code Location:
- Checkout: `src/components/checkout-dialog.tsx`
- Service: `src/lib/subscription.ts`
- Webhook: `src/app/api/polar-webhook/route.ts`

---

## 3. 🔄 User Upgrades/Downgrades Plan

### How It Works:

```
User wants to upgrade from Basic to Premium
        ↓
1. User clicks "Get Started" on Premium card
        ↓
2. System detects existing subscription
        ↓
3. Creates checkout with metadata:
   - isUpgrade: "true"
   - previousPlan: "Basic"
        ↓
4. User completes payment
        ↓
5. Polar sends "subscription.updated" webhook
        ↓
6. System updates database:
   - Changes plan_name to "Premium"
   - Updates amount
   - Logs change in subscription_changes
        ↓
7. User immediately sees new plan features
```

### What Happens in Database:

```sql
-- subscriptions table updated:
UPDATE subscriptions SET
  plan_name = 'Premium',
  amount = 9900,  -- $99
  updated_at = NOW()
WHERE user_id = 'user-id';

-- subscription_changes table logs:
INSERT INTO subscription_changes (
  change_type = 'updated',
  old_plan = 'Basic',
  new_plan = 'Premium',
  old_status = 'active',
  new_status = 'active'
);
```

### Code Location:
- Service: `src/lib/subscription.ts` → `handleSubscriptionChange()`
- Webhook: `src/app/api/polar-webhook/route.ts`

---

## 4. ❌ User Cancels Subscription

### Two Ways to Cancel:

#### Option A: Cancel at Period End (Recommended)

```
User clicks "Cancel Subscription"
        ↓
1. API call to /api/subscription/cancel
        ↓
2. System calls Polar API to cancel
        ↓
3. Polar marks subscription as "cancel_at_period_end"
        ↓
4. Database updated:
   - cancel_at_period_end = true
   - status stays "active"
        ↓
5. User can still use service until period ends
        ↓
6. At period end, Polar sends "subscription.canceled" webhook
        ↓
7. System updates status to "canceled"
        ↓
8. User loses access
```

#### Option B: Immediate Cancellation

```
Admin cancels from Polar dashboard
        ↓
Polar sends "subscription.canceled" webhook immediately
        ↓
System updates database:
  - status = "canceled"
  - canceled_at = NOW()
        ↓
User loses access immediately
```

### What Happens in Database:

```sql
-- When user cancels (at period end):
UPDATE subscriptions SET
  cancel_at_period_end = true,
  updated_at = NOW()
WHERE user_id = 'user-id';

-- When period ends:
UPDATE subscriptions SET
  status = 'canceled',
  canceled_at = UNIX_TIMESTAMP(NOW()),
  updated_at = NOW()
WHERE user_id = 'user-id';

-- Log the change:
INSERT INTO subscription_changes (
  change_type = 'canceled',
  old_plan = 'Premium',
  new_plan = null,
  old_status = 'active',
  new_status = 'canceled'
);
```

### Code Location:
- API: `src/app/api/subscription/cancel/route.ts`
- Service: `src/lib/subscription.ts` → `cancelSubscription()`
- Webhook: `src/app/api/polar-webhook/route.ts`

---

## 5. 🔄 User Reactivates Cancelled Subscription

### How It Works:

```
User cancelled but period hasn't ended yet
        ↓
User clicks "Reactivate Subscription"
        ↓
1. API call to /api/subscription/reactivate
        ↓
2. System updates database:
   - cancel_at_period_end = false
        ↓
3. Subscription continues normally
        ↓
4. User keeps access after period end
```

### What Happens in Database:

```sql
UPDATE subscriptions SET
  cancel_at_period_end = false,
  updated_at = NOW()
WHERE user_id = 'user-id';
```

### Code Location:
- API: `src/app/api/subscription/reactivate/route.ts`
- Service: `src/lib/subscription.ts` → `reactivateSubscription()`

---

## 6. 🔔 How System Knows About Changes (Webhooks)

### Webhook Flow:

```
Something happens in Polar (payment, cancellation, etc.)
        ↓
Polar sends HTTP POST to your webhook URL:
  https://yourdomain.com/api/polar-webhook
        ↓
Your system receives the webhook
        ↓
1. Verify signature (security)
        ↓
2. Parse event type
        ↓
3. Handle event:
   - subscription.created → Create subscription
   - subscription.updated → Update subscription
   - subscription.canceled → Cancel subscription
        ↓
4. Update database
        ↓
5. Log change in subscription_changes table
        ↓
6. Return 200 OK to Polar
```

### Webhook Events Handled:

| Event | What It Means | What System Does |
|-------|---------------|------------------|
| `subscription.created` | New subscription | Create subscription record |
| `subscription.active` | Subscription activated | Update status to active |
| `subscription.updated` | Plan changed | Update plan details |
| `subscription.canceled` | Subscription ended | Update status to canceled |
| `subscription.revoked` | Subscription revoked | Update status to canceled |
| `order.created` | Payment received | Log order (optional) |

### Code Location:
- Webhook Handler: `src/app/api/polar-webhook/route.ts`
- Service: `src/lib/subscription.ts`

---

## 7. 📊 Checking Subscription Status

### How User Sees Their Status:

```
User visits dashboard
        ↓
System calls SubscriptionService.getSubscriptionStatus(userId)
        ↓
Query database for active subscription
        ↓
Return status:
  - hasSubscription: true/false
  - status: "active", "canceled", "none"
  - planName: "Premium"
  - expiresAt: Date
  - willCancel: true/false (if cancel_at_period_end)
        ↓
Display in UI
```

### API Endpoint:

```typescript
GET /api/subscription/status

Response:
{
  "status": {
    "hasSubscription": true,
    "status": "active",
    "planName": "Premium",
    "expiresAt": "2026-06-03T00:00:00Z",
    "willCancel": false
  }
}
```

### Code Location:
- API: `src/app/api/subscription/status/route.ts`
- Service: `src/lib/subscription.ts` → `getSubscriptionStatus()`

---

## 8. 📜 Subscription History

### How It Works:

```
User wants to see subscription history
        ↓
System queries subscription_changes table
        ↓
Returns all changes for user:
  - When they subscribed
  - When they upgraded
  - When they canceled
  - etc.
        ↓
Display timeline in UI
```

### API Endpoint:

```typescript
GET /api/subscription/history

Response:
{
  "history": [
    {
      "change_type": "created",
      "old_plan": null,
      "new_plan": "Basic",
      "changed_at": "2026-01-15T10:00:00Z"
    },
    {
      "change_type": "updated",
      "old_plan": "Basic",
      "new_plan": "Premium",
      "changed_at": "2026-03-20T14:30:00Z"
    },
    {
      "change_type": "canceled",
      "old_plan": "Premium",
      "new_plan": null,
      "changed_at": "2026-05-01T09:15:00Z"
    }
  ]
}
```

### Code Location:
- API: `src/app/api/subscription/history/route.ts`
- Service: `src/lib/subscription.ts` → `getSubscriptionHistory()`

---

## 🔐 Security & Reliability

### Webhook Security:

```
1. Polar signs webhook with secret
2. Your system verifies signature
3. If invalid → Reject (401)
4. If valid → Process event
```

### Reliability:

```
1. Polar retries failed webhooks
2. Your system logs all events
3. Database transactions ensure consistency
4. Idempotent handling (same event twice = same result)
```

---

## 📋 Complete API Reference

### User APIs (Authenticated)

```typescript
// Get subscription status
GET /api/subscription/status
Response: { status: SubscriptionStatus }

// Cancel subscription
POST /api/subscription/cancel
Response: { success: boolean, message: string }

// Reactivate subscription
POST /api/subscription/reactivate
Response: { success: boolean, message: string }

// Get subscription history
GET /api/subscription/history
Response: { history: SubscriptionChange[] }
```

### Webhook API (Polar Only)

```typescript
// Receive webhook from Polar
POST /api/polar-webhook
Headers: { "webhook-signature": "..." }
Body: { type: string, data: any }
Response: { received: true }
```

---

## 🎯 Summary

### What Happens Automatically:

✅ **Pricing Updates**
- Fetches from Polar every 5 minutes
- Falls back if Polar is down
- No manual updates needed

✅ **Subscription Changes**
- Polar sends webhooks for all changes
- System updates database automatically
- User sees changes immediately

✅ **Status Tracking**
- Real-time subscription status
- Cancellation tracking
- Upgrade/downgrade history

### What You Need to Do:

1. **Configure Polar Webhook**
   - Set webhook URL in Polar dashboard
   - Use: `https://yourdomain.com/api/polar-webhook`

2. **Add Webhook Secret to .env**
   ```env
   POLAR_WEBHOOK_SECRET=polar_wh_xxxxx
   ```

3. **Test the Flow**
   - Create test subscription
   - Cancel subscription
   - Check database updates

---

## 🔧 Testing Checklist

- [ ] Pricing page shows Polar pricing
- [ ] User can subscribe
- [ ] Webhook receives events
- [ ] Database updates correctly
- [ ] User can cancel subscription
- [ ] User can reactivate subscription
- [ ] Subscription history shows
- [ ] Status API works

---

**Everything is automatic once configured!** 🎉

The system handles all subscription changes through Polar webhooks. You just need to set up the webhook URL in Polar dashboard.

---

**Files Created:**
- `src/lib/subscription.ts` - Subscription service
- `src/app/api/subscription/status/route.ts` - Status API
- `src/app/api/subscription/cancel/route.ts` - Cancel API
- `src/app/api/subscription/reactivate/route.ts` - Reactivate API
- `src/app/api/subscription/history/route.ts` - History API
- Updated: `src/app/api/polar-webhook/route.ts` - Webhook handler
- Updated: `QUICK_SETUP.sql` - Added subscription_changes table
