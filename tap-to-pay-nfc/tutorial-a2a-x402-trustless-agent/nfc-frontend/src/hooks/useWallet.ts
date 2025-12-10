import { useState, useCallback } from 'react';
import { HederaWallet } from '../utils/hedera';
import { PrivateKey } from '@hashgraph/sdk';
import { WalletProvider, getAvailableProviders } from '../utils/wallet-providers';

export interface WalletState {
  isConnected: boolean;
  wallet: HederaWallet | null;
  error: string | null;
  providerName: string | null;
}

export function useWallet() {
  const [state, setState] = useState<WalletState>({
    isConnected: false,
    wallet: null,
    error: null,
    providerName: null,
  });

  const connectWithProvider = useCallback(async (provider: WalletProvider) => {
    try {
      setState(prev => ({ ...prev, error: null }));
      const wallet = await provider.connect();
      setState({
        isConnected: true,
        wallet,
        error: null,
        providerName: provider.name,
      });
    } catch (error) {
      setState({
        isConnected: false,
        wallet: null,
        error: error instanceof Error ? error.message : 'Failed to connect wallet',
        providerName: null,
      });
    }
  }, []);

  const connectWithPrivateKey = useCallback(async (privateKey: string, accountId: string) => {
    try {
      const normalizedKey = privateKey.trim().replace(/^0x/, '');
      if (normalizedKey.length !== 64) {
        throw new Error('Invalid private key length');
      }
      const hederaPrivateKey = PrivateKey.fromStringECDSA(normalizedKey);
      const wallet: HederaWallet = {
        accountId,
        privateKey: hederaPrivateKey,
        publicKey: hederaPrivateKey.publicKey.toString(),
      };
      setState({
        isConnected: true,
        wallet,
        error: null,
        providerName: 'Private Key',
      });
    } catch (error) {
      setState({
        isConnected: false,
        wallet: null,
        error: error instanceof Error ? error.message : 'Failed to connect wallet',
        providerName: null,
      });
    }
  }, []);

  const disconnect = useCallback(() => {
    setState({
      isConnected: false,
      wallet: null,
      error: null,
      providerName: null,
    });
  }, []);

  return {
    ...state,
    connectWithProvider,
    connectWithPrivateKey,
    disconnect,
    availableProviders: getAvailableProviders(),
  };
}

