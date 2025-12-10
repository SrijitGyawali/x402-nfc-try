import React, { useState } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { useWallet } from '../hooks/useWallet';
import { useWagmiWallet } from '../hooks/useWagmiWallet';
import { PaymentRequest, PaymentConfirmation } from '../types/payment';
import { createPaymentRequest, sendPaymentToWebhook } from '../utils/payment';
import { PaymentConfirmation as PaymentConfirmationComponent } from './PaymentConfirmation';

interface PaymentProcessorProps {
  paymentRequest: PaymentRequest;
  onComplete: () => void;
}

export function PaymentProcessor({ paymentRequest, onComplete }: PaymentProcessorProps) {
  // Try wagmi wallet first (MetaMask, etc.)
  const { wallet: wagmiWallet, isConnected: isWagmiConnected } = useWagmiWallet();
  // Fallback to custom wallet (HashPack)
  const { wallet: customWallet } = useWallet();
  
  // Use wagmi wallet if available, otherwise use custom wallet
  const wallet = wagmiWallet || customWallet;
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmation, setConfirmation] = useState<PaymentConfirmation | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePayment = async () => {
    if (!wallet) {
      setError('Wallet not connected');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const network = (import.meta.env.VITE_HEDERA_NETWORK as 'testnet' | 'mainnet') || 'testnet';
      const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4022';

      // Create payment request (backend will create payload)
      const paymentData = await createPaymentRequest(wallet, paymentRequest, network);

      // Send to backend payment endpoint
      const result = await sendPaymentToWebhook(
        `${backendUrl}/api/payment`,
        paymentData
      );

      if (result.success) {
        const confirmationData: PaymentConfirmation = {
          transactionHash: result.transactionHash || result.transactionId || '',
          status: result.verified ? 'confirmed' : 'pending',
          timestamp: Date.now(),
        };
        setConfirmation(confirmationData);
      } else {
        throw new Error(result.error || 'Payment failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
      setConfirmation({
        transactionHash: '',
        status: 'failed',
        timestamp: Date.now(),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (confirmation) {
    return (
      <div className="payment-processor">
        <PaymentConfirmationComponent confirmation={confirmation} />
        <button onClick={onComplete} className="btn-complete">
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="payment-processor">
      <h2>Payment Details</h2>
      <div className="payment-details">
        <div className="detail-row">
          <label>Agent Address:</label>
          <span>{paymentRequest.agentAddress}</span>
        </div>
        <div className="detail-row">
          <label>Amount:</label>
          <span>{paymentRequest.amount}</span>
        </div>
        <div className="detail-row">
          <label>Token ID:</label>
          <span>{paymentRequest.tokenId}</span>
        </div>
        <div className="detail-row">
          <label>Chain ID:</label>
          <span>{paymentRequest.chainId}</span>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <button
        onClick={handlePayment}
        disabled={isProcessing || !wallet}
        className="btn-pay"
      >
        {isProcessing ? 'Processing...' : 'Confirm Payment'}
      </button>
    </div>
  );
}

