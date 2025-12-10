/**
 * Demo Test Script
 * Tests the complete payment flow programmatically
 */

import { ethers } from 'ethers';
import { Client, PrivateKey, TokenId, AccountId } from '@hashgraph/sdk';

// Configuration
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:4022';
const HEDERA_NETWORK = process.env.HEDERA_NETWORK || 'testnet';
const MIRROR_NODE_URL = HEDERA_NETWORK === 'testnet' 
  ? 'https://testnet.mirrornode.hedera.com'
  : 'https://mainnet.mirrornode.hedera.com';

interface PaymentQRData {
  agentAddress: string;
  amount: string;
  tokenId: string;
  chainId: number;
}

interface PaymentRequest {
  agentAddress: string;
  amount: string;
  tokenId: string;
  buyerAddress: string;
  network: string;
  provider: 'wagmi' | 'metamask' | 'privatekey';
  evmAddress?: string;
  buyerPrivateKey?: string;
}

/**
 * Step 1: Generate QR Code
 */
async function generateQRCode(agentAddress: string, amount: string, tokenId: string, chainId: number): Promise<PaymentQRData> {
  console.log('📱 Step 1: Generating QR Code...');
  
  const response = await fetch(`${BACKEND_URL}/api/qr/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentAddress, amount, tokenId, chainId }),
  });

  if (!response.ok) {
    throw new Error(`Failed to generate QR code: ${response.statusText}`);
  }

  const data = await response.json();
  console.log('✅ QR Code generated:', data.data);
  return data.data;
}

/**
 * Step 2: Submit Payment
 */
async function submitPayment(paymentRequest: PaymentRequest): Promise<{ transactionId: string; transactionHash: string }> {
  console.log('💳 Step 2: Submitting payment...');
  
  const response = await fetch(`${BACKEND_URL}/api/payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(paymentRequest),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Payment failed: ${error.error || response.statusText}`);
  }

  const data = await response.json();
  console.log('✅ Payment submitted:', {
    transactionId: data.transactionId,
    transactionHash: data.transactionHash,
  });
  
  return {
    transactionId: data.transactionId || '',
    transactionHash: data.transactionHash || '',
  };
}

/**
 * Step 3: Verify Transaction on Mirror Node
 */
async function verifyTransaction(transactionId: string, maxWaitSeconds: number = 10): Promise<boolean> {
  console.log('🔍 Step 3: Verifying transaction on Mirror Node...');
  
  const startTime = Date.now();
  const maxWait = maxWaitSeconds * 1000;

  while (Date.now() - startTime < maxWait) {
    try {
      const response = await fetch(`${MIRROR_NODE_URL}/api/v1/transactions/${transactionId}`);
      
      if (response.ok) {
        const data = await response.json();
        if (data.transactions && data.transactions.length > 0) {
          const tx = data.transactions[0];
          console.log('✅ Transaction found on Mirror Node:', {
            transactionId: tx.transaction_id,
            result: tx.result,
            consensusTimestamp: tx.consensus_timestamp,
          });
          
          if (tx.result === 'SUCCESS') {
            console.log('✅ Transaction confirmed successfully!');
            return true;
          }
        }
      }
    } catch (error) {
      // Continue polling
    }
    
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
    process.stdout.write('.');
  }

  console.log('\n⏳ Transaction not confirmed within timeout');
  return false;
}

/**
 * Step 4: Check Agent Reputation
 */
async function checkReputation(agentAddress: string): Promise<void> {
  console.log('⭐ Step 4: Checking agent reputation...');
  console.log('Note: This requires ERC-8004 SDK integration');
  console.log(`Agent Address: ${agentAddress}`);
  // TODO: Integrate with ERC-8004 SDK to query reputation
}

/**
 * Complete Demo Flow
 */
async function runDemo() {
  console.log('🎬 Starting NFC Payment System Demo\n');
  console.log('=====================================\n');

  try {
    // Configuration
    const agentAddress = process.env.AGENT_ADDRESS || '0x4c74ebd72921d537159ed2053f46c12a7d8e5923';
    const amount = process.env.AMOUNT || '1000000';
    const tokenId = process.env.TOKEN_ID || '0.0.429274';
    const chainId = parseInt(process.env.CHAIN_ID || '296');
    const buyerPrivateKey = process.env.BUYER_PRIVATE_KEY || '';
    const buyerAccountId = process.env.BUYER_ACCOUNT_ID || '';

    if (!buyerPrivateKey || !buyerAccountId) {
      console.error('❌ Error: BUYER_PRIVATE_KEY and BUYER_ACCOUNT_ID must be set');
      process.exit(1);
    }

    // Step 1: Generate QR Code
    const qrData = await generateQRCode(agentAddress, amount, tokenId, chainId);
    console.log('');

    // Step 2: Submit Payment
    const paymentRequest: PaymentRequest = {
      agentAddress: qrData.agentAddress,
      amount: qrData.amount,
      tokenId: qrData.tokenId,
      buyerAddress: buyerAccountId,
      network: HEDERA_NETWORK === 'testnet' ? 'hedera-testnet' : 'hedera-mainnet',
      provider: 'privatekey',
      buyerPrivateKey: buyerPrivateKey.replace(/^0x/, ''),
    };

    const { transactionId, transactionHash } = await submitPayment(paymentRequest);
    console.log('');

    // Step 3: Verify Transaction
    if (transactionId) {
      const verified = await verifyTransaction(transactionId, 10);
      console.log('');
      
      if (verified) {
        console.log('✅ Demo completed successfully!');
        console.log(`Transaction: ${transactionId}`);
        console.log(`HashScan: https://hashscan.io/${HEDERA_NETWORK}/transaction/${transactionId}`);
      } else {
        console.log('⚠️  Transaction verification timeout');
      }
    }

    // Step 4: Check Reputation
    await checkReputation(agentAddress);
    console.log('');

    console.log('🎉 Demo flow complete!');

  } catch (error) {
    console.error('❌ Demo failed:', error);
    process.exit(1);
  }
}

// Run demo if executed directly
if (require.main === module) {
  runDemo().catch(console.error);
}

export { generateQRCode, submitPayment, verifyTransaction, checkReputation, runDemo };



