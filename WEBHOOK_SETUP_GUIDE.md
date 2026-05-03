# 🔔 Webhook Setup Guide

## What Are Webhooks?

Webhooks are how Polar tells your system about subscription changes in real-time.

```
User subscribes in Polar
        ↓
Polar sends webhook to your system
        ↓
Your system updates database
        ↓
User sees updated subscription status
```

**Without webhooks:** Your system wouldn't know when subscriptions change!

---

## 🚀 Quick Setup (5 minutes)

### Step 1: Get Your Webhook URL

**Development (Testing):**
```
http://localhost:3000/api/polar-webhook
```

**Production:**
```
https://yourdomain.com/api/polar-webhook
```

### Step 2: Configure in Polar Dashboard

1. **Log in to Polar**
   - Go to: https://polar.sh
   - Sign in to your account

2. **Go to Webhooks Settings**
   - Click on your organization
   - Go to Settings > Webhooks
   - Click "Add Webhook"

3. **Add Webhook URL**
   - **URL**: `https://yourdomain.com/api/polar-webhook`
   - **Events**: Select all subscription events:
     - ✅ subscription.created
     - ✅ subscription.active
     - ✅ subscription.updated
     - ✅ subscription.canceled
     - ✅ subscription.revoked
     - ✅ order.created (optional)

4. **Get Webhook Secret**
   - Polar will show you a webhook secret
   - Copy it (starts with `polar_wh_`)

5. **Add to .env.local**
   ```env
   POLAR_WEBHOOK_SECRET=polar_wh_your_secret_here
   ```

6. **Save Webhook**
   - Click "Create Webhook"
   - ✅ Done!

---

## 🧪 Testing Webhooks (Development)

### Option A: Using ngrok (Recommended)

**Why?** Polar can't reach `localhost:3000` from the internet.

1. **Install ngrok**
   ```bash
   # Download from https://ngrok.com
   # Or install via npm
   npm install -g ngrok
   ```

2. **Start Your Dev Server**
   ```bash
   npm run dev
   ```

3. **Start ngrok**
   ```bash
   ngrok http 3000
   ```

4. **Copy ngrok URL**
   ```
   Forwarding: https://abc123.ngrok.io -> http://localhost:3000
   ```

5. **Use in Polar**
   - Webhook URL: `https://abc123.ngrok.io/api/polar-webhook`

6. **Test It**
   - Create a test subscription in Polar
   - Check your terminal for webhook logs
   - Check database for new subscription

### Option B: Using Polar Test Mode

1. **Use Polar Sandbox**
   ```env
   POLAR_SERVER=sandbox
   ```

2. **Create Test Subscription**
   - Use Polar test cards
   - Webhook will be sent

3. **Check Logs**
   - Look in your terminal
   - Should see: "Polar webhook received: subscription.created"

---

## 📊 What Webhooks Do

### Events Your System Handles:

| Event | When It Fires | What System Does |
|-------|---------------|------------------|
| `subscription.created` | User subscribes | Creates subscription in database |
| `subscription.active` | Subscription activated | Updates status to active |
| `subscription.updated` | Plan changes | Updates plan details |
| `subscription.canceled` | User cancels | Marks as canceled |
| `subscription.revoked` | Admin revokes | Marks as canceled |
| `order.created` | Payment received | Logs order (optional) |

### What Gets Updated:

```sql
-- subscriptions table
- status: "active", "canceled", etc.
- plan_name: "Basic", "Premium", "Enterprise"
- current_period_end: When subscription renews
- cancel_at_period_end: If user cancelled

-- subscription_changes table
- Logs every change
- Tracks history
- Shows upgrades/downgrades
```

---

## 🔍 Verifying Webhooks Work

### Check 1: Terminal Logs

When webhook is received, you should see:
```
Polar webhook received: subscription.created
Subscription created for user: user-id-here
```

### Check 2: Database

```sql
-- Check subscriptions table
SELECT * FROM subscriptions WHERE user_id = 'user-id';

-- Check subscription changes
SELECT * FROM subscription_changes WHERE user_id = 'user-id';

-- Check webhook events log
SELECT * FROM webhook_events WHERE type = 'polar' ORDER BY created_at DESC LIMIT 10;
```

### Check 3: Polar Dashboard

- Go to Webhooks in Polar
- Click on your webhook
- See "Recent Deliveries"
- Should show 200 OK responses

---

## 🚨 Troubleshooting

### Issue: Webhook Not Received

**Check:**
1. ✅ Webhook URL is correct
2. ✅ Server is running
3. ✅ ngrok is running (if dev)
4. ✅ Firewall allows incoming requests
5. ✅ URL is publicly accessible

**Test:**
```bash
# Test if webhook endpoint is accessible
curl -X POST https://yourdomain.com/api/polar-webhook \
  -H "Content-Type: application/json" \
  -d '{"type":"test","data":{}}'

# Should return: {"received":true}
```

### Issue: Webhook Returns Error

**Check Terminal Logs:**
```
Error in webhook: [error message]
```

**Common Errors:**
- "Invalid signature" → Check POLAR_WEBHOOK_SECRET
- "Database error" → Check database connection
- "User not found" → Check userId in metadata

### Issue: Database Not Updating

**Check:**
1. ✅ Database migration ran
2. ✅ `subscriptions` table exists
3. ✅ `subscription_changes` table exists
4. ✅ RLS policies allow inserts

**Test:**
```sql
-- Try manual insert
INSERT INTO subscriptions (
  user_id, stripe_id, status, plan_name
) VALUES (
  'test-user-id', 'test-sub-id', 'active', 'Premium'
);
```

---

## 🔐 Security

### Webhook Signature Verification

Your system automatically verifies webhooks:

```typescript
// In webhook handler
const signature = request.headers.get('webhook-signature');
const isValid = polarService.verifyWebhookSignature(body, signature);

if (!isValid) {
  return 401 Unauthorized
}
```

**Why?** Prevents fake webhooks from malicious actors.

### Best Practices:

1. ✅ Always verify signature
2. ✅ Use HTTPS in production
3. ✅ Keep webhook secret secure
4. ✅ Log all webhook events
5. ✅ Handle errors gracefully

---

## 📋 Production Checklist

Before going live:

- [ ] Webhook URL uses HTTPS
- [ ] Webhook secret in production .env
- [ ] All subscription events selected
- [ ] Tested with real subscription
- [ ] Database updates correctly
- [ ] Logs show successful webhooks
- [ ] Error handling works
- [ ] Signature verification enabled

---

## 🎯 Quick Reference

### Webhook URL Format:
```
https://yourdomain.com/api/polar-webhook
```

### Environment Variables:
```env
POLAR_ACCESS_TOKEN=polar_oat_xxxxx
POLAR_ORGANIZATION_ID=org_xxxxx
POLAR_WEBHOOK_SECRET=polar_wh_xxxxx
POLAR_SERVER=production
```

### Test Webhook:
```bash
# Using curl
curl -X POST http://localhost:3000/api/polar-webhook \
  -H "Content-Type: application/json" \
  -d '{"type":"subscription.created","data":{"id":"test"}}'
```

### Check Logs:
```bash
# In your terminal where npm run dev is running
# Look for: "Polar webhook received: ..."
```

---

## 📚 More Information

- **Polar Webhook Docs**: https://docs.polar.sh/webhooks
- **Your Webhook Handler**: `src/app/api/polar-webhook/route.ts`
- **Subscription Service**: `src/lib/subscription.ts`
- **Complete Flow**: [SUBSCRIPTION_FLOW_EXPLAINED.md](SUBSCRIPTION_FLOW_EXPLAINED.md)

---

**Summary:**

1. Add webhook URL in Polar dashboard
2. Copy webhook secret to .env.local
3. Test with ngrok (dev) or real domain (prod)
4. Verify webhooks are received
5. Check database updates
6. ✅ Done!

**Everything else is automatic!** 🎉
