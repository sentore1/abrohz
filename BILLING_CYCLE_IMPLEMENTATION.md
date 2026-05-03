# Billing Cycle Toggle Implementation

## Overview
The pricing page now supports both monthly and yearly billing cycles with a toggle switch. Users can switch between billing options and see updated pricing in real-time.

## How It Works

### 1. Pricing Page Toggle
**File**: `src/app/pricing/pricing-client.tsx`

- Toggle switch at the top of the pricing page
- "Monthly" and "Yearly" options
- Shows "Save 17%" badge on yearly option
- State managed with `useState` hook
- Passes selected cycle to all pricing cards

### 2. Pricing Card Updates
**File**: `src/components/pricing-card.tsx`

- Receives `billingCycle` prop from parent
- Calculates display price based on cycle:
  - Monthly: Shows monthly price
  - Yearly: Shows yearly price (monthly × 10) with monthly equivalent
- Passes cycle to CheckoutDialog as `defaultCycle`

### 3. Checkout Dialog
**File**: `src/components/checkout-dialog.tsx`

**New Features**:
- Accepts `defaultCycle` prop (defaults to 'month')
- Internal billing cycle toggle inside the dialog
- User can change cycle even after opening dialog
- Dynamic pricing display:
  - Monthly: "$40/month - Billed monthly"
  - Yearly: "$400/year - $33/month - Billed annually"
- Sends selected cycle to checkout API

### 4. Checkout API
**File**: `src/app/api/polar-checkout/route.ts`

- Receives `billingCycle` parameter
- Stores in metadata for Polar webhook processing
- Metadata includes: userId, planName, billingCycle, source

## User Flow

1. **User visits pricing page** → Sees monthly pricing by default
2. **User toggles to yearly** → All cards update to show yearly pricing
3. **User clicks "Select Plan"** → Dialog opens with yearly cycle pre-selected
4. **User can toggle inside dialog** → Pricing updates in real-time
5. **User clicks "Continue to Checkout"** → Redirected to Polar with correct cycle
6. **Polar processes payment** → Webhook receives billingCycle in metadata

## Pricing Calculation

### Monthly Pricing
- Direct from Polar API or fallback
- Example: $40/month

### Yearly Pricing
- Formula: `monthlyPrice × 10` (17% discount)
- Example: $40/month → $400/year
- Monthly equivalent: $400 ÷ 12 = $33/month

## Technical Details

### Type Safety
```typescript
type BillingCycle = 'month' | 'year';
```

### Props Flow
```
PricingClient (monthly/yearly)
  ↓
PricingCard (monthly/yearly → month/year)
  ↓
CheckoutDialog (month/year)
  ↓
Polar Checkout API (month/year)
```

### State Management
- Page-level: Toggle state in `pricing-client.tsx`
- Card-level: Receives as prop, no local state
- Dialog-level: Local state initialized from `defaultCycle` prop

## Polar Integration

### Product Setup Required
In Polar dashboard, you need to create:
1. Monthly products for each plan
2. Yearly products for each plan (with 17% discount)

### Environment Variables
```env
NEXT_PUBLIC_POLAR_PRODUCT_BASIC=prod_xxx_monthly
NEXT_PUBLIC_POLAR_PRODUCT_BASIC_YEARLY=prod_xxx_yearly
NEXT_PUBLIC_POLAR_PRODUCT_PREMIUM=prod_xxx_monthly
NEXT_PUBLIC_POLAR_PRODUCT_PREMIUM_YEARLY=prod_xxx_yearly
```

### Webhook Handling
The `billingCycle` is stored in checkout metadata and will be available in webhook events for subscription tracking.

## Testing Checklist

- [ ] Toggle switch changes pricing on all cards
- [ ] Yearly shows monthly equivalent correctly
- [ ] Dialog opens with correct cycle pre-selected
- [ ] Can change cycle inside dialog
- [ ] Pricing updates when toggling in dialog
- [ ] Checkout redirects to correct Polar product
- [ ] Webhook receives correct billingCycle in metadata

## Future Enhancements

1. **Polar Product Mapping**: Update `polar-pricing.ts` to fetch both monthly and yearly products
2. **Dynamic Discount**: Make the 17% discount configurable
3. **Annual Savings Badge**: Show "Save $XX/year" on yearly option
4. **Promo Codes**: Add support for promotional pricing
5. **Currency Support**: Add multi-currency support

## Files Modified

1. `src/components/checkout-dialog.tsx` - Added billing cycle toggle and state
2. `src/components/pricing-card.tsx` - Fixed cycle prop mapping
3. `src/app/api/polar-checkout/route.ts` - Added billingCycle to metadata

## Notes

- The 17% discount (10 months for 12) is hardcoded
- Polar products must be configured separately for monthly/yearly
- The toggle state is not persisted (resets on page refresh)
- All prices are in USD
