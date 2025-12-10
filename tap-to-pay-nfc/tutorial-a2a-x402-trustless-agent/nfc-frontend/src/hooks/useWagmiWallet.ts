import { useAccount, useWalletClient } from 'wagmi';
import { HederaWallet } from '../utils/hedera';
import { PrivateKey } from '@hashgraph/sdk';

/**
 * Convert wagmi wallet to HederaWallet format
 */
export function useWagmiWallet(): {
  wallet: HederaWallet | null;
  isConnected: boolean;
  address: string | undefined;
  signer: any;
} {
  const { address, isConnected } = useAccount();
  const { data: walletClient } = useWalletClient();

  if (!isConnected || !address || !walletClient) {
    return {
      wallet: null,
      isConnected: false,
      address: undefined,
      signer: null,
    };
  }

  // Create HederaWallet compatible object
  // Note: We use a dummy private key since wagmi doesn't expose it
  const dummyPrivateKey = PrivateKey.generateED25519();
  const wallet: HederaWallet = {
    accountId: address, // EVM address works for Hedera EVM
    privateKey: dummyPrivateKey, // Dummy - wagmi uses walletClient for signing
    publicKey: address,
  };

  // Store wagmi-specific data
  (wallet as any).wagmiAddress = address;
  (wallet as any).walletClient = walletClient;
  (wallet as any).provider = 'wagmi';
  (wallet as any).isEVM = true;
  (wallet as any).evmAddress = address;

  return {
    wallet,
    isConnected: true,
    address,
    signer: walletClient,
  };
}

