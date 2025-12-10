export interface PaymentRequest {
  agentAddress: string;
  amount: string;
  tokenId: string;
  chainId: number;
  timestamp?: number;
  merchantName?: string;
  paymentId?: string;
  signature?: string;
}




