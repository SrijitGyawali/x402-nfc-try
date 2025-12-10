import { HederaWallet } from './hedera';
import { PaymentRequest } from '../types/payment';
import { Client, TokenId, TransferTransaction, AccountId } from '@hashgraph/sdk';
import { createHederaClient } from './hedera';
import { HashConnect } from 'hashconnect';
import { ethers } from 'ethers';

export interface PaymentWebhookRequest {
  // Payment details
  agentAddress: string;
  amount: string;
  tokenId: string;
  buyerAddress: string;
  network: string;
  agentId?: string;
  // Wallet provider info
  provider: 'hashpack' | 'metamask' | 'wagmi' | 'privatekey';
  // For HashPack: use HashConnect signing
  hashconnectData?: {
    topic: string;
    pairingString?: string;
  };
  // For MetaMask: use EVM signing
  evmAddress?: string;
  // For private key: send signed transaction (fallback)
  signedTransaction?: string;
  buyerPrivateKey?: string; // Only used if provider is 'privatekey'
}

/**
 * Create payment request based on wallet provider type
 */
export async function createPaymentRequest(
  wallet: HederaWallet,
  paymentRequest: PaymentRequest,
  network: 'testnet' | 'mainnet'
): Promise<PaymentWebhookRequest> {
  const walletAny = wallet as any;
  const provider = walletAny.provider || 'privatekey';
  const hederaNetwork = network === 'testnet' ? 'hedera-testnet' : 'hedera-mainnet';

  const baseRequest: PaymentWebhookRequest = {
    agentAddress: paymentRequest.agentAddress,
    amount: paymentRequest.amount,
    tokenId: paymentRequest.tokenId,
    buyerAddress: wallet.accountId,
    network: hederaNetwork,
    agentId: paymentRequest.agentId,
    provider: provider as 'hashpack' | 'metamask' | 'wagmi' | 'privatekey',
  };

  // Handle wagmi wallet (MetaMask via wagmi)
  if (provider === 'wagmi' && walletAny.wagmiAddress) {
    baseRequest.evmAddress = walletAny.wagmiAddress;
    baseRequest.provider = 'wagmi';
    // Wagmi wallets don't expose private keys - transactions must be signed on frontend
    return baseRequest;
  }

  // Handle HashPack wallet
  if (provider === 'hashpack' && walletAny.hashconnect) {
    const hashconnect: HashConnect = walletAny.hashconnect;
    baseRequest.hashconnectData = {
      topic: hashconnect.topic || '',
      pairingString: hashconnect.pairingString || '',
    };
    // HashPack doesn't expose private keys - the privateKey in wallet is just a dummy
    // We should NOT try to extract it. Transactions must be signed on frontend using HashConnect
    // For now, return request without private key - backend will handle appropriately
    return baseRequest;
  }

  // Handle MetaMask wallet (Hedera EVM)
  if (provider === 'metamask' && walletAny.evmAddress) {
    baseRequest.evmAddress = walletAny.evmAddress;
    // MetaMask doesn't expose private keys - the privateKey in wallet is just a dummy
    // We should NOT try to extract it. Transactions must be signed on frontend using ethers.js
    // For now, return request without private key - backend will handle appropriately
    return baseRequest;
  }

  // Fallback: Private key wallet (sign locally)
  // Only use private key if it's a real private key wallet (not MetaMask/HashPack)
  if (provider === 'privatekey' && wallet.privateKey) {
    try {
      const privateKeyString = wallet.privateKey.toStringRaw();
      if (privateKeyString && privateKeyString.length > 0) {
        baseRequest.buyerPrivateKey = privateKeyString;
        return baseRequest;
      }
    } catch (error) {
      // Private key is not valid (e.g., dummy key from MetaMask/HashPack)
      console.warn('Cannot extract private key from wallet:', error);
    }
  }

  // If we get here and it's not MetaMask, something went wrong
  if (provider !== 'metamask' && provider !== 'hashpack') {
    throw new Error('Unsupported wallet provider or missing signing capability');
  }
  
  // For MetaMask/HashPack, return request without private key
  // Backend will need to handle this differently
  return baseRequest;
}

/**
 * Send payment to backend webhook
 */
export async function sendPaymentToWebhook(
  webhookUrl: string,
  paymentData: PaymentWebhookRequest
): Promise<{
  success: boolean;
  transactionId?: string;
  transactionHash?: string;
  verified?: boolean;
  reputationUpdated?: boolean;
  error?: string;
}> {
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      return {
        success: false,
        error: errorData.error || `HTTP ${response.status}`,
      };
    }

    const data = await response.json();
    return {
      success: data.success,
      transactionId: data.transactionId,
      transactionHash: data.transactionHash,
      verified: data.verified,
      reputationUpdated: data.reputationUpdated,
      error: data.error,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
}

