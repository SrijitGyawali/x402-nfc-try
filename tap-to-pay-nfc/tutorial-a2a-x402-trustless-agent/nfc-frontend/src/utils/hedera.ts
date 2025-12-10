import { Client, PrivateKey, TokenId, TransferTransaction, TransactionResponse } from '@hashgraph/sdk';
import { ethers } from 'ethers';

export interface HederaWallet {
  accountId: string;
  privateKey: PrivateKey;
  publicKey: string;
}

export function createHederaClient(network: 'testnet' | 'mainnet'): Client {
  const client = network === 'testnet' 
    ? Client.forTestnet() 
    : Client.forMainnet();
  return client;
}

export async function connectEthersWallet(privateKey: string): Promise<ethers.Wallet> {
  const network = import.meta.env.VITE_HEDERA_NETWORK || 'testnet';
  const provider = new ethers.JsonRpcProvider(
    network === 'mainnet'
      ? 'https://mainnet.hashio.io/api'
      : 'https://testnet.hashio.io/api'
  );
  const wallet = new ethers.Wallet(privateKey, provider);
  return wallet;
}

export async function signHTSTransfer(
  client: Client,
  wallet: HederaWallet,
  tokenId: string,
  recipient: string,
  amount: number
): Promise<TransactionResponse> {
  const token = TokenId.fromString(tokenId);
  const recipientAccountId = recipient.startsWith('0.0.') 
    ? recipient 
    : await convertEVMAddressToAccountId(recipient);
  
  const transaction = new TransferTransaction()
    .addTokenTransfer(token, wallet.accountId, -amount)
    .addTokenTransfer(token, recipientAccountId, amount)
    .freezeWith(client);
  
  const signedTransaction = await transaction.sign(wallet.privateKey);
  const response = await signedTransaction.execute(client);
  return response;
}

async function convertEVMAddressToAccountId(evmAddress: string): Promise<string> {
  // If it's already an account ID format, return it
  if (evmAddress.startsWith('0.0.')) {
    return evmAddress;
  }
  // For EVM addresses, we need to query the mirror node to get the account ID
  // For now, we'll try to use the address directly if it's a valid Hedera account
  // In production, implement mirror node query: GET /api/v1/accounts/{evmAddress}
  const mirrorNodeUrl = import.meta.env.VITE_HEDERA_MIRROR_NODE_URL || 'https://testnet.mirrornode.hedera.com';
  try {
    const response = await fetch(`${mirrorNodeUrl}/api/v1/accounts/${evmAddress}`);
    if (response.ok) {
      const data = await response.json();
      if (data.account) {
        return data.account;
      }
    }
  } catch (error) {
    console.warn('Failed to query mirror node for account ID:', error);
  }
  // Fallback: assume the recipient is an account ID if conversion fails
  // This works if agentAddress in QR is already an account ID
  throw new Error(`Could not convert EVM address ${evmAddress} to Account ID. Please use Account ID format (0.0.xxxxx) in QR code.`);
}

