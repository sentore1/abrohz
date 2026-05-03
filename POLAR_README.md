# Polar.sh Integration for 4DNA

This document provides an overview of the Polar.sh integration for subscription management in the 4DNA application.

## Overview

Polar.sh is a modern payment and subscription platform designed for developers. It provides:

- 🌍 Global payment support
- 💳 Multiple payment methods (cards, wallets, bank transfers)
- 🔄 Automatic subscription management
- 🪝 Webhook-based event handling
- 🧪 Sandbox environment for testing
- 📊 Built-in analytics and reporting
- 🔒 PCI-compliant payment processing

## Architecture

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
├─────────────────────────────────────────────────────────────┤
│  • CheckoutDialog (src/components/checkout-dialog.tsx)      │
│  • BillingDialog (src/components/billing-dialog.tsx)        │
│  • PricingCard (src/components/pricing-card.tsx)            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      API Routes                              │
├─────────────────────────────────────────────────────────────┤
│  • /api/polar-checkout (Create checkout session)            │
│  • /api/polar-webhook (Handle webhook events)               │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Polar Service                             │
├─────────────────────────────────────────────────────────────┤
│  • PolarService (src/lib/polar.ts)                          │
│  • Handles API communication with Polar.sh                  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Polar.sh API                            │
├─────────────────────────────────────────────────────────────┤
│  • Checkout Sessions                                         │
│  • Subscription Management                                   │
│  • Customer Management                                       │
│  • Webhook Events                                            │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

#### Checkout Flow
```
User clicks "Select Plan"
    ↓
CheckoutDialog opens
    ↓
User enters details
    ↓
POST /api/polar-checkout
    ↓
PolarService.createCheckoutSession()
    ↓
Polar API creates session
    ↓
User redirected to Polar checkout
    ↓
User completes payment
    ↓
Polar sends webhook to /api/polar-webhook
    ↓
Subscription created in database
    ↓
User redirected to /success
    ↓
User redirected to /dashboard
```

#### Webhook Flow
```
Polar event occurs (payment, subscription change)
    ↓
Polar sends POST to /api/polar-webhook
    ↓
Verify webhook signature
    ↓
Parse event type
    ↓
Handle event (create/update/cancel subscription)
    ↓
Update database
    ↓
Log event in webhook_events table
    ↓
Return 200 OK to Polar
```

## File Structure

```
src/
├── lib/
│   └── polar.ts                    # Polar service wrapper
├── app/
│   ├── api/
│   │   ├── polar-checkout/
│   │   │   └── route.ts           # Checkout endpoint
│   │   └── polar-webhook/
│   │       └── route.ts           # Webhook handler
│   └── success/
│       └── page.tsx               # Success page
└── components/
    ├── checkout-dialog.tsx        # Checkout UI
    └── billing-dialog.tsx         # Subscription management UI
```

## Environment Variables

Required environment variables:

```bash
# Polar Configuration
POLAR_ACCESS_TOKEN=polar_oat_xxxxx          # Organization Access Token
POLAR_ORGANIZATION_ID=org_xxxxx             # Your organization ID
POLAR_WEBHOOK_SECRET=polar_wh_xxxxx         # Webhook signing secret
POLAR_SERVER=sandbox                        # "sandbox" or "production"

# Product IDs (public, used in frontend)
NEXT_PUBLIC_POLAR_PRODUCT_BASIC=prod_xxxxx
NEXT_PUBLIC_POLAR_PRODUCT_PREMIUM=prod_xxxxx
NEXT_PUBLIC_POLAR_PRODUCT_FAMILY=prod_xxxxx
NEXT_PUBLIC_POLAR_PRODUCT_ENTERPRISE=prod_xxxxx
```

## API Endpoints

### POST /api/polar-checkout

Creates a checkout session for a product.

**Request:**
```json
{
  "email": "user@example.com",
  "customerName": "John Doe",
  "productId": "prod_xxxxx",
  "planName": "Premium"
}
```

**Response:**
```json
{
  "success": true,
  "checkoutUrl": "https://polar.sh/checkout/xxxxx",
  "checkoutId": "checkout_xxxxx"
}
```

### POST /api/polar-webhook

Receives webhook events from Polar.

**Headers:**
- `webhook-signature`: Signature for verification

**Events Handled:**
- `subscription.created`
- `subscription.active`
- `subscription.updated`
- `subscription.canceled`
- `subscription.revoked`
- `order.created`
- `checkout.created`

## Database Schema

The integration uses the existing `subscriptions` table:

```sql
CREATE TABLE subscriptions (
    id uuid PRIMARY KEY,
    user_id text REFERENCES users(user_id),
    stripe_id text UNIQUE,              -- Stores Polar subscription ID
    customer_id text,                   -- Stores Polar customer ID
    price_id text,                      -- Stores Polar product ID
    status text,                        -- active, canceled, etc.
    current_period_start bigint,        -- Unix timestamp
    current_period_end bigint,          -- Unix timestamp
    cancel_at_period_end boolean,
    interval text,                      -- month, year
    amount bigint,                      -- Amount in cents
    currency text,                      -- usd, eur, etc.
    metadata jsonb,                     -- Additional data
    created_at timestamp,
    updated_at timestamp
);
```

## Testing

### Sandbox Testing

1. Set `POLAR_SERVER=sandbox` in `.env.local`
2. Use sandbox credentials from Polar dashboard
3. Test checkout flow with test cards
4. Verify webhook events in Polar dashboard

### Test Cards

Polar provides test cards in the checkout interface when using sandbox mode.

### Webhook Testing

For local development:

1. Use ngrok or similar tunnel:
   ```bash
   ngrok http 3000
   ```

2. Update webhook URL in Polar dashboard:
   ```
   https://your-ngrok-url.ngrok.io/api/polar-webhook
   ```

3. Test webhook delivery from Polar dashboard

## Monitoring

### Webhook Events

All webhook events are logged in the `webhook_events` table:

```sql
SELECT * FROM webhook_events 
WHERE type = 'polar' 
ORDER BY created_at DESC 
LIMIT 10;
```

### Subscriptions

Monitor active subscriptions:

```sql
SELECT 
    s.id,
    s.user_id,
    s.status,
    s.interval,
    s.amount,
    to_timestamp(s.current_period_end) as expires_at
FROM subscriptions s
WHERE s.status = 'active'
ORDER BY s.created_at DESC;
```

## Error Handling

### Checkout Errors

- Invalid product ID → User sees error message
- Network error → User can retry
- Authentication error → User redirected to sign in

### Webhook Errors

- Invalid signature → 401 response, event logged
- Database error → 500 response, Polar will retry
- Unknown event type → Logged, 200 response

## Security

### Webhook Verification

All webhooks are verified using the signature:

```typescript
const isValid = polarService.verifyWebhookSignature(body, signature);
if (!isValid) {
  return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
}
```

### Access Control

- Checkout requires authentication
- Webhook endpoint is public but verified
- Product IDs are public (safe to expose)
- Access tokens are server-side only

## Troubleshooting

### Common Issues

1. **Checkout not working**
   - Check product IDs in environment variables
   - Verify access token is valid
   - Check browser console for errors

2. **Webhooks not received**
   - Verify webhook URL is publicly accessible
   - Check webhook secret matches dashboard
   - Review webhook logs in Polar dashboard

3. **Subscription not created**
   - Check webhook_events table for errors
   - Verify userId is in webhook metadata
   - Check database permissions

### Debug Mode

Enable debug logging:

```typescript
// In src/lib/polar.ts
console.log('Polar request:', params);
console.log('Polar response:', response);
```

## Resources

- [Polar Documentation](https://polar.sh/docs)
- [Polar API Reference](https://polar.sh/docs/api-reference)
- [Polar Next.js Guide](https://polar.sh/docs/integrate/sdk/adapters/nextjs)
- [Polar Dashboard](https://polar.sh/dashboard)

## Support

For issues with:
- **Polar platform**: Contact Polar support via dashboard
- **Integration code**: Check this documentation or contact dev team
- **Database issues**: Check Supabase logs and documentation

---

**Last Updated**: 2024
**Version**: 1.0.0
