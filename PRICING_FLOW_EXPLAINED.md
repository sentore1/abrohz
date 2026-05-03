# 💰 How Pricing Pulls from Polar - Complete Explanation

## 🔄 The Automatic Flow

```
User visits /pricing
        ↓
Next.js calls Pricing() function
        ↓
Calls: polarPricingService.getPricingPlans()
        ↓
Check cache (5 minutes old?)
        ↓
If cache fresh → Return cached pricing
If cache old → Fetch from Polar API
        ↓
Polar API returns products with:
  - Product names
  - Monthly prices
  - Yearly prices
  - Benefits (features)
  - Metadata (popular flag)
        ↓
Convert Polar products to pricing plans
        ↓
Return plans array
        ↓
Render 3 pricing cards
        ↓
User sees pricing!
```

---

## 📝 Step-by-Step Code Flow

### Step 1: User Visits Pricing Page

**File:** `src/app/pricing/page.tsx`

```typescript
export default async function Pricing() {
  // This runs on the SERVER when page loads
  const plans = await polarPricingService.getPricingPlans();
  
  // Plans now contains pricing from Polar
  return (
    <div>
      {plans.map((item) => (
        <PricingCard key={item.id} item={item} />
      ))}
    </div>
  );
}
```

**What happens:**
- Next.js server-side renders this page
- Calls `getPricingPlans()` automatically
- Gets pricing data
- Renders HTML with pricing
- Sends to user's browser

---

### Step 2: Get Pricing Plans

**File:** `src/lib/polar-pricing.ts`

```typescript
async getPricingPlans(): Promise<PricingPlan[]> {
  try {
    // 1. Check if Polar is configured
    if (!this.client) {
      console.log("Using fallback pricing (Polar not configured)");
      return FALLBACK_PRICING;
    }

    // 2. Fetch products from Polar (with caching)
    const products = await this.fetchPolarProducts();
    
    // 3. If no products, use fallback
    if (!products || products.length === 0) {
      console.log("No products found, using fallback pricing");
      return FALLBACK_PRICING;
    }

    // 4. Convert Polar products to pricing plans
    return this.convertToPricingPlans(products);
  } catch (error) {
    console.error("Error getting pricing plans, using fallback:", error);
    return FALLBACK_PRICING;
  }
}
```

**What happens:**
- Checks if Polar credentials exist
- If yes → Fetch from Polar
- If no → Use fallback pricing
- If error → Use fallback pricing

---

### Step 3: Fetch from Polar API

**File:** `src/lib/polar-pricing.ts`

```typescript
private async fetchPolarProducts(): Promise<PolarProduct[]> {
  // 1. Check cache first
  const now = Date.now();
  if (this.cache.products && now - this.cache.timestamp < this.CACHE_DURATION) {
    console.log("Using cached pricing");
    return this.cache.products;
  }

  // 2. Fetch from Polar API
  try {
    const response = await this.client.products.list({
      organizationId: this.organizationId,
      isArchived: false,
    });

    const products = response.result?.items || [];
    
    // 3. Update cache
    this.cache.products = products;
    this.cache.timestamp = now;

    console.log(`Fetched ${products.length} products from Polar`);
    return products;
  } catch (error) {
    console.error("Error fetching Polar products:", error);
    throw error;
  }
}
```

**What happens:**
- Checks if cache is fresh (< 5 minutes old)
- If fresh → Return cached data (fast!)
- If old → Call Polar API
- Store in cache for next 5 minutes
- Return products

---

### Step 4: Convert Polar Products to Pricing Plans

**File:** `src/lib/polar-pricing.ts`

```typescript
private convertToPricingPlans(products: PolarProduct[]): PricingPlan[] {
  return products.map((product, index) => {
    // 1. Find monthly price
    const monthlyPrice = product.prices.find(
      (p) => p.recurring_interval === "month"
    );
    
    // 2. Find yearly price
    const yearlyPrice = product.prices.find(
      (p) => p.recurring_interval === "year"
    );

    // 3. Extract features from benefits
    const features = product.benefits.map((b) => b.description);

    // 4. Create pricing plan object
    return {
      id: product.id,
      name: product.name,
      description: product.description || "",
      monthlyPrice: monthlyPrice ? monthlyPrice.amount / 100 : 0,
      yearlyPrice: yearlyPrice ? yearlyPrice.amount / 100 : 0,
      features,
      popular: product.metadata?.popular === "true" || index === 1,
      polarProductId: product.id,
    };
  });
}
```

**What happens:**
- Takes Polar products
- Extracts monthly price
- Extracts yearly price
- Converts benefits to features array
- Checks if marked as popular
- Returns clean pricing plan object

---

## 🎯 Example: What Polar Returns

### Polar API Response:

```json
{
  "items": [
    {
      "id": "prod_basic_123",
      "name": "Basic",
      "description": "Perfect for getting started",
      "prices": [
        {
          "id": "price_monthly_123",
          "amount": 4000,  // $40.00 in cents
          "currency": "usd",
          "recurring_interval": "month"
        },
        {
          "id": "price_yearly_123",
          "amount": 40000,  // $400.00 in cents
          "currency": "usd",
          "recurring_interval": "year"
        }
      ],
      "benefits": [
        { "id": "ben_1", "description": "Dashboard" },
        { "id": "ben_2", "description": "DNA Results" },
        { "id": "ben_3", "description": "Genetic Map" }
      ],
      "metadata": {
        "popular": "false"
      }
    },
    {
      "id": "prod_premium_456",
      "name": "Premium",
      "description": "Most comprehensive analysis",
      "prices": [
        {
          "id": "price_monthly_456",
          "amount": 9900,  // $99.00 in cents
          "currency": "usd",
          "recurring_interval": "month"
        },
        {
          "id": "price_yearly_456",
          "amount": 99000,  // $990.00 in cents
          "currency": "usd",
          "recurring_interval": "year"
        }
      ],
      "benefits": [
        { "id": "ben_4", "description": "All Basic Features" },
        { "id": "ben_5", "description": "Playground" },
        { "id": "ben_6", "description": "Analytics" },
        { "id": "ben_7", "description": "Fitness" }
      ],
      "metadata": {
        "popular": "true"
      }
    }
  ]
}
```

### Converted to Pricing Plans:

```typescript
[
  {
    id: "prod_basic_123",
    name: "Basic",
    description: "Perfect for getting started",
    monthlyPrice: 40,
    yearlyPrice: 400,
    features: ["Dashboard", "DNA Results", "Genetic Map"],
    popular: false,
    polarProductId: "prod_basic_123"
  },
  {
    id: "prod_premium_456",
    name: "Premium",
    description: "Most comprehensive analysis",
    monthlyPrice: 99,
    yearlyPrice: 990,
    features: ["All Basic Features", "Playground", "Analytics", "Fitness"],
    popular: true,
    polarProductId: "prod_premium_456"
  }
]
```

---

## ⚙️ Configuration Required

### In `.env.local`:

```env
POLAR_ACCESS_TOKEN=polar_oat_xxxxx
POLAR_ORGANIZATION_ID=org_xxxxx
POLAR_SERVER=sandbox  # or production
```

### In Polar Dashboard:

1. **Create Products**
   - Go to https://polar.sh
   - Navigate to Products
   - Click "Create Product"

2. **Add Pricing**
   - Add monthly price (e.g., $40)
   - Add yearly price (e.g., $400)

3. **Add Benefits** (These become features!)
   - Click "Add Benefit"
   - Enter description: "Dashboard"
   - Add more benefits
   - Each benefit = one feature on pricing page

4. **Set Metadata** (Optional)
   - Add custom field: `popular`
   - Set value: `true` or `false`
   - This marks plan as "POPULAR"

---

## 🔄 Caching Strategy

### Why Cache?

- **Fast**: Don't call Polar API every time
- **Reliable**: Works if Polar is slow
- **Cost-effective**: Fewer API calls

### How It Works:

```typescript
// Cache configuration
private CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Cache storage
private cache = {
  products: null,
  timestamp: 0,
};

// Check cache
const now = Date.now();
if (this.cache.products && now - this.cache.timestamp < this.CACHE_DURATION) {
  return this.cache.products; // Use cached data
}

// Fetch fresh data
const products = await this.client.products.list(...);

// Update cache
this.cache.products = products;
this.cache.timestamp = now;
```

### Cache Behavior:

| Time | Action |
|------|--------|
| 0:00 | User visits → Fetch from Polar → Cache for 5 min |
| 0:30 | User visits → Use cache (fast!) |
| 2:00 | User visits → Use cache (fast!) |
| 5:01 | User visits → Cache expired → Fetch from Polar |
| 5:30 | User visits → Use new cache (fast!) |

---

## 🛡️ Fallback Pricing

### When Fallback is Used:

1. **Polar not configured**
   - No `POLAR_ACCESS_TOKEN` in .env
   - No `POLAR_ORGANIZATION_ID` in .env

2. **Polar API fails**
   - Network error
   - API timeout
   - Invalid credentials

3. **No products found**
   - Organization has no products
   - All products archived

### Fallback Pricing:

```typescript
const FALLBACK_PRICING: PricingPlan[] = [
  {
    id: "basic",
    name: "Basic",
    description: "Perfect for getting started with DNA analysis",
    monthlyPrice: 40,
    yearlyPrice: 400,
    features: [
      "Dashboard",
      "DNA Results (all tabs)",
      "Genetic Map",
      "Settings",
    ],
    popular: false,
    polarProductId: "",
  },
  {
    id: "premium",
    name: "Premium",
    description: "Most comprehensive analysis for serious users",
    monthlyPrice: 99,
    yearlyPrice: 990,
    features: [
      "All Basic Features",
      "Playground",
      "Analytics",
      "Fitness",
      "Nutrition",
      "PDF Download",
    ],
    popular: true,
    polarProductId: "",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "Complete solution for organizations and teams",
    monthlyPrice: 6000,
    yearlyPrice: 60000,
    features: [
      "All Premium Features",
      "Experiments",
      "Comparison",
      "Templates",
      "Community",
    ],
    popular: false,
    polarProductId: "",
  },
];
```

---

## 🔄 Updating Pricing

### Automatic Updates (Every 5 Minutes):

```
1. User visits /pricing
2. Cache is older than 5 minutes
3. System fetches from Polar automatically
4. New pricing displayed
5. Cached for next 5 minutes
```

### Manual Refresh (Admin):

```
1. Admin goes to /admin/pricing
2. Clicks "Refresh Pricing from Polar"
3. Cache cleared immediately
4. Fresh data fetched from Polar
5. Pricing page updated
```

### In Polar Dashboard:

```
1. Log in to Polar
2. Edit product pricing
3. Save changes
4. Wait up to 5 minutes
5. OR use admin refresh button
6. New pricing appears on website
```

---

## 🎯 Testing the Flow

### Test 1: With Polar Configured

```bash
# 1. Set environment variables
POLAR_ACCESS_TOKEN=polar_oat_real_token
POLAR_ORGANIZATION_ID=org_real_id

# 2. Create products in Polar
# - Basic: $40/month
# - Premium: $99/month
# - Enterprise: $6000/month

# 3. Visit pricing page
http://localhost:3000/pricing

# 4. Check browser console
# Should see: "Fetched 3 products from Polar"

# 5. Refresh page within 5 minutes
# Should see: "Using cached pricing"
```

### Test 2: Without Polar (Fallback)

```bash
# 1. Remove Polar credentials
POLAR_ACCESS_TOKEN=polar_oat_xxxxx
POLAR_ORGANIZATION_ID=org_xxxxx

# 2. Visit pricing page
http://localhost:3000/pricing

# 3. Check browser console
# Should see: "Using fallback pricing (Polar not configured)"

# 4. Verify pricing shows
# Basic: $40, Premium: $99, Enterprise: $6000
```

### Test 3: Cache Behavior

```bash
# 1. Visit pricing page
# Check server logs: "Fetched X products from Polar"

# 2. Wait 2 minutes, visit again
# Check server logs: "Using cached pricing"

# 3. Wait 6 minutes total, visit again
# Check server logs: "Fetched X products from Polar"
```

---

## 📊 Monitoring

### Server Logs:

```bash
# When fetching from Polar
"Fetched 3 products from Polar"

# When using cache
"Using cached pricing"

# When using fallback
"Using fallback pricing (Polar not configured)"
"No products found, using fallback pricing"
"Error getting pricing plans, using fallback: [error]"
```

### Admin Dashboard:

Go to `/admin/pricing` to see:
- Cache status
- Last refresh time
- Configuration status
- Manual refresh button

---

## 🎯 Summary

### How Pricing Pulls from Polar:

1. ✅ **Automatically** - Every page load
2. ✅ **Cached** - For 5 minutes (fast)
3. ✅ **Fallback** - If Polar fails
4. ✅ **Server-side** - No client API calls
5. ✅ **Real-time** - Updates within 5 minutes

### What You Need:

1. ✅ Polar credentials in `.env.local`
2. ✅ Products created in Polar
3. ✅ Benefits added to products
4. ✅ That's it!

### What Happens Automatically:

1. ✅ Fetch pricing from Polar
2. ✅ Cache for performance
3. ✅ Convert to pricing plans
4. ✅ Display on page
5. ✅ Update every 5 minutes
6. ✅ Fallback if needed

---

**No manual work needed! Just configure Polar once and pricing updates automatically!** 🎉

---

## 📁 Files Involved:

- `src/app/pricing/page.tsx` - Pricing page (calls service)
- `src/lib/polar-pricing.ts` - Pricing service (fetches from Polar)
- `src/components/pricing-card.tsx` - Pricing card (displays data)
- `src/lib/polar.ts` - Polar SDK wrapper

**Everything is automatic once configured!**
