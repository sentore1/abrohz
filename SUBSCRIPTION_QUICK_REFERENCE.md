# Subscription Management - Quick Reference

## 🎯 Quick Answers

### How does a user subscribe?

1. User clicks "Get Started" on pricing page
2. Fills out checkout form (name, email, billing cycle)
3. Redirected to Polar.sh for payment
4. After payment, webhook updates database
5. User gets instant access to features

**Time:** ~2 minutes

---

### How does a user cancel?

1. User opens Billing Dialog (from profile menu)
2. Clicks "Cancel Subscription"
3. Confirms cancellation
4. Subscription stays active until period end
5. On end date, access is revoked

**Important:** User keeps access until billing period ends (no immediate cancellation)

---

### How does a user switch plans?

1. User opens Billing Dialog
2. Clicks "Upgrade Plan"
3. Selects new plan (Premium or Enterprise)
4. Goes through checkout again
5. Instant access to new features

**Billing:** Polar handles prorating automatically

---

### What happens when subscription ends?

1. Polar sends `subscription.canceled` webhook
2. Database updated: `status = 'canceled'`
3. Feature access revoked
4. User sees lock icons 🔒 on premium features
5. Clicking locked features redirects to `/pricing`

---

## 📊 Plan Comparison

| Feature | Basic | Premium | Enterprise |
|---------|-------|---------|------------|
| Dashboard | ✅ | ✅ | ✅ |
| DNA Results | ✅ | ✅ | ✅ |
| Genetic Map | ✅ | ✅ | ✅ |
| Analytics | ❌ | ✅ | ✅ |
| Playground | ❌ | ✅ | ✅ |
| Experiments | ❌ | ❌ | ✅ |
| Comparison | ❌ | ❌ | ✅ |
| Templates | ❌ | ❌ | ✅ |
| **Price/month** | **$40** | **$99** | **$6,000** |

---

## 🔧 Technical Quick Reference

### Check if user has subscription

```typescript
const { data: subscription } = await supabase
  .from('subscriptions')
  .select('plan_name, status')
  .eq('user_id', userId)
  .eq('status', 'active')
  .single();

const hasAccess = subscription?.plan_name === 'Premium';
```

### Cancel subscription

```typescript
// API call
await fetch('/api/subscription/cancel', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` }
});
```

### Check feature access

```typescript
import { hasFeatureAccess } from '@/utils/feature-access';

const canAccessAnalytics = hasFeatureAccess(
  subscription?.plan_name, 
  'analytics'
);
```

---

## 🔔 Webhook Events

| Event | When | Action |
|-------|------|--------|
| `subscription.created` | New subscription | Create DB record, grant access |
| `subscription.updated` | Plan changed | Update DB, adjust features |
| `subscription.canceled` | Subscription ended | Revoke access |
| `subscription.past_due` | Payment failed | Send notification |

---

## 🗄️ Database Tables

### `subscriptions`
Stores active and past subscriptions

**Key fields:**
- `user_id` - Who owns it
- `plan_name` - Basic/Premium/Enterprise
- `status` - active/canceled/past_due
- `current_period_end` - When it expires
- `cancel_at_period_end` - Will it cancel?

### `subscription_changes`
Audit log of all changes

**Key fields:**
- `change_type` - created/updated/canceled/upgraded
- `old_plan` / `new_plan` - What changed
- `changed_at` - When it happened

---

## 🚨 Common Issues

### Issue: Features still locked after payment

**Check:**
```sql
SELECT plan_name, status FROM subscriptions WHERE user_id = 'uuid';
```

**Fix:**
```sql
UPDATE subscriptions SET plan_name = 'Premium' WHERE user_id = 'uuid';
```

### Issue: Webhook not received

**Check:**
1. Polar webhook URL: `https://yourdomain.com/api/polar-webhook`
2. Webhook secret in `.env.local`
3. Webhook logs in Polar dashboard

### Issue: Can't cancel subscription

**Check:**
1. Subscription exists in database
2. `stripe_id` matches Polar subscription ID
3. Polar API credentials are correct

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `src/lib/subscription.ts` | Subscription service |
| `src/lib/polar.ts` | Polar API client |
| `src/utils/feature-access.ts` | Feature gating logic |
| `src/components/billing-dialog.tsx` | Manage subscription UI |
| `src/components/checkout-dialog.tsx` | Checkout form |
| `src/app/api/polar-webhook/route.ts` | Webhook handler |

---

## 🧪 Testing

### Test subscription locally

```powershell
# Check active subscriptions
powershell -ExecutionPolicy Bypass -File test-active-subscriptions.ps1

# Test feature access logic
powershell -ExecutionPolicy Bypass -File test-feature-logic.ps1
```

### Manually create test subscription

```sql
INSERT INTO subscriptions (
  user_id, 
  plan_name, 
  status,
  current_period_end
) VALUES (
  'your-user-id',
  'Premium',
  'active',
  extract(epoch from now() + interval '30 days')
);
```

### Test webhook locally

```bash
# Use ngrok
ngrok http 3000

# Update Polar webhook URL to ngrok URL
```

---

## 💡 Best Practices

1. **Always use webhooks** - Don't rely on client-side confirmation
2. **Log everything** - Use `subscription_changes` table
3. **Handle failures gracefully** - Payment can fail, webhooks can be delayed
4. **Test in sandbox** - Use Polar sandbox mode before production
5. **Monitor webhooks** - Check Polar dashboard for failed webhooks

---

## 🔗 Resources

- **Polar Documentation**: https://polar.sh/docs
- **Polar Dashboard**: https://polar.sh/dashboard
- **Webhook Logs**: Polar Dashboard → Webhooks
- **Test Cards**: Use Polar sandbox test cards

---

## 📞 Support

If subscription issues occur:

1. Check Polar webhook logs
2. Check database: `SELECT * FROM subscriptions WHERE user_id = 'uuid'`
3. Check subscription changes: `SELECT * FROM subscription_changes WHERE user_id = 'uuid'`
4. Verify Polar API credentials in `.env.local`
5. Contact Polar support if payment processing issue

---

## ✅ Checklist for Production

- [ ] Polar credentials configured (production mode)
- [ ] Webhook URL set in Polar dashboard
- [ ] Webhook secret in environment variables
- [ ] Test all three plans (Basic, Premium, Enterprise)
- [ ] Test cancellation flow
- [ ] Test upgrade flow
- [ ] Verify feature access works correctly
- [ ] Monitor first few real subscriptions
- [ ] Set up error alerting for webhook failures
