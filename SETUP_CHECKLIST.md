# Polar.sh Setup Checklist

Use this checklist to ensure your Polar.sh integration is properly configured.

## Pre-Setup

- [ ] Read `MIGRATION_SUMMARY.md` for overview
- [ ] Have access to Polar.sh account
- [ ] Have access to `.env.local` file
- [ ] Have access to Supabase dashboard

## Polar Dashboard Setup

### Account & Organization
- [ ] Created Polar.sh account at https://polar.sh
- [ ] Completed organization profile
- [ ] Verified email address
- [ ] Noted organization ID

### Products
- [ ] Created "Basic" product ($40/month)
  - [ ] Copied product ID: `NEXT_PUBLIC_POLAR_PRODUCT_BASIC`
- [ ] Created "Premium" product ($99/month)
  - [ ] Copied product ID: `NEXT_PUBLIC_POLAR_PRODUCT_PREMIUM`
- [ ] Created "Family" product ($199/month)
  - [ ] Copied product ID: `NEXT_PUBLIC_POLAR_PRODUCT_FAMILY`
- [ ] Created "Enterprise" product ($6000/month)
  - [ ] Copied product ID: `NEXT_PUBLIC_POLAR_PRODUCT_ENTERPRISE`

### Access Token
- [ ] Generated Organization Access Token (OAT)
- [ ] Copied token: `POLAR_ACCESS_TOKEN`
- [ ] Token has required permissions (checkouts, subscriptions, customers)

### Webhook Configuration
- [ ] Added webhook endpoint URL
  - Sandbox/Dev: `https://your-ngrok-url.ngrok.io/api/polar-webhook`
  - Production: `https://yourdomain.com/api/polar-webhook`
- [ ] Selected webhook events:
  - [ ] `subscription.created`
  - [ ] `subscription.updated`
  - [ ] `subscription.active`
  - [ ] `subscription.canceled`
  - [ ] `subscription.revoked`
  - [ ] `order.created`
  - [ ] `checkout.created`
- [ ] Copied webhook secret: `POLAR_WEBHOOK_SECRET`

## Environment Configuration

### .env.local File
- [ ] Opened `.env.local` file
- [ ] Added Polar configuration section
- [ ] Set `POLAR_ACCESS_TOKEN`
- [ ] Set `POLAR_ORGANIZATION_ID`
- [ ] Set `POLAR_WEBHOOK_SECRET`
- [ ] Set `POLAR_SERVER=sandbox` (for testing)
- [ ] Set all 4 product IDs:
  - [ ] `NEXT_PUBLIC_POLAR_PRODUCT_BASIC`
  - [ ] `NEXT_PUBLIC_POLAR_PRODUCT_PREMIUM`
  - [ ] `NEXT_PUBLIC_POLAR_PRODUCT_FAMILY`
  - [ ] `NEXT_PUBLIC_POLAR_PRODUCT_ENTERPRISE`
- [ ] Saved file
- [ ] Restarted development server

### Verify Environment Variables
```bash
# Run this command to verify
cat .env.local | grep POLAR
```
- [ ] All POLAR variables are set
- [ ] No placeholder values (xxxxx)
- [ ] Product IDs start with `prod_`
- [ ] Access token starts with `polar_oat_`
- [ ] Webhook secret starts with `polar_wh_`

## Local Testing

### Development Server
- [ ] Installed dependencies: `npm install`
- [ ] Started dev server: `npm run dev`
- [ ] Server running on http://localhost:3000
- [ ] No console errors on startup

### Ngrok Setup (for webhook testing)
- [ ] Installed ngrok: https://ngrok.com/download
- [ ] Started ngrok: `ngrok http 3000`
- [ ] Copied ngrok URL
- [ ] Updated webhook URL in Polar dashboard with ngrok URL

### Checkout Flow Test
- [ ] Navigated to http://localhost:3000/pricing
- [ ] Clicked "Select Plan" on any plan
- [ ] Checkout dialog opened
- [ ] Entered test name and email
- [ ] Clicked "Continue to Checkout"
- [ ] Redirected to Polar checkout page
- [ ] Checkout page loaded successfully
- [ ] Used test card to complete payment
- [ ] Redirected to success page
- [ ] Success page displayed correctly
- [ ] Redirected to dashboard

### Database Verification
- [ ] Opened Supabase dashboard
- [ ] Checked `subscriptions` table
- [ ] New subscription record created
- [ ] Subscription status is "active"
- [ ] User ID matches authenticated user
- [ ] Checked `webhook_events` table
- [ ] Webhook events logged
- [ ] Event type is "polar"

### Webhook Verification
- [ ] Opened Polar dashboard → Webhooks
- [ ] Checked webhook delivery logs
- [ ] All events delivered successfully (200 status)
- [ ] No failed deliveries
- [ ] Event payloads look correct

## Production Deployment

### Pre-Deployment
- [ ] All sandbox tests passed
- [ ] Reviewed all code changes
- [ ] Committed changes to git
- [ ] Created production Polar products (if different from sandbox)
- [ ] Generated production access token
- [ ] Generated production webhook secret

### Environment Variables (Production)
- [ ] Updated hosting provider environment variables
- [ ] Set `POLAR_SERVER=production`
- [ ] Set production `POLAR_ACCESS_TOKEN`
- [ ] Set production `POLAR_WEBHOOK_SECRET`
- [ ] Set production `POLAR_ORGANIZATION_ID`
- [ ] Set production product IDs
- [ ] Verified all variables saved

### Webhook Configuration (Production)
- [ ] Updated webhook URL to production domain
- [ ] Tested webhook endpoint is publicly accessible
- [ ] Verified HTTPS is enabled
- [ ] Tested webhook delivery from Polar dashboard

### Deployment
- [ ] Built application: `npm run build`
- [ ] No build errors
- [ ] Deployed to hosting provider
- [ ] Deployment successful
- [ ] Application accessible at production URL

### Production Testing
- [ ] Navigated to production pricing page
- [ ] Tested checkout flow with real card
- [ ] Payment processed successfully
- [ ] Webhook received and processed
- [ ] Subscription created in database
- [ ] User can access premium features
- [ ] Billing dialog shows active subscription

## Post-Deployment

### Monitoring Setup
- [ ] Set up error monitoring (Sentry, etc.)
- [ ] Set up webhook failure alerts
- [ ] Set up payment failure alerts
- [ ] Configured Polar dashboard notifications

### Documentation
- [ ] Updated team documentation
- [ ] Documented Polar credentials location
- [ ] Created runbook for common issues
- [ ] Shared access with team members

### Cleanup
- [ ] Removed old KPay files (after verification):
  - [ ] `src/lib/kpay.ts`
  - [ ] `src/app/api/kpay-checkout/route.ts`
  - [ ] `src/app/api/kpay-webhook/route.ts`
  - [ ] `kpay.md`
- [ ] Removed KPay environment variables
- [ ] Updated documentation to remove KPay references

## Verification

### Final Checks
- [ ] Checkout flow works end-to-end
- [ ] Webhooks are being received
- [ ] Subscriptions are being created
- [ ] Users can access premium features
- [ ] Billing dialog shows correct information
- [ ] No console errors
- [ ] No server errors
- [ ] Performance is acceptable

### User Acceptance Testing
- [ ] Test user can sign up
- [ ] Test user can purchase subscription
- [ ] Test user can access premium features
- [ ] Test user can view subscription in billing dialog
- [ ] Test user can upgrade plan
- [ ] Subscription renewal works (wait for renewal date or test manually)

## Troubleshooting

If any step fails, refer to:
- [ ] `POLAR_MIGRATION_GUIDE.md` - Detailed troubleshooting
- [ ] `POLAR_README.md` - Technical documentation
- [ ] Polar dashboard logs
- [ ] Application server logs
- [ ] Browser console logs

## Support

Need help?
- [ ] Check documentation files
- [ ] Review Polar.sh docs: https://polar.sh/docs
- [ ] Contact Polar support via dashboard
- [ ] Check webhook delivery logs
- [ ] Review application logs

---

## Completion

- [ ] All checklist items completed
- [ ] Integration tested and verified
- [ ] Production deployment successful
- [ ] Team notified of changes
- [ ] Documentation updated

**Setup Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Date Completed**: _______________

**Completed By**: _______________

**Notes**:
_______________________________________
_______________________________________
_______________________________________

---

🎉 **Congratulations!** Your Polar.sh integration is complete and production-ready!
