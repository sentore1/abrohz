# Subscription Flow - Visual Diagrams

## 1. New Subscription Flow

```
┌─────────────┐
│    USER     │
│  (Visitor)  │
└──────┬──────┘
       │
       │ 1. Visits /pricing
       ▼
┌─────────────────────────┐
│   Pricing Page          │
│  ┌─────┐ ┌─────┐       │
│  │Basic│ │Prem │       │
│  │ $40 │ │ $99 │       │
│  └─────┘ └─────┘       │
└──────┬──────────────────┘
       │
       │ 2. Clicks "Get Started"
       ▼
┌─────────────────────────┐
│  Checkout Dialog        │
│  ┌──────────────────┐   │
│  │ Name: John Doe   │   │
│  │ Email: john@...  │   │
│  │ ○ Monthly        │   │
│  │ ○ Yearly         │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 3. Clicks "Continue to Checkout"
       ▼
┌─────────────────────────┐
│  POST /api/polar-       │
│       checkout          │
│                         │
│  Creates checkout       │
│  session with Polar     │
└──────┬──────────────────┘
       │
       │ 4. Redirects to Polar
       ▼
┌─────────────────────────┐
│   Polar Checkout        │
│   (External Site)       │
│  ┌──────────────────┐   │
│  │ Card Number      │   │
│  │ Expiry / CVC     │   │
│  │ [Pay $99]        │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 5. Payment processed
       ▼
┌─────────────────────────┐
│   Polar Webhook         │
│   Fires Event           │
│                         │
│  subscription.created   │
└──────┬──────────────────┘
       │
       │ 6. POST /api/polar-webhook
       ▼
┌─────────────────────────┐
│  Webhook Handler        │
│                         │
│  1. Verify signature    │
│  2. Parse event         │
│  3. Update database     │
└──────┬──────────────────┘
       │
       │ 7. Database updated
       ▼
┌─────────────────────────┐
│   Database              │
│  ┌──────────────────┐   │
│  │ subscriptions    │   │
│  │ ├─ user_id       │   │
│  │ ├─ plan_name:    │   │
│  │ │   "Premium"    │   │
│  │ └─ status:       │   │
│  │    "active"      │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 8. Redirect to success URL
       ▼
┌─────────────────────────┐
│   Dashboard             │
│                         │
│  ✅ Premium Active      │
│  ✅ Analytics Unlocked  │
│  ✅ Playground Unlocked │
└─────────────────────────┘
```

---

## 2. Cancellation Flow

```
┌─────────────┐
│    USER     │
│  (Premium)  │
└──────┬──────┘
       │
       │ 1. Opens Billing Dialog
       ▼
┌─────────────────────────┐
│  Billing Dialog         │
│  ┌──────────────────┐   │
│  │ Active: Premium  │   │
│  │ Expires: May 31  │   │
│  │                  │   │
│  │ [Cancel Sub]     │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 2. Clicks "Cancel Subscription"
       ▼
┌─────────────────────────┐
│  Confirmation Dialog    │
│  ┌──────────────────┐   │
│  │ Are you sure?    │   │
│  │                  │   │
│  │ You'll keep      │   │
│  │ access until     │   │
│  │ May 31, 2026     │   │
│  │                  │   │
│  │ [Yes] [No]       │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 3. Confirms cancellation
       ▼
┌─────────────────────────┐
│  POST /api/             │
│  subscription/cancel    │
└──────┬──────────────────┘
       │
       │ 4. Calls Polar API
       ▼
┌─────────────────────────┐
│  Polar API              │
│                         │
│  subscriptions.cancel() │
│                         │
│  Sets:                  │
│  cancel_at_period_end   │
│  = true                 │
└──────┬──────────────────┘
       │
       │ 5. Updates database
       ▼
┌─────────────────────────┐
│   Database              │
│  ┌──────────────────┐   │
│  │ subscriptions    │   │
│  │ ├─ status:       │   │
│  │ │   "active"     │   │
│  │ └─ cancel_at_    │   │
│  │    period_end:   │   │
│  │    true          │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 6. Shows confirmation
       ▼
┌─────────────────────────┐
│  Success Message        │
│  ┌──────────────────┐   │
│  │ ✅ Subscription  │   │
│  │ will cancel on   │   │
│  │ May 31, 2026     │   │
│  │                  │   │
│  │ [Reactivate]     │   │
│  └──────────────────┘   │
└─────────────────────────┘
       │
       │ ... Time passes ...
       │ May 31, 2026 arrives
       ▼
┌─────────────────────────┐
│   Polar Webhook         │
│                         │
│  subscription.canceled  │
└──────┬──────────────────┘
       │
       │ 7. Final cancellation
       ▼
┌─────────────────────────┐
│   Database              │
│  ┌──────────────────┐   │
│  │ subscriptions    │   │
│  │ ├─ status:       │   │
│  │ │   "canceled"   │   │
│  │ └─ canceled_at:  │   │
│  │    1234567890    │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 8. Access revoked
       ▼
┌─────────────────────────┐
│   Dashboard             │
│                         │
│  🔒 Analytics Locked    │
│  🔒 Playground Locked   │
│                         │
│  [Resubscribe]          │
└─────────────────────────┘
```

---

## 3. Plan Upgrade Flow

```
┌─────────────┐
│    USER     │
│   (Basic)   │
└──────┬──────┘
       │
       │ 1. Opens Billing Dialog
       ▼
┌─────────────────────────┐
│  Billing Dialog         │
│  ┌──────────────────┐   │
│  │ Active: Basic    │   │
│  │ $40/month        │   │
│  │                  │   │
│  │ [Upgrade Plan]   │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 2. Clicks "Upgrade Plan"
       ▼
┌─────────────────────────┐
│  Upgrade Options        │
│  ┌──────────────────┐   │
│  │ Premium - $99/mo │   │
│  │ [Select] ────────┼───┐
│  └──────────────────┘   │ │
│  ┌──────────────────┐   │ │
│  │ Enterprise       │   │ │
│  │ $6,000/mo        │   │ │
│  │ [Select]         │   │ │
│  └──────────────────┘   │ │
└─────────────────────────┘ │
                            │
       ┌────────────────────┘
       │ 3. Selects Premium
       ▼
┌─────────────────────────┐
│  Checkout Dialog        │
│  ┌──────────────────┐   │
│  │ Upgrade to       │   │
│  │ Premium          │   │
│  │                  │   │
│  │ Current: $40/mo  │   │
│  │ New: $99/mo      │   │
│  │                  │   │
│  │ [Confirm]        │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 4. Confirms upgrade
       ▼
┌─────────────────────────┐
│  POST /api/polar-       │
│       checkout          │
│                         │
│  metadata: {            │
│    isUpgrade: true,     │
│    previousPlan: Basic  │
│  }                      │
└──────┬──────────────────┘
       │
       │ 5. Polar processes
       ▼
┌─────────────────────────┐
│   Polar                 │
│                         │
│  1. Cancels old sub     │
│  2. Creates new sub     │
│  3. Prorates payment    │
└──────┬──────────────────┘
       │
       │ 6. Webhook fires
       ▼
┌─────────────────────────┐
│   Webhook Handler       │
│                         │
│  subscription.updated   │
└──────┬──────────────────┘
       │
       │ 7. Database updated
       ▼
┌─────────────────────────┐
│   Database              │
│  ┌──────────────────┐   │
│  │ subscriptions    │   │
│  │ ├─ plan_name:    │   │
│  │ │   "Premium"    │   │
│  │ └─ amount: 9900  │   │
│  └──────────────────┘   │
│  ┌──────────────────┐   │
│  │ subscription_    │   │
│  │ changes          │   │
│  │ ├─ change_type:  │   │
│  │ │   "upgraded"   │   │
│  │ ├─ old_plan:     │   │
│  │ │   "Basic"      │   │
│  │ └─ new_plan:     │   │
│  │    "Premium"     │   │
│  └──────────────────┘   │
└──────┬──────────────────┘
       │
       │ 8. Features unlocked
       ▼
┌─────────────────────────┐
│   Dashboard             │
│                         │
│  ✅ Analytics Unlocked  │
│  ✅ Playground Unlocked │
│  🔒 Experiments Locked  │
│     (Enterprise only)   │
└─────────────────────────┘
```

---

## 4. Feature Access Decision Tree

```
                    ┌─────────────┐
                    │    USER     │
                    │   LOGGED    │
                    │     IN      │
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │   Query     │
                    │ Supabase    │
                    │ for active  │
                    │subscription │
                    └──────┬──────┘
                           │
              ┌────────────┴────────────┐
              │                         │
              ▼                         ▼
       ┌─────────────┐          ┌─────────────┐
       │ Subscription│          │     No      │
       │   Found     │          │Subscription │
       └──────┬──────┘          └──────┬──────┘
              │                        │
              │                        ▼
              │                 ┌─────────────┐
              │                 │  Show all   │
              │                 │  features   │
              │                 │  as LOCKED  │
              │                 │     🔒      │
              │                 └─────────────┘
              │
              ▼
       ┌─────────────┐
       │ Check       │
       │ plan_name   │
       └──────┬──────┘
              │
    ┌─────────┼─────────┐
    │         │         │
    ▼         ▼         ▼
┌───────┐ ┌────────┐ ┌──────────┐
│ Basic │ │Premium │ │Enterprise│
└───┬───┘ └────┬───┘ └────┬─────┘
    │          │          │
    │          │          │
    ▼          ▼          ▼
┌───────┐  ┌────────┐  ┌──────────┐
│Unlock:│  │Unlock: │  │Unlock:   │
│       │  │        │  │          │
│✅ Dash│  │✅ Dash │  │✅ Dash   │
│✅ Res │  │✅ Res  │  │✅ Res    │
│✅ Map │  │✅ Map  │  │✅ Map    │
│✅ Set │  │✅ Set  │  │✅ Set    │
│       │  │✅ Anal │  │✅ Anal   │
│🔒 Anal│  │✅ Play │  │✅ Play   │
│🔒 Play│  │        │  │✅ Exp    │
│🔒 Exp │  │🔒 Exp  │  │✅ Comp   │
│🔒 Comp│  │🔒 Comp │  │✅ Temp   │
│🔒 Temp│  │🔒 Temp │  │          │
└───────┘  └────────┘  └──────────┘
```

---

## 5. Webhook Event Flow

```
┌─────────────────────────┐
│   Polar.sh              │
│   (External)            │
└──────┬──────────────────┘
       │
       │ Event occurs:
       │ - subscription.created
       │ - subscription.updated
       │ - subscription.canceled
       │
       ▼
┌─────────────────────────┐
│  POST /api/polar-       │
│       webhook           │
│                         │
│  Headers:               │
│  - polar-signature      │
│                         │
│  Body:                  │
│  - type                 │
│  - data                 │
└──────┬──────────────────┘
       │
       │ 1. Verify signature
       ▼
┌─────────────────────────┐
│  Signature Check        │
│                         │
│  const isValid =        │
│    verifySignature()    │
└──────┬──────────────────┘
       │
       ├─ Invalid ──────────┐
       │                    ▼
       │             ┌─────────────┐
       │             │ Return 401  │
       │             │ Unauthorized│
       │             └─────────────┘
       │
       ├─ Valid
       ▼
┌─────────────────────────┐
│  Parse Event Type       │
└──────┬──────────────────┘
       │
       ├─────────────┬─────────────┬──────────────┐
       │             │             │              │
       ▼             ▼             ▼              ▼
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│ created  │  │ updated  │  │ canceled │  │past_due  │
└────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘
     │             │             │             │
     ▼             ▼             ▼             ▼
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│ INSERT   │  │ UPDATE   │  │ UPDATE   │  │ UPDATE   │
│ new sub  │  │ existing │  │ status   │  │ status   │
│          │  │ sub      │  │ canceled │  │ past_due │
└────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘
     │             │             │             │
     └─────────────┴─────────────┴─────────────┘
                   │
                   ▼
         ┌─────────────────┐
         │ Log to          │
         │ subscription_   │
         │ changes table   │
         └────────┬────────┘
                  │
                  ▼
         ┌─────────────────┐
         │ Return 200 OK   │
         └─────────────────┘
```

---

## 6. Complete System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                     FRONTEND (Next.js)                    │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐         │
│  │  Pricing   │  │  Billing   │  │ Dashboard  │         │
│  │   Page     │  │  Dialog    │  │  Features  │         │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘         │
│        │               │               │                 │
└────────┼───────────────┼───────────────┼─────────────────┘
         │               │               │
         │               │               │ Check access
         │               │               │
         ▼               ▼               ▼
┌──────────────────────────────────────────────────────────┐
│                    API ROUTES (Next.js)                   │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  /api/polar-checkout     /api/subscription/*             │
│  /api/polar-webhook      /api/subscription/cancel        │
│                          /api/subscription/status         │
│                                                           │
└────────┬─────────────────────────┬────────────────────────┘
         │                         │
         │                         │
         ▼                         ▼
┌─────────────────┐       ┌─────────────────┐
│   Polar.sh      │       │   Supabase      │
│   (External)    │       │   (Database)    │
├─────────────────┤       ├─────────────────┤
│                 │       │                 │
│ - Checkout      │       │ - users         │
│ - Subscriptions │       │ - subscriptions │
│ - Webhooks      │       │ - subscription_ │
│ - Products      │       │   changes       │
│                 │       │                 │
└────────┬────────┘       └────────┬────────┘
         │                         │
         │  Webhook events         │  Query/Update
         │                         │
         └────────────┬────────────┘
                      │
                      ▼
              ┌───────────────┐
              │  Feature      │
              │  Access       │
              │  Control      │
              └───────────────┘
```

---

## Summary

This visual guide shows:

1. **New Subscription**: User → Checkout → Payment → Webhook → Access
2. **Cancellation**: User → Cancel → Period End → Access Revoked
3. **Upgrade**: User → Select Plan → Payment → Instant Access
4. **Feature Access**: Database → Plan Check → Lock/Unlock Features
5. **Webhooks**: Polar → Verify → Process → Database → Done

All flows are automated and work seamlessly with Polar.sh integration!
