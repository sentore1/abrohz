# Migration Guide: KPay to Polar.sh

This guide will help you migrate from KPay to Polar.sh for subscription management.

## Why Polar.sh?

Polar.sh is a modern payment platform designed for developers with:
- ✅ Built-in subscription management
- ✅ Automatic webhook handling
- ✅ Support for multiple payment methods (cards, wallets, etc.)
- ✅ Global payment support (not limited to Rwanda)
- ✅ Developer-friendly SDK and API
- ✅ Sandbox environment for testing
- ✅ Transparent pricing with no hidden fees

## Prerequisites

1. **Create a Polar.sh Account**
   - Go to [https://polar.sh](https://polar.sh)
   - Sign up for an account
   - Complete organization setup

2. **Install Dependencies** (Already done)
   ```bash
   npm install @polar-sh/sdk
   ```

## Step-by-Step Migration

### 1. Set Up Polar.sh Dashboard

#### Create Products
1. Go to [Polar Dashboard → Products](https://polar.sh/dashboard/products)
2. Create products for each plan:
   - **Basic Plan**: $40/month
   - **Premium Plan**: $99/month
   - **Family Plan**: $199/month
   - **Enterprise Plan**: $6000/month (or custom pricing)

3. Copy each Product ID (format: `prod_xxxxx`)

#### Generate Access Token
1. Go to [Settings → Tokens](https://polar.sh/dashboard/settings/tokens)
2. Create a new Organization Access Token (OAT)
3. Copy the token (format: `polar_oat_xxxxx`)

#### Set Up Webhook
1. Go to [Settings → Webhooks](https://polar.sh/dashboard/settings/webhooks)
2. Add webhook endpoint:
   - **Production**: `https://yourdomain.com/api/polar-webhook`
   - **Development**: Use ngrok or similar tunnel
3. Select events to listen to:
   - `subscription.created`
   - `subscription.updated`
   - `subscription.active`
   - `subscription.canceled`
   - `order.created`
   - `checkout.created`
4. Copy the Webhook Secret

### 2. Update Environment Variables

Update your `.env.local` file:

```bash
# Remove old KPay variables (keep for reference during migration)
# KPAY_BASE_URL=...
# KPAY_USERNAME=...
# KPAY_PASSWORD=...
# KPAY_RETAILER_ID=...

# Add Polar.sh variables
POLAR_ACCESS_TOKEN=polar_oat_xxxxxxxxxxxxxxxxx
POLAR_ORGANIZATION_ID=your_org_id_here
POLAR_WEBHOOK_SECRET=polar_wh_xxxxxxxxxxxxxxxxx
POLAR_SERVER=sandbox  # Use "production" when ready

# Product IDs
NEXT_PUBLIC_POLAR_PRODUCT_BASIC=prod_xxxxxxxxxxxxxxxxx
NEXT_PUBLIC_POLAR_PRODUCT_PREMIUM=prod_xxxxxxxxxxxxxxxxx
NEXT_PUBLIC_POLAR_PRODUCT_FAMILY=prod_xxxxxxxxxxxxxxxxx
NEXT_PUBLIC_POLAR_PRODUCT_ENTERPRISE=prod_xxxxxxxxxxxxxxxxx
```

### 3. Database Migration

The existing `subscriptions` table is compatible with Polar. The webhook handler maps Polar data to your existing schema:

- `stripe_id` → Stores Polar subscription ID
- `customer_id` → Stores Polar customer ID
- `price_id` → Stores Polar product ID
- `status` → Subscription status (active, canceled, etc.)
- `current_period_start/end` → Billing period timestamps
- `metadata` → Stores additional Polar data (userId, planName, etc.)

**No database schema changes required!**

### 4. Update API Routes

The following files have been created/updated:

#### New Files:
- ✅ `src/lib/polar.ts` - Polar service wrapper
- ✅ `src/app/api/polar-checkout/route.ts` - Checkout endpoint
- ✅ `src/app/api/polar-webhook/route.ts` - Webhook handler

#### Updated Files:
- ✅ `src/components/checkout-dialog.tsx` - Updated to use Polar
- ✅ `src/components/billing-dialog.tsx` - Updated subscription display

#### Old Files (Can be removed after testing):
- `src/lib/kpay.ts`
- `src/app/api/kpay-checkout/route.ts`
- `src/app/api/kpay-webhook/route.ts`

### 5. Testing

#### Test in Sandbox Mode

1. Set `POLAR_SERVER=sandbox` in `.env.local`
2. Use sandbox credentials from Polar dashboard
3. Test checkout flow:
   ```bash
   npm run dev
   ```
4. Navigate to pricing page
5. Select a plan and complete checkout
6. Use Polar's test card numbers (provided in checkout)

#### Verify Webhook Events

1. Check webhook logs in Polar dashboard
2. Verify events are being received at `/api/polar-webhook`
3. Check `webhook_events` table in Supabase
4. Verify subscription creation in `subscriptions` table

### 6. Production Deployment

1. **Update Environment Variables**
   ```bash
   POLAR_SERVER=production
   POLAR_ACCESS_TOKEN=<production_token>
   POLAR_WEBHOOK_SECRET=<production_secret>
   ```

2. **Update Webhook URL**
   - Go to Polar dashboard
   - Update webhook URL to production domain
   - Test webhook delivery

3. **Deploy Application**
   ```bash
   npm run build
   npm run start
   ```

4. **Verify Production**
   - Test checkout with real payment method
   - Verify webhook events
   - Check subscription creation

### 7. Cleanup (After Successful Migration)

Once you've verified everything works:

1. **Remove KPay Files**
   ```bash
   rm src/lib/kpay.ts
   rm src/app/api/kpay-checkout/route.ts
   rm src/app/api/kpay-webhook/route.ts
   rm kpay.md
   ```

2. **Remove KPay Environment Variables**
   - Remove from `.env.local`
   - Remove from hosting provider (Vercel, etc.)

3. **Update Documentation**
   - Update README with Polar setup instructions
   - Remove KPay references

## Troubleshooting

### Checkout Not Working

1. **Check Product IDs**
   - Verify product IDs in `.env.local` match Polar dashboard
   - Ensure they start with `prod_`

2. **Check Access Token**
   - Verify token is valid and not expired
   - Ensure it has correct permissions

3. **Check Console Logs**
   ```bash
   # Check browser console for errors
   # Check server logs: npm run dev
   ```

### Webhooks Not Received

1. **Verify Webhook URL**
   - Must be publicly accessible (use ngrok for local dev)
   - Must use HTTPS in production

2. **Check Webhook Secret**
   - Verify secret matches Polar dashboard
   - Check webhook signature validation

3. **Check Webhook Logs**
   - View delivery attempts in Polar dashboard
   - Check response codes and errors

### Subscription Not Created

1. **Check Database**
   ```sql
   SELECT * FROM subscriptions ORDER BY created_at DESC LIMIT 5;
   SELECT * FROM webhook_events ORDER BY created_at DESC LIMIT 5;
   ```

2. **Check Metadata**
   - Ensure `userId` is included in checkout metadata
   - Verify user authentication

## Support

- **Polar Documentation**: [https://polar.sh/docs](https://polar.sh/docs)
- **Polar API Reference**: [https://polar.sh/docs/api-reference](https://polar.sh/docs/api-reference)
- **Polar Support**: Contact via dashboard or Discord

## Rollback Plan

If you need to rollback to KPay:

1. Restore KPay environment variables
2. Revert API route changes:
   ```bash
   git checkout HEAD~1 src/components/checkout-dialog.tsx
   git checkout HEAD~1 src/components/billing-dialog.tsx
   ```
3. Keep both systems running in parallel during transition period

## Next Steps

After successful migration:

1. **Monitor Metrics**
   - Track successful checkouts
   - Monitor webhook delivery
   - Check subscription renewals

2. **Optimize**
   - Add customer portal for self-service
   - Implement usage-based billing (if needed)
   - Add discount codes

3. **Scale**
   - Add more payment methods
   - Support multiple currencies
   - Implement team/organization billing

---

**Migration completed!** 🎉

Your application now uses Polar.sh for modern, global subscription management.
