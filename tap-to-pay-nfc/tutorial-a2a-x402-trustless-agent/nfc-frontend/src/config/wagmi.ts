import { createConfig, http } from 'wagmi';
import { defineChain } from 'viem';
import { metaMask, injected } from 'wagmi/connectors';

// Hedera EVM Chain Configuration
export const hederaTestnet = defineChain({
  id: 296,
  name: 'Hedera Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'HBAR',
    symbol: 'HBAR',
  },
  rpcUrls: {
    default: {
      http: ['https://testnet.hashio.io/api'],
    },
  },
  blockExplorers: {
    default: {
      name: 'HashScan',
      url: 'https://hashscan.io/testnet',
    },
  },
  testnet: true,
});

export const hederaMainnet = defineChain({
  id: 295,
  name: 'Hedera Mainnet',
  nativeCurrency: {
    decimals: 18,
    name: 'HBAR',
    symbol: 'HBAR',
  },
  rpcUrls: {
    default: {
      http: ['https://mainnet.hashio.io/api'],
    },
  },
  blockExplorers: {
    default: {
      name: 'HashScan',
      url: 'https://hashscan.io',
    },
  },
  testnet: false,
});

// Get network from environment
const network = (import.meta.env.VITE_HEDERA_NETWORK || 'testnet') as 'testnet' | 'mainnet';
const hederaChain = network === 'testnet' ? hederaTestnet : hederaMainnet;

export const wagmiConfig = createConfig({
  chains: [hederaChain],
  connectors: [
    metaMask(),
    injected(), // For other injected wallets (Coinbase, etc.)
  ],
  transports: {
    [hederaChain.id]: http(),
  },
});

