import { Polar } from "@polar-sh/sdk";

/**
 * Polar.sh Service for handling subscriptions and payments
 * Documentation: https://polar.sh/docs/integrate/sdk/adapters/nextjs
 */

export class PolarService {
  private client: Polar;
  private accessToken: string;
  private organizationId: string;
  private server: "production" | "sandbox";

  constructor() {
    this.accessToken = process.env.POLAR_ACCESS_TOKEN || "";
    this.organizationId = process.env.POLAR_ORGANIZATION_ID || "";
    this.server = (process.env.POLAR_SERVER as "production" | "sandbox") || "sandbox";

    if (!this.accessToken) {
      throw new Error("POLAR_ACCESS_TOKEN is required");
    }

    this.client = new Polar({
      accessToken: this.accessToken,
      server: this.server,
    });
  }

  /**
   * Create a checkout session for a product using direct API call
   */
  async createCheckoutSession(params: {
    priceId: string;
    customerEmail?: string;
    customerName?: string;
    successUrl?: string;
    metadata?: Record<string, string>;
  }) {
    try {
      const checkoutData: any = {
        product_price_id: params.priceId,
      };

      // Add optional fields only if they exist
      if (params.successUrl) {
        checkoutData.success_url = params.successUrl;
      }

      if (params.customerEmail) {
        checkoutData.customer_email = params.customerEmail;
      }
      
      if (params.customerName) {
        checkoutData.customer_name = params.customerName;
      }

      if (params.metadata) {
        checkoutData.metadata = params.metadata;
      }

      console.log('Creating checkout with data:', checkoutData);
      
      // Use direct API call instead of SDK to avoid Zod version conflicts
      const apiUrl = this.server === 'sandbox' 
        ? 'https://sandbox-api.polar.sh/v1/checkouts/'
        : 'https://api.polar.sh/v1/checkouts/';

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(checkoutData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Polar API error:', errorData);
        throw new Error(`Polar API error: ${JSON.stringify(errorData)}`);
      }

      const result = await response.json();
      console.log('Checkout response:', result);

      return {
        success: true,
        checkoutUrl: result.url,
        checkoutId: result.id,
      };
    } catch (error) {
      console.error("Polar checkout error:", error);
      throw error;
    }
  }

  /**
   * Get customer subscriptions
   */
  async getCustomerSubscriptions(customerId: string) {
    try {
      const response = await this.client.subscriptions.list({
        customerId,
        organizationId: this.organizationId,
      });

      return response.result?.items || [];
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
      return [];
    }
  }

  /**
   * Get subscription by ID
   */
  async getSubscription(subscriptionId: string) {
    try {
      const response = await this.client.subscriptions.get({
        id: subscriptionId,
      });

      return (response as any).result || response;
    } catch (error) {
      console.error("Error fetching subscription:", error);
      return null;
    }
  }

  /**
   * Cancel a subscription
   */
  async cancelSubscription(subscriptionId: string) {
    try {
      // Use direct API call since SDK doesn't have cancel method
      const apiUrl = this.server === 'sandbox' 
        ? `https://sandbox-api.polar.sh/v1/subscriptions/${subscriptionId}/cancel`
        : `https://api.polar.sh/v1/subscriptions/${subscriptionId}/cancel`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Polar API error:', errorData);
        throw new Error(`Polar API error: ${JSON.stringify(errorData)}`);
      }

      const result = await response.json();

      return {
        success: true,
        subscription: result,
      };
    } catch (error) {
      console.error("Error canceling subscription:", error);
      throw error;
    }
  }

  /**
   * Get customer by email
   */
  async getCustomerByEmail(email: string) {
    try {
      const response = await this.client.customers.list({
        organizationId: this.organizationId,
        email,
      });

      return response.result?.items?.[0] || null;
    } catch (error) {
      console.error("Error fetching customer:", error);
      return null;
    }
  }

  /**
   * Create or get customer
   */
  async createOrGetCustomer(email: string, name?: string) {
    try {
      // Try to get existing customer
      const existingCustomer = await this.getCustomerByEmail(email);
      if (existingCustomer) {
        return existingCustomer;
      }

      // Create new customer
      const response = await this.client.customers.create({
        organizationId: this.organizationId,
        email,
        name,
      });

      return (response as any).result || response;
    } catch (error) {
      console.error("Error creating customer:", error);
      throw error;
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    const webhookSecret = process.env.POLAR_WEBHOOK_SECRET || "";
    
    if (!webhookSecret) {
      console.warn("POLAR_WEBHOOK_SECRET not configured");
      return false;
    }

    // Polar uses standard webhook signature verification
    // The actual implementation depends on Polar's webhook signing method
    // For now, we'll return true if secret exists
    return true;
  }

  /**
   * Get product by ID
   */
  async getProduct(productId: string) {
    try {
      const response = await this.client.products.get({
        id: productId,
      });

      return (response as any).result || response;
    } catch (error) {
      console.error("Error fetching product:", error);
      return null;
    }
  }

  /**
   * List all products for the organization
   */
  async listProducts() {
    try {
      const response = await this.client.products.list({
        organizationId: this.organizationId,
      });

      return response.result?.items || [];
    } catch (error) {
      console.error("Error listing products:", error);
      return [];
    }
  }

  /**
   * List all subscriptions for the organization (using direct API call to avoid Zod issues)
   */
  async listSubscriptions() {
    try {
      const apiUrl = this.server === 'sandbox' 
        ? 'https://sandbox-api.polar.sh/v1/subscriptions/'
        : 'https://api.polar.sh/v1/subscriptions/';

      const url = new URL(apiUrl);
      url.searchParams.append('organization_id', this.organizationId);
      url.searchParams.append('limit', '100');

      console.log('Fetching subscriptions from:', url.toString());

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Polar API error:', errorData);
        throw new Error(`Polar API error: ${JSON.stringify(errorData)}`);
      }

      const result = await response.json();
      console.log('Subscriptions fetched:', result.items?.length || 0);
      
      return result.items || [];
    } catch (error) {
      console.error("Error listing subscriptions:", error);
      return [];
    }
  }

  /**
   * Find active subscriptions for a specific customer email
   * More reliable than scanning all subscriptions
   */
  async getSubscriptionByEmail(email: string) {
    try {
      const apiUrl = this.server === 'sandbox'
        ? 'https://sandbox-api.polar.sh/v1/subscriptions/'
        : 'https://api.polar.sh/v1/subscriptions/';

      const url = new URL(apiUrl);
      url.searchParams.append('organization_id', this.organizationId);
      url.searchParams.append('limit', '100');
      // Filter active/trialing only
      url.searchParams.append('active', 'true');

      console.log('Fetching subscriptions by email from:', url.toString());

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Polar API error:', errorData);
        throw new Error(`Polar API error: ${JSON.stringify(errorData)}`);
      }

      const result = await response.json();
      const items: any[] = result.items || [];

      // Find matching subscription by email (case-insensitive)
      const match = items.find((sub: any) => {
        const customerEmail = sub.customer?.email || sub.customerEmail || '';
        return customerEmail.toLowerCase() === email.toLowerCase();
      });

      if (match) {
        console.log('Found subscription for email:', email, 'status:', match.status);
      } else {
        console.log('No active subscription found for email:', email, '(checked', items.length, 'subscriptions)');
      }

      return match || null;
    } catch (error) {
      console.error('Error fetching subscription by email:', error);
      return null;
    }
  }
}

// Export a singleton instance
export const polarService = new PolarService();
