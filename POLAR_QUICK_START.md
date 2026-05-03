# Polar.sh Quick Start Guide

Get up and running with Polar.sh in 5 minutes.

## 1. Create Polar Account (2 min)

1. Go to [https://polar.sh](https://polar.sh)
2. Sign up with GitHub or email
3. Complete organization setup

## 2. Create Products (2 min)

Go to [Dashboard → Products](https://polar.sh/dashboard/products)

Create 4 products:

| Product | Price | Interval |
|---------|-------|----------|
| Basic | $40 | Monthly |
| Premium | $99 | Monthly |
| Family | $199 | Monthly |
| Enterprise | $6000 | Monthly |

**Copy each Product ID** (format: `prod_xxxxx`)

## 3. Get Credentials (1 min)

### Access Token
1. Go to [Settings → Tokens](https://polar.sh/dashboard/settings/tokens)
2. Click "Create Token"
3. Copy token (format: `polar_oat_xxxxx`)

### Organization ID
1. Go to [Settings](https://polar.sh/dashboard/settings)
2. Copy your Organization ID

### Webhook Secret
1. Go to [Settings → Webhooks](https://polar.sh/dashboard/settings/webhooks)
2. Add endpoint: `https://yourdomain.com/api/polar-webhook`
3. Select events:
   - ✅ subscription.*
   - ✅ order.*
   - ✅ checkout.*
4. Copy Webhook Secret

## 4. Update Environment Variables

Add to `.env.local`:

```bash
# Polar Configuration
POLAR_ACCESS_TOKEN=polar_oat_xxxxx
POLAR_ORGANIZATION_ID=org_xxxxx
POLAR_WEBHOOK_SECRET=polar_wh_xxxxx
POLAR_SERVER=sandbox

# Product IDs
NEXT_PUBLIC_POLAR_PRODUCT_BASIC=prod_xxxxx
NEXT_PUBLIC_POLAR_PRODUCT_PREMIUM=prod_xxxxx
NEXT_PUBLIC_POLAR_PRODUCT_FAMILY=prod_xxxxx
NEXT_PUBLIC_POLAR_PRODUCT_ENTERPRISE=prod_xxxxx
```

## 5. Test Integration

```bash
# Start development server
npm run dev

# Visit pricing page
open http://localhost:3000/pricing

# Test checkout flow
# Use test cards provided by Polar
```

## 6. Deploy to Production

1. Update environment variables:
   ```bash
   POLAR_SERVER=production
   ```

2. Update webhook URL in Polar dashboard to production domain

3. Deploy:
   ```bash
   npm run build
   npm run start
   ```

## Verification Checklist

- [ ] Products created in Polar dashboard
- [ ] Access token generated
- [ ] Webhook configured
- [ ] Environment variables set
- [ ] Test checkout completed successfully
- [ ] Webhook events received
- [ ] Subscription created in database

## Quick Commands

```bash
# Check if Polar SDK is installed
npm list @polar-sh/sdk

# Install if missing
npm install @polar-sh/sdk

# Run setup script
chmod +x scripts/setup-polar.sh
./scripts/setup-polar.sh

# Check environment variables
cat .env.local | grep POLAR

# View recent subscriptions
# (Run in Supabase SQL editor)
SELECT * FROM subscriptions ORDER BY created_at DESC LIMIT 5;

# View webhook events
SELECT * FROM webhook_events WHERE type = 'polar' ORDER BY created_at DESC LIMIT 5;
```

## Troubleshooting

### Issue: Checkout button not working
**Solution**: Check browser console for errors. Verify product IDs are set.

### Issue: Webhooks not received
**Solution**: 
- For local dev: Use ngrok tunnel
- For production: Verify URL is publicly accessible
- Check webhook logs in Polar dashboard

### Issue: Subscription not created
**Solution**: 
- Check webhook_events table for errors
- Verify userId is in checkout metadata
- Check Supabase logs

## Next Steps

- [ ] Read full documentation: `POLAR_README.md`
- [ ] Review migration guide: `POLAR_MIGRATION_GUIDE.md`
- [ ] Set up monitoring and alerts
- [ ] Test subscription renewals
- [ ] Configure customer portal

## Support

- **Polar Docs**: [https://polar.sh/docs](https://polar.sh/docs)
- **API Reference**: [https://polar.sh/docs/api-reference](https://polar.sh/docs/api-reference)
- **Dashboard**: [https://polar.sh/dashboard](https://polar.sh/dashboard)

---

**Ready to go!** 🚀 Your Polar.sh integration is complete.
