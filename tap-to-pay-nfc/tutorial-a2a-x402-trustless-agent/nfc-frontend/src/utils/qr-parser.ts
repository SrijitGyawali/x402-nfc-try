import { PaymentRequest } from '../types/payment';

export function parsePaymentQR(qrData: string): PaymentRequest | null {
  try {
    const parsed = JSON.parse(qrData);
    if (
      parsed.agentAddress &&
      parsed.amount &&
      parsed.tokenId &&
      parsed.chainId
    ) {
      return {
        agentAddress: parsed.agentAddress,
        amount: parsed.amount,
        tokenId: parsed.tokenId,
        chainId: parsed.chainId,
      };
    }
    return null;
  } catch (error) {
    console.error('Failed to parse QR code:', error);
    return null;
  }
}

