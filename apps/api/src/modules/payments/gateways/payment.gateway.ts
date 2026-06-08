export interface PaymentGatewayResult {
  transactionId: string;
  redirectUrl: string;
  authority: string;
}

export interface VerifyResult {
  success: boolean;
  refId: string;
}

export interface PaymentGatewayInterface {
  initiate(
    amount: number,
    currency: string,
    description: string,
    callbackUrl: string
  ): Promise<PaymentGatewayResult>;
  verify(authority: string, amount: number): Promise<VerifyResult>;
}
