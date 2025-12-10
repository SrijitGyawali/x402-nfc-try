export interface PaymentRequest {
  agentAddress: string;
  amount: string;
  tokenId: string;
  chainId: string;
  agentId?: string; // Optional: for reputation updates
}

export interface PaymentConfirmation {
  transactionHash: string;
  status: 'pending' | 'confirmed' | 'failed';
  timestamp: number;
}

