interface KPayPaymentRequest {
  msisdn: string;
  email: string;
  details: string;
  refid: string;
  amount: number;
  currency: string;
  cname: string;
  cnumber: string;
  pmethod: string;
  retailerid: string;
  returl: string;
  redirecturl: string;
  bankid: string;
}

interface KPayResponse {
  reply: string;
  url?: string;
  success: number;
  authkey: string;
  tid: string;
  refid: string;
  retcode: number;
}

export class KPayService {
  private baseUrl: string;
  private username: string;
  private password: string;
  private retailerId: string;

  constructor() {
    this.baseUrl = process.env.KPAY_BASE_URL || 'https://pay.esicia.com';
    this.username = process.env.KPAY_USERNAME || '';
    this.password = process.env.KPAY_PASSWORD || '';
    this.retailerId = process.env.KPAY_RETAILER_ID || '';
  }

  // Convert USD to RWF (approximate rate: 1 USD = 1300 RWF)
  private convertToRWF(usdAmount: number): number {
    const exchangeRate = 1300; // This should be fetched from a real exchange rate API
    return Math.round(usdAmount * exchangeRate);
  }

  async createCardPayment(params: {
    email: string;
    customerName: string;
    amount: number; // in USD
    planName: string;
    billingCycle: 'monthly' | 'yearly';
    returnUrl: string;
    redirectUrl: string;
  }): Promise<KPayResponse> {
    const amountInRWF = this.convertToRWF(params.amount);
    const refId = `4dnas_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const paymentRequest: KPayPaymentRequest = {
      msisdn: '250000000000', // Placeholder for card payments
      email: params.email,
      details: `4DNA ${params.planName} - ${params.billingCycle} subscription`,
      refid: refId,
      amount: amountInRWF,
      currency: 'RWF',
      cname: params.customerName,
      cnumber: refId,
      pmethod: 'cc', // Credit card
      retailerid: this.retailerId,
      returl: params.returnUrl,
      redirecturl: params.redirectUrl,
      bankid: '000', // For Visa/Mastercard
    };

    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(`${this.username}:${this.password}`)}`,
      },
      body: JSON.stringify(paymentRequest),
    });

    if (!response.ok) {
      throw new Error(`KPay API error: ${response.status}`);
    }

    return await response.json();
  }

  async checkTransactionStatus(refId: string): Promise<any> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(`${this.username}:${this.password}`)}`,
      },
      body: JSON.stringify({
        action: 'checkstatus',
        refid: refId,
      }),
    });

    if (!response.ok) {
      throw new Error(`KPay status check error: ${response.status}`);
    }

    return await response.json();
  }
}