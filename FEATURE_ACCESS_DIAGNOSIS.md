# Feature Access System Diagnosis

## ⚠️ CRITICAL ISSUE FOUND

### Problem: Missing `plan_name` Column

The feature access system is **NOT working** because:

1. **The code expects** `plan_name` field in the `subscriptions` table:
   ```typescript
   // src/components/nav-main.tsx (line 67)
   const { data: subscription } = await supabase
     .from('subscriptions')
     .select('plan_name')  // ❌ This field doesn't exist!
     .eq('user_id', user.id)
   ```

2. **The database has** these fields in `subscriptions` table:
   - ✅ `user_id`
   - ✅ `stripe_id`
   - ✅ `status`
   - ✅ `billing_cycle` (added in migration)
   - ❌ **`plan_name` is MISSING!**

3. **Where it's used:**
   - `src/components/nav-main.tsx` - Sidebar navigation (locks features)
   - `src/middleware/subscription-check.ts` - Route protection
   - `src/components/subscription-status.tsx` - Display subscription info
   - `src/components/billing-dialog.tsx` - Billing management

---

## 🔍 How to Verify the Issue

### Check 1: Database Schema
Run this SQL query in Supabase:
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'subscriptions';
```

If `plan_name` is missing, the feature access **will not work**.

### Check 2: User Subscription Data
```sql
SELECT user_id, status, plan_name 
FROM subscriptions 
WHERE user_id = 'YOUR_USER_ID';
```

If `plan_name` is NULL or the column doesn't exist, users will have **no access** to premium features.

### Check 3: Browser Console
When logged in, check the browser console for errors like:
```
Error: column "plan_name" does not exist
```

---

## ✅ Solution: Add Missing Column

### Option 1: Create Migration File

Create `supabase/migrations/20260504_add_plan_name_to_subscriptions.sql`:

```sql
-- Add plan_name column to subscriptions table
DO $
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' 
    AND column_name = 'plan_name'
  ) THEN
    ALTER TABLE subscriptions 
    ADD COLUMN plan_name TEXT;
  END IF;
END $;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_name 
ON subscriptions(plan_name);

-- Update existing subscriptions with default plan
-- (Adjust based on your pricing structure)
UPDATE subscriptions 
SET plan_name = 'Basic' 
WHERE plan_name IS NULL AND status = 'active';
```

### Option 2: Quick Fix via Supabase Dashboard

1. Go to Supabase Dashboard → SQL Editor
2. Run:
```sql
ALTER TABLE subscriptions ADD COLUMN plan_name TEXT;
CREATE INDEX idx_subscriptions_plan_name ON subscriptions(plan_name);
```

---

## 🔧 Additional Fixes Needed

### 1. Update Webhook Handlers

**File: `src/app/api/kpay-webhook/route.ts`**

Already has `plan_name` in insert (✅ Good):
```typescript
await supabase.from('subscriptions').insert({
  user_id: user.id,
  plan_name: planName,  // ✅ This is correct
  // ...
})
```

**File: `supabase/functions/payments-webhook/index.ts`**

Need to add `plan_name` to the upsert:
```typescript
await supabaseClient
  .from('subscriptions')
  .upsert({
    stripe_id: subscription.id,
    user_id: userId,
    plan_name: 'Premium', // ❌ ADD THIS - extract from Stripe metadata
    status: subscription.status,
    // ...
  })
```

### 2. Map Stripe Products to Plan Names

You need to map Stripe/Polar product IDs to plan names:

```typescript
// Add to webhook handler
const PRODUCT_TO_PLAN_MAP = {
  'prod_xxxxx': 'Basic',
  'prod_yyyyy': 'Premium',
  'prod_zzzzz': 'Enterprise',
};

const planName = PRODUCT_TO_PLAN_MAP[subscription.items.data[0].price.product] || 'Basic';
```

---

## 🧪 Testing the Fix

### After adding the column:

1. **Test Feature Access:**
   ```sql
   -- Set a user to Premium
   UPDATE subscriptions 
   SET plan_name = 'Premium' 
   WHERE user_id = 'YOUR_USER_ID';
   ```

2. **Check in Browser:**
   - Login as that user
   - Navigate to `/dashboard`
   - Premium features (Analytics, Playground) should be **unlocked**
   - Enterprise features should still show **lock icon**

3. **Test Different Plans:**
   ```sql
   -- Test Basic
   UPDATE subscriptions SET plan_name = 'Basic' WHERE user_id = 'USER_ID';
   
   -- Test Premium
   UPDATE subscriptions SET plan_name = 'Premium' WHERE user_id = 'USER_ID';
   
   -- Test Enterprise
   UPDATE subscriptions SET plan_name = 'Enterprise' WHERE user_id = 'USER_ID';
   ```

---

## 📊 Current State Summary

| Component | Status | Issue |
|-----------|--------|-------|
| Feature Access Logic | ✅ Working | Code is correct |
| Database Schema | ❌ Broken | Missing `plan_name` column |
| Navigation Locks | ❌ Not Working | Can't read plan_name |
| Route Protection | ❌ Not Working | Middleware can't check plan |
| Webhook Integration | ⚠️ Partial | KPay has it, Stripe doesn't |

---

## 🚀 Quick Action Items

1. **Immediate:** Add `plan_name` column to subscriptions table
2. **Update:** Stripe webhook to include plan_name
3. **Test:** Create test subscriptions with different plans
4. **Verify:** Check that locks appear/disappear correctly
5. **Monitor:** Check for errors in production logs

---

## Expected Behavior After Fix

### Basic Plan User:
- ✅ Can access: Dashboard, Results, Map, Settings
- 🔒 Locked: Analytics, Playground, Experiments, Comparison, Templates

### Premium Plan User:
- ✅ Can access: All Basic + Analytics, Playground
- 🔒 Locked: Experiments, Comparison, Templates

### Enterprise Plan User:
- ✅ Can access: Everything (no locks)
