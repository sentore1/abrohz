# Polar.sh Integration Architecture

Visual guide to understanding how the Polar.sh integration works in your 4DNA application.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           User Browser                               │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐       │
│  │  Pricing Page  │  │ Checkout Dialog│  │  Success Page  │       │
│  └────────┬───────┘  └────────┬───────┘  └────────┬───────┘       │
└───────────┼──────────────────┼──────────────────┼─────────────────┘
            │                   │                   │
            │ 1. Select Plan    │ 2. Create        │ 5. Redirect
            │                   │    Checkout      │    Back
            ▼                   ▼                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        Next.js Application                           │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                      API Routes                               │  │
│  │  ┌────────────────────┐      ┌────────────────────┐         │  │
│  │  │ /api/polar-checkout│      │ /api/polar-webhook │         │  │
│  │  │                    │      │                    │         │  │
│  │  │ • Validate user    │      │ • Verify signature │         │  │
│  │  │ • Create session   │      │ • Parse events     │         │  │
│  │  │ • Return URL       │      │ • Update database  │         │  │
│  │  └─────────┬──────────┘      └─────────┬──────────┘         │  │
│  └────────────┼─────────────────────────┼────────────────────────┘  │
│               │                          │                           │
│  ┌────────────┼──────────────────────────┼────────────────────────┐ │
│  │            │    Polar Service         │                        │ │
│  │  ┌─────────▼──────────────────────────▼──────────┐            │ │
│  │  │           src/lib/polar.ts                     │            │ │
│  │  │                                                 │            │ │
│  │  │  • createCheckoutSession()                     │            │ │
│  │  │  • getCustomerSubscriptions()                  │            │ │
│  │  │  • cancelSubscription()                        │            │ │
│  │  │  • verifyWebhookSignature()                    │            │ │
│  │  └─────────┬──────────────────────────┬──────────┘            │ │
│  └────────────┼──────────────────────────┼────────────────────────┘ │
└───────────────┼──────────────────────────┼──────────────────────────┘
                │ 3. API Call              │ 4. Webhook
                ▼                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          Polar.sh API                                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  • Checkout Sessions    • Subscriptions                      │  │
│  │  • Customer Management  • Payment Processing                 │  │
│  │  • Webhook Events       • Product Management                 │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                │ 6. Store Data
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         Supabase Database                            │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  subscriptions table          webhook_events table           │  │
│  │  • user_id                    • event_type                   │  │
│  │  • stripe_id (Polar ID)       • type (polar)                 │  │
│  │  • status                     • data (JSON)                  │  │
│  │  • current_period_end         • created_at                   │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

## Checkout Flow Sequence

```
User                Browser              Next.js API          Polar.sh           Database
 │                     │                     │                    │                 │
 │ 1. Click "Select   │                     │                    │                 │
 │    Plan"           │                     │                    │                 │
 ├───────────────────>│                     │                    │                 │
 │                     │                     │                    │                 │
 │                     │ 2. Open Checkout   │                    │                 │
 │                     │    Dialog          │                    │                 │
 │<────────────────────┤                     │                    │                 │
 │                     │                     │                    │                 │
 │ 3. Enter Details   │                     │                    │                 │
 │    & Submit        │                     │                    │                 │
 ├───────────────────>│                     │                    │                 │
 │                     │                     │                    │                 │
 │                     │ 4. POST /api/      │                    │                 │
 │                     │    polar-checkout  │                    │                 │
 │                     ├────────────────────>│                    │                 │
 │                     │                     │                    │                 │
 │                     │                     │ 5. Validate User  │                 │
 │                     │                     │    & Product      │                 │
 │                     │                     │                    │                 │
 │                     │                     │ 6. Create Session │                 │
 │                     │                     ├───────────────────>│                 │
 │                     │                     │                    │                 │
 │                     │                     │ 7. Session URL    │                 │
 │                     │                     │<───────────────────┤                 │
 │                     │                     │                    │                 │
 │                     │ 8. Return URL      │                    │                 │
 │                     │<────────────────────┤                    │                 │
 │                     │                     │                    │                 │
 │ 9. Redirect to     │                     │                    │                 │
 │    Polar Checkout  │                     │                    │                 │
 │<────────────────────┤                     │                    │                 │
 │                     │                     │                    │                 │
 │ 10. Complete       │                     │                    │                 │
 │     Payment        │                     │                    │                 │
 ├────────────────────────────────────────────────────────────────>│                 │
 │                     │                     │                    │                 │
 │                     │                     │ 11. Webhook Event │                 │
 │                     │                     │    (subscription.  │                 │
 │                     │                     │     active)        │                 │
 │                     │                     │<───────────────────┤                 │
 │                     │                     │                    │                 │
 │                     │                     │ 12. Verify        │                 │
 │                     │                     │     Signature     │                 │
 │                     │                     │                    │                 │
 │                     │                     │ 13. Create        │                 │
 │                     │                     │     Subscription  │                 │
 │                     │                     ├────────────────────────────────────>│
 │                     │                     │                    │                 │
 │                     │                     │ 14. Confirm       │                 │
 │                     │                     │<────────────────────────────────────┤
 │                     │                     │                    │                 │
 │                     │                     │ 15. Return 200 OK │                 │
 │                     │                     ├───────────────────>│                 │
 │                     │                     │                    │                 │
 │ 16. Redirect to    │                     │                    │                 │
 │     Success Page   │                     │                    │                 │
 │<────────────────────────────────────────────────────────────────┤                 │
 │                     │                     │                    │                 │
 │ 17. Show Success   │                     │                    │                 │
 │<────────────────────┤                     │                    │                 │
 │                     │                     │                    │                 │
 │ 18. Auto Redirect  │                     │                    │                 │
 │     to Dashboard   │                     │                    │                 │
 │<────────────────────┤                     │                    │                 │
```

## Component Interaction

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend Layer                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐ │
│  │ PricingCard  │      │   Checkout   │      │   Billing    │ │
│  │              │      │    Dialog    │      │   Dialog     │ │
│  │ • Display    │─────>│ • Collect    │      │ • Show       │ │
│  │   plans      │      │   details    │      │   status     │ │
│  │ • Trigger    │      │ • Submit     │      │ • Manage     │ │
│  │   checkout   │      │   checkout   │      │   plan       │ │
│  └──────────────┘      └──────┬───────┘      └──────────────┘ │
│                                │                                │
└────────────────────────────────┼────────────────────────────────┘
                                 │
                                 │ HTTP POST
                                 │
┌────────────────────────────────┼────────────────────────────────┐
│                        API Layer                                 │
├────────────────────────────────┼────────────────────────────────┤
│                                ▼                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │         /api/polar-checkout/route.ts                    │   │
│  │                                                          │   │
│  │  1. Validate request                                    │   │
│  │  2. Check authentication                                │   │
│  │  3. Call PolarService.createCheckoutSession()           │   │
│  │  4. Return checkout URL                                 │   │
│  └─────────────────────┬───────────────────────────────────┘   │
│                        │                                         │
│                        │ Uses                                    │
│                        ▼                                         │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │         src/lib/polar.ts (PolarService)                 │   │
│  │                                                          │   │
│  │  • Polar SDK wrapper                                    │   │
│  │  • Type-safe methods                                    │   │
│  │  • Error handling                                       │   │
│  │  • Configuration management                             │   │
│  └─────────────────────┬───────────────────────────────────┘   │
│                        │                                         │
└────────────────────────┼─────────────────────────────────────────┘
                         │
                         │ SDK Call
                         │
┌────────────────────────┼─────────────────────────────────────────┐
│                External Services                                 │
├────────────────────────┼─────────────────────────────────────────┤
│                        ▼                                         │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                  Polar.sh API                           │   │
│  │                                                          │   │
│  │  • Process checkout                                     │   │
│  │  • Handle payment                                       │   │
│  │  • Send webhooks                                        │   │
│  │  • Manage subscriptions                                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Webhook Event Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                         Polar.sh                                 │
│                                                                  │
│  Event Occurs:                                                  │
│  • Payment completed                                            │
│  • Subscription created                                         │
│  • Subscription updated                                         │
│  • Subscription canceled                                        │
│                                                                  │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ HTTP POST with signature
                         │
┌────────────────────────▼────────────────────────────────────────┐
│              /api/polar-webhook/route.ts                        │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 1. Receive webhook                                       │  │
│  │    • Get signature from header                           │  │
│  │    • Get payload from body                               │  │
│  └──────────────────────┬───────────────────────────────────┘  │
│                         │                                        │
│  ┌──────────────────────▼───────────────────────────────────┐  │
│  │ 2. Verify signature                                      │  │
│  │    • Call polarService.verifyWebhookSignature()          │  │
│  │    • Return 401 if invalid                               │  │
│  └──────────────────────┬───────────────────────────────────┘  │
│                         │                                        │
│  ┌──────────────────────▼───────────────────────────────────┐  │
│  │ 3. Parse event                                           │  │
│  │    • Extract event type                                  │  │
│  │    • Extract event data                                  │  │
│  └──────────────────────┬───────────────────────────────────┘  │
│                         │                                        │
│  ┌──────────────────────▼───────────────────────────────────┐  │
│  │ 4. Log event                                             │  │
│  │    • Insert into webhook_events table                    │  │
│  └──────────────────────┬───────────────────────────────────┘  │
│                         │                                        │
│  ┌──────────────────────▼───────────────────────────────────┐  │
│  │ 5. Route to handler                                      │  │
│  │    • subscription.active → handleSubscriptionActive()    │  │
│  │    • subscription.updated → handleSubscriptionUpdated()  │  │
│  │    • subscription.canceled → handleSubscriptionCanceled()│  │
│  │    • order.created → handleOrderCreated()                │  │
│  └──────────────────────┬───────────────────────────────────┘  │
│                         │                                        │
│  ┌──────────────────────▼───────────────────────────────────┐  │
│  │ 6. Update database                                       │  │
│  │    • Create/update subscription record                   │  │
│  │    • Update user access                                  │  │
│  └──────────────────────┬───────────────────────────────────┘  │
│                         │                                        │
│  ┌──────────────────────▼───────────────────────────────────┐  │
│  │ 7. Return response                                       │  │
│  │    • Return 200 OK to Polar                              │  │
│  │    • Polar marks webhook as delivered                    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      User Data Flow                              │
└─────────────────────────────────────────────────────────────────┘

User Input                    Processing                  Storage
───────────                   ──────────                  ───────

┌──────────┐                 ┌──────────┐               ┌──────────┐
│  Email   │────────────────>│ Validate │──────────────>│ Customer │
│  Name    │                 │  Format  │               │  Record  │
└──────────┘                 └──────────┘               └──────────┘
                                   │
                                   │
┌──────────┐                 ┌─────▼────┐               ┌──────────┐
│  Plan    │────────────────>│  Lookup  │──────────────>│ Product  │
│Selection │                 │ Product  │               │   ID     │
└──────────┘                 └──────────┘               └──────────┘
                                   │
                                   │
┌──────────┐                 ┌─────▼────┐               ┌──────────┐
│ Payment  │────────────────>│ Process  │──────────────>│Subscription│
│  Info    │                 │ Payment  │               │  Record  │
└──────────┘                 └──────────┘               └──────────┘
```

## Environment Configuration Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                  Environment Variables                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  .env.local                                                     │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ POLAR_ACCESS_TOKEN=polar_oat_xxxxx                     │    │
│  │ POLAR_ORGANIZATION_ID=org_xxxxx                        │    │
│  │ POLAR_WEBHOOK_SECRET=polar_wh_xxxxx                    │    │
│  │ POLAR_SERVER=sandbox                                   │    │
│  │                                                         │    │
│  │ NEXT_PUBLIC_POLAR_PRODUCT_BASIC=prod_xxxxx            │    │
│  │ NEXT_PUBLIC_POLAR_PRODUCT_PREMIUM=prod_xxxxx          │    │
│  │ NEXT_PUBLIC_POLAR_PRODUCT_FAMILY=prod_xxxxx           │    │
│  │ NEXT_PUBLIC_POLAR_PRODUCT_ENTERPRISE=prod_xxxxx       │    │
│  └────────────────────────────────────────────────────────┘    │
│                          │                                       │
│                          │ Loaded at runtime                     │
│                          ▼                                       │
│  ┌────────────────────────────────────────────────────────┐    │
│  │              Application Configuration                  │    │
│  │                                                         │    │
│  │  Server-side:                                          │    │
│  │  • PolarService uses POLAR_ACCESS_TOKEN               │    │
│  │  • Webhook handler uses POLAR_WEBHOOK_SECRET          │    │
│  │                                                         │    │
│  │  Client-side:                                          │    │
│  │  • CheckoutDialog uses NEXT_PUBLIC_POLAR_PRODUCT_*    │    │
│  └────────────────────────────────────────────────────────┘    │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Error Handling Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      Error Scenarios                             │
└─────────────────────────────────────────────────────────────────┘

Checkout Error                  Webhook Error              Database Error
──────────────                  ─────────────              ──────────────

Invalid Product ID              Invalid Signature          Connection Failed
       │                               │                          │
       ▼                               ▼                          ▼
Show Error Message              Return 401                 Retry Logic
       │                               │                          │
       ▼                               ▼                          ▼
User Can Retry                  Polar Retries              Log Error
       │                               │                          │
       ▼                               ▼                          ▼
Log to Console                  Alert Admin                Alert Admin


Network Error                   Payment Failed             User Not Found
─────────────                   ──────────────             ──────────────

Timeout/Offline                 Card Declined              Invalid User ID
       │                               │                          │
       ▼                               ▼                          ▼
Show Retry Button               Polar Notifies User        Log Warning
       │                               │                          │
       ▼                               ▼                          ▼
Exponential Backoff             User Updates Card          Skip Processing
       │                               │                          │
       ▼                               ▼                          ▼
Success or Give Up              Retry Payment              Return 200 OK
```

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Security Layers                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Layer 1: Authentication                                        │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ • Supabase Auth for user authentication                │    │
│  │ • JWT tokens for API requests                          │    │
│  │ • Session management                                   │    │
│  └────────────────────────────────────────────────────────┘    │
│                          │                                       │
│  Layer 2: Authorization                                         │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ • User can only checkout for themselves                │    │
│  │ • User can only view their own subscriptions           │    │
│  │ • Admin endpoints protected                            │    │
│  └────────────────────────────────────────────────────────┘    │
│                          │                                       │
│  Layer 3: API Security                                          │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ • HTTPS only                                           │    │
│  │ • Rate limiting                                        │    │
│  │ • Input validation                                     │    │
│  │ • CORS configuration                                   │    │
│  └────────────────────────────────────────────────────────┘    │
│                          │                                       │
│  Layer 4: Webhook Security                                      │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ • Signature verification                               │    │
│  │ • Replay attack prevention                             │    │
│  │ • IP whitelisting (optional)                           │    │
│  └────────────────────────────────────────────────────────┘    │
│                          │                                       │
│  Layer 5: Data Security                                         │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ • Encrypted at rest (Supabase)                         │    │
│  │ • Encrypted in transit (HTTPS)                         │    │
│  │ • PCI compliance (Polar)                               │    │
│  │ • No sensitive data in logs                            │    │
│  └────────────────────────────────────────────────────────┘    │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Production Deployment                         │
└─────────────────────────────────────────────────────────────────┘

Development              Staging                Production
───────────              ───────                ──────────

┌──────────┐            ┌──────────┐          ┌──────────┐
│ Sandbox  │            │ Sandbox  │          │Production│
│  Mode    │            │  Mode    │          │   Mode   │
└────┬─────┘            └────┬─────┘          └────┬─────┘
     │                       │                      │
     │ Test Cards            │ Test Cards           │ Real Cards
     │                       │                      │
┌────▼─────┐            ┌────▼─────┐          ┌────▼─────┐
│ ngrok    │            │ Staging  │          │Production│
│ Webhook  │            │ Webhook  │          │ Webhook  │
└────┬─────┘            └────┬─────┘          └────┬─────┘
     │                       │                      │
     │ Local DB              │ Staging DB           │ Production DB
     │                       │                      │
┌────▼─────┐            ┌────▼─────┐          ┌────▼─────┐
│ Supabase │            │ Supabase │          │ Supabase │
│  Local   │            │ Staging  │          │   Prod   │
└──────────┘            └──────────┘          └──────────┘
```

---

**Last Updated**: 2024
**Version**: 1.0.0

For more details, see:
- [POLAR_README.md](./POLAR_README.md) - Technical documentation
- [POLAR_MIGRATION_GUIDE.md](./POLAR_MIGRATION_GUIDE.md) - Migration guide
- [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md) - Overview
