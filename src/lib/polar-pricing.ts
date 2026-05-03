import { Polar } from "@polar-sh/sdk";

/**
 * Dynamic Pricing Service with Polar Integration
 * Fetches real-time pricing and features from Polar
 */

export interface PolarProduct {
  id: string;
  name: string;
  description: string;
  prices: Array<{
    id: string;
    priceAmount: number;
    priceCurrency: string;
    recurringInterval: "month" | "year" | null;
  }>;
  benefits: Array<{
    id: string;
    description: string;
    type: string;
  }>;
  metadata?: Record<string, string>;
}

export interface PricingPlan {
  id: string;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: string[];
  popular: boolean;
  polarProductId: string;
}

// Fallback pricing if Polar API fails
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
    id: "family",
    name: "Family",
    description: "Perfect for families with multiple members",
    monthlyPrice: 199,
    yearlyPrice: 1990,
    features: [
      "All Premium Features",
      "Up to 5 Family Members",
      "Family Comparison",
      "Shared Reports",
      "Priority Support",
    ],
    popular: false,
    polarProductId: "",
  },
];

export class PolarPricingService {
  private client: Polar | null = null;
  private organizationId: string;
  private cache: {
    products: PolarProduct[] | null;
    timestamp: number;
  } = {
    products: null,
    timestamp: 0,
  };
  private CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  constructor() {
    const accessToken = process.env.POLAR_ACCESS_TOKEN;
    this.organizationId = process.env.POLAR_ORGANIZATION_ID || "";
    const server = (process.env.POLAR_SERVER as "production" | "sandbox") || "sandbox";

    if (accessToken && this.organizationId) {
      this.client = new Polar({
        accessToken,
        server,
      });
    } else {
      console.warn("Polar credentials not configured, using fallback pricing");
    }
  }

  /**
   * Fetch products from Polar with caching
   */
  private async fetchPolarProducts(): Promise<PolarProduct[]> {
    if (!this.client) {
      throw new Error("Polar client not initialized");
    }

    // Check cache
    const now = Date.now();
    if (this.cache.products && now - this.cache.timestamp < this.CACHE_DURATION) {
      console.log("Using cached Polar products:", this.cache.products.length);
      return this.cache.products;
    }

    try {
      const response = await this.client.products.list({
        organizationId: this.organizationId,
        isArchived: false,
      });

      console.log("Polar API Response:", JSON.stringify(response, null, 2));
      const products = (response.result?.items || []) as PolarProduct[];
      console.log(`Fetched ${products.length} products from Polar`);
      
      // Update cache
      this.cache.products = products;
      this.cache.timestamp = now;

      return products;
    } catch (error) {
      console.error("Error fetching Polar products:", error);
      throw error;
    }
  }

  /**
   * Convert Polar products to pricing plans
   */
  private convertToPricingPlans(products: PolarProduct[]): PricingPlan[] {
    console.log("Converting products to pricing plans:", products.length);
    
    return products.map((product, index) => {
      console.log(`Product ${index}:`, {
        id: product.id,
        name: product.name,
        prices: product.prices,
        benefits: product.benefits
      });

      const monthlyPrice = product.prices.find(
        (p) => p.recurringInterval === "month"
      );
      const yearlyPrice = product.prices.find(
        (p) => p.recurringInterval === "year"
      );

      // Parse features from description if benefits are empty
      let features: string[] = [];
      if (product.benefits && product.benefits.length > 0) {
        features = product.benefits.map((b) => b.description);
      } else if (product.description) {
        // Split description by newlines and filter out empty lines
        features = product.description
          .split('\n')
          .map(line => line.trim())
          .filter(line => line.length > 0)
          // Remove checkmark symbols if they exist
          .map(line => line.replace(/^[✓✔☑]+\s*/, ''));
      }

      const plan = {
        id: product.id,
        name: product.name,
        description: product.description || "",
        monthlyPrice: monthlyPrice ? monthlyPrice.priceAmount / 100 : 0,
        yearlyPrice: yearlyPrice ? yearlyPrice.priceAmount / 100 : 0,
        features,
        popular: product.metadata?.popular === "true" || index === 1,
        polarProductId: product.id,
      };

      console.log(`Converted plan ${index}:`, plan);
      return plan;
    });
  }

  /**
   * Get pricing plans with automatic fallback
   */
  async getPricingPlans(): Promise<PricingPlan[]> {
    try {
      if (!this.client) {
        console.log("Using fallback pricing (Polar not configured)");
        return FALLBACK_PRICING;
      }

      const products = await this.fetchPolarProducts();
      
      if (!products || products.length === 0) {
        console.log("No products found, using fallback pricing");
        return FALLBACK_PRICING;
      }

      const plans = this.convertToPricingPlans(products);
      
      // Sort plans: Basic → Premium → Family → Enterprise
      const sortOrder = ['basic', 'premium', 'family', 'enterprise'];
      return plans.sort((a, b) => {
        const aIndex = sortOrder.findIndex(name => a.name.toLowerCase().includes(name));
        const bIndex = sortOrder.findIndex(name => b.name.toLowerCase().includes(name));
        
        // If both found, sort by order
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        // If only one found, prioritize it
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;
        // Otherwise maintain original order
        return 0;
      });
    } catch (error) {
      console.error("Error getting pricing plans, using fallback:", error);
      return FALLBACK_PRICING;
    }
  }

  /**
   * Clear cache (useful for admin refresh)
   */
  clearCache(): void {
    this.cache.products = null;
    this.cache.timestamp = 0;
  }

  /**
   * Force refresh pricing from Polar
   */
  async refreshPricing(): Promise<PricingPlan[]> {
    this.clearCache();
    return this.getPricingPlans();
  }
}

// Export singleton instance
export const polarPricingService = new PolarPricingService();
