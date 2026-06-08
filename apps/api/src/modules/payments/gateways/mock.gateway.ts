import type { PaymentGatewayInterface, PaymentGatewayResult, VerifyResult } from './payment.gateway.js';
import { logger } from '../../../shared/logger.js';

export class MockGateway implements PaymentGatewayInterface {
  async initiate(
    amount: number,
    currency: string,
    description: string,
    callbackUrl: string
  ): Promise<PaymentGatewayResult> {
    const authority = `MOCK_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const transactionId = `MOCK_TXN_${Date.now()}`;

    logger.info(`[MockGateway] Initiated payment: ${amount} ${currency} (authority: ${authority})`);

    // In production, this would be the actual payment gateway redirect URL
    // For mock, we simulate by returning an internal redirect URL
    const redirectUrl = `${callbackUrl}?authority=${authority}`;

    return {
      transactionId,
      redirectUrl,
      authority,
    };
  }

  async verify(authority: string, amount: number): Promise<VerifyResult> {
    // Mock gateway always verifies successfully
    logger.info(`[MockGateway] Verifying payment: ${authority} for amount ${amount}`);

    // Simulate a small delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    return {
      success: true,
      refId: `MOCK_REF_${Date.now()}`,
    };
  }
}

export const mockGateway = new MockGateway();
