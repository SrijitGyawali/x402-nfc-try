import { HashConnect } from 'hashconnect';
import { ethers } from 'ethers';
import { PrivateKey } from '@hashgraph/sdk';
import { HederaWallet } from './hedera';

export interface WalletProvider {
  name: string;
  icon?: string;
  connect: () => Promise<HederaWallet>;
}

/**
 * HashPack Wallet Provider
 */
export class HashPackProvider implements WalletProvider {
  name = 'HashPack';
  private hashconnect: HashConnect;

  constructor() {
    this.hashconnect = new HashConnect();
  }

  private getAppMetadata() {
    // Create a fresh object with all required properties
    const url = typeof window !== 'undefined' && window.location 
      ? window.location.origin 
      : 'https://localhost:3000';
    
    return {
      name: 'NFC Payment Wallet',
      description: 'Hedera NFC Payment Wallet',
      icons: [] as string[],
      url: url,
    };
  }

  async connect(): Promise<HederaWallet> {
    return new Promise(async (resolve, reject) => {
      try {
        // Ensure we're in browser environment
        if (typeof window === 'undefined') {
          return reject(new Error('HashPack requires a browser environment'));
        }

        // Get metadata and create a fresh copy to avoid reference issues
        const metadataTemplate = this.getAppMetadata();
        const appMetadata = {
          name: String(metadataTemplate.name || 'NFC Payment Wallet'),
          description: String(metadataTemplate.description || 'Hedera NFC Payment Wallet'),
          icons: Array.isArray(metadataTemplate.icons) ? [...metadataTemplate.icons] : [],
          url: String(metadataTemplate.url || window.location?.origin || ''),
        };
        
        // Initialize HashConnect with error handling
        try {
          await this.hashconnect.init(appMetadata, 'testnet', false);
        } catch (initError) {
          console.error('HashConnect init error:', initError);
          return reject(new Error(`Failed to initialize HashConnect: ${initError instanceof Error ? initError.message : 'Unknown error'}`));
        }

        // Check if already paired
        const savedPairings = this.hashconnect.pairingData;
        if (savedPairings && savedPairings.length > 0) {
          const pairing = savedPairings[0];
          if (pairing.accountIds && pairing.accountIds.length > 0) {
            const accountId = pairing.accountIds[0];
            const publicKey = pairing.publicKey || '';
            
            // Create a valid dummy PrivateKey (won't be used for signing with HashPack)
            const dummyPrivateKey = PrivateKey.generateED25519();
            const wallet: HederaWallet = {
              accountId,
              privateKey: dummyPrivateKey, // Dummy - HashPack uses HashConnect for signing
              publicKey,
            };

            (wallet as any).hashconnect = this.hashconnect;
            (wallet as any).provider = 'hashpack';

            return resolve(wallet);
          }
        }

        // Listen for pairing event
        this.hashconnect.pairingEvent.once((pairingData) => {
          if (pairingData.accountIds && pairingData.accountIds.length > 0) {
            const accountId = pairingData.accountIds[0];
            const publicKey = pairingData.publicKey || '';
            
            // Create a valid dummy PrivateKey (won't be used for signing with HashPack)
            const dummyPrivateKey = PrivateKey.generateED25519();
            const wallet: HederaWallet = {
              accountId,
              privateKey: dummyPrivateKey, // Dummy - HashPack uses HashConnect for signing
              publicKey,
            };

            (wallet as any).hashconnect = this.hashconnect;
            (wallet as any).provider = 'hashpack';

            resolve(wallet);
          }
        });

        // Check if extension is found
        this.hashconnect.foundExtensionEvent.once((walletMetadata) => {
          // Extension found, try to connect
          this.hashconnect.connectToLocalWallet();
        });

        // Open pairing modal (this triggers the popup)
        this.hashconnect.openPairingModal();
      } catch (error) {
        reject(error);
      }
    });
  }
}

/**
 * MetaMask Wallet Provider (for Hedera EVM)
 */
export class MetaMaskProvider implements WalletProvider {
  name = 'MetaMask';

  async connect(): Promise<HederaWallet> {
    if (typeof window === 'undefined' || !window.ethereum) {
      throw new Error('MetaMask is not installed. Please install MetaMask extension.');
    }

    try {
      // Request account access (this triggers the popup)
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts found');
      }

      const evmAddress = accounts[0];

      // Create provider
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // For Hedera EVM, the EVM address can be used directly
      // Try to get account ID from mirror node, but use EVM address as fallback
      let accountId: string;
      try {
        accountId = await this.convertEVMAddressToAccountId(evmAddress);
      } catch (error) {
        // If conversion fails, use EVM address directly for EVM operations
        accountId = evmAddress;
      }

      // Create wallet object
      // Note: MetaMask doesn't expose private keys, so we'll use ethers.js for signing
      // Create a valid dummy PrivateKey object (won't be used for actual signing)
      // We'll use ethers signer for all MetaMask operations
      const dummyPrivateKey = PrivateKey.generateED25519(); // Valid dummy key (won't be used)
      const wallet: HederaWallet = {
        accountId, // Can be account ID (0.0.xxx) or EVM address (0x...)
        privateKey: dummyPrivateKey, // Dummy - MetaMask uses ethers signer instead
        publicKey: evmAddress,
      };

      // Store provider and signer for later use (for EVM transactions)
      (wallet as any).ethersProvider = provider;
      (wallet as any).ethersSigner = signer;
      (wallet as any).provider = 'metamask';
      (wallet as any).evmAddress = evmAddress;
      (wallet as any).isEVM = true; // Flag to indicate this is an EVM wallet

      return wallet;
    } catch (error) {
      if ((error as any).code === 4001) {
        throw new Error('User rejected the connection request');
      }
      throw error;
    }
  }

  private async convertEVMAddressToAccountId(evmAddress: string): Promise<string> {
    // Query Hedera Mirror Node to get account ID from EVM address
    const mirrorNodeUrl = import.meta.env.VITE_HEDERA_MIRROR_NODE_URL || 'https://testnet.mirrornode.hedera.com';
    try {
      const response = await fetch(`${mirrorNodeUrl}/api/v1/accounts/${evmAddress}`);
      if (response.ok) {
        const data = await response.json();
        if (data.account) {
          return data.account;
        }
        // Try alternative response format
        if (data.accounts && data.accounts.length > 0) {
          return data.accounts[0].account;
        }
      }
    } catch (error) {
      console.warn('Failed to query mirror node:', error);
    }
    
    // For Hedera EVM, the EVM address IS the account identifier
    // We can use it directly for EVM transactions
    // Return the EVM address as-is for EVM operations
    return evmAddress;
  }
}

/**
 * Get available wallet providers
 */
export function getAvailableProviders(): WalletProvider[] {
  const providers: WalletProvider[] = [];

  // HashPack (always available via extension)
  providers.push(new HashPackProvider());

  // MetaMask (if extension is installed)
  if (typeof window !== 'undefined' && window.ethereum) {
    providers.push(new MetaMaskProvider());
  }

  return providers;
}

