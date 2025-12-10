# Deploying ERC-8004 Contracts to Hedera

This guide explains how to deploy ERC-8004 contracts to the Hedera network.

## Prerequisites

1. **Hedera Account**: Create a Hedera account with ECDSA keys
2. **HBAR Balance**: Fund your account with HBAR for gas fees
3. **Contract Bytecode**: Get or compile the ERC-8004 contract bytecode
4. **Environment Setup**: Configure your `.env` file

## Step 1: Environment Configuration

Create or update your `.env` file:

```bash
# Hedera Network (testnet or mainnet)
HEDERA_NETWORK=testnet

# Hedera RPC URL (testnet)
HEDERA_RPC_URL=https://testnet.hashio.io/api

# Deployer Private Key (ECDSA format, without 0x prefix)
HEDERA_DEPLOYER_PRIVATE_KEY=your_private_key_here

# Or use existing test key
HEDERA_TESTNET_PRIVATE_KEY_1=your_private_key_here
```

### Getting Hedera RPC URLs

- **Testnet**: `https://testnet.hashio.io/api` (public) or use your own relay
- **Mainnet**: `https://mainnet.hashio.io/api` (public) or use your own relay

## Step 2: Get Contract Bytecode

You have four options:

### Option A: Extract Bytecode from Existing Deployments (EASIEST) ⭐

**This is the recommended approach!** Extract bytecode from already-deployed contracts on Hedera:

```bash
# Extract bytecode from testnet deployments
npm run extract-bytecode
```

This script will:
1. Connect to Hedera testnet
2. Query the existing deployed contracts (from `examples/testHedera.ts`)
3. Extract their bytecode
4. Save to `contracts/bytecode/` directory

**Prerequisites:**
- Just need RPC access (no private key needed for extraction)
- Contracts must already be deployed on the network

**Custom addresses:**
```bash
IDENTITY_REGISTRY=0x... REPUTATION_REGISTRY=0x... VALIDATION_REGISTRY=0x... npm run extract-bytecode
```

### Option B: Use Existing Deployed Contracts (No Deployment)

If contracts are already deployed on Hedera, you can use those addresses directly without deploying:

```typescript
// From examples/testHedera.ts
const IDENTITY_REGISTRY = "0x4c74ebd72921d537159ed2053f46c12a7d8e5923";
const REPUTATION_REGISTRY = "0xc565edcba77e3abeade40bfd6cf6bf583b3293e0";
const VALIDATION_REGISTRY = "0x18df085d85c586e9241e0cd121ca422f571c2da6";
```

**Note:** These are existing testnet addresses. If you need your own deployment, use Option A to extract bytecode and redeploy.

### Option C: Compile from Source

1. **Get Contract Source Code**:
   - Check the [ERC-8004 EIP](https://eips.ethereum.org/EIPS/eip-8004) for specification
   - Look for reference implementations in the ERC-8004 GitHub repositories
   - Or use the official implementation if available

2. **Compile Contracts**:
   ```bash
   # Using solc
   solc --bin --optimize IdentityRegistry.sol -o ./contracts/bytecode/
   solc --bin --optimize ReputationRegistry.sol -o ./contracts/bytecode/
   solc --bin --optimize ValidationRegistry.sol -o ./contracts/bytecode/
   ```

3. **Place Bytecode Files**:
   - Copy compiled `.bin` files to `contracts/bytecode/` directory
   - Files should be named: `IdentityRegistry.bin`, `ReputationRegistry.bin`, `ValidationRegistry.bin`

### Option D: Extract from Existing Deployment (Manual)

If you have access to an existing deployment:

1. Use HashScan to view the contract
2. Find the contract creation transaction
3. Extract the bytecode from the transaction data
4. Save it as a `.bin` file

## Step 3: Deploy Contracts

### Using the Deployment Script

```bash
# Install dependencies (if not already done)
npm install

# Run deployment script
npm run deploy:hedera

# Or directly with ts-node
ts-node scripts/deploy-to-hedera.ts
```

### Manual Deployment (Alternative)

If you prefer to deploy manually or customize:

```typescript
import { deployERC8004Contracts } from './scripts/deploy-to-hedera';

const result = await deployERC8004Contracts({
  network: 'testnet',
  privateKey: process.env.HEDERA_DEPLOYER_PRIVATE_KEY!,
  // Optional: provide bytecode directly
  // identityRegistryBytecode: '0x...',
  // reputationRegistryBytecode: '0x...',
  // validationRegistryBytecode: '0x...',
});

console.log('Deployed addresses:', result);
```

## Step 4: Verify Deployment

After deployment, the script will:

1. Display all contract addresses
2. Save addresses to `deployment-addresses.json`
3. Provide environment variable format for easy copy-paste

### Verify on HashScan

1. Visit [HashScan Testnet](https://hashscan.io/testnet) or [HashScan Mainnet](https://hashscan.io/mainnet)
2. Search for each contract address
3. Verify the contract code matches ERC-8004 specification

## Step 5: Update Configuration

Update your application configuration with the deployed addresses:

```typescript
// In your .env or config file
IDENTITY_REGISTRY=0x...
REPUTATION_REGISTRY=0x...
VALIDATION_REGISTRY=0x...

// In your code
import { ERC8004Client, EthersAdapter } from 'erc-8004-js';

const client = new ERC8004Client({
  adapter: new EthersAdapter(provider, signer),
  addresses: {
    identityRegistry: process.env.IDENTITY_REGISTRY!,
    reputationRegistry: process.env.REPUTATION_REGISTRY!,
    validationRegistry: process.env.VALIDATION_REGISTRY!,
    chainId: 296, // Testnet (295 for Mainnet)
  },
});
```

## Deployment Order

The contracts must be deployed in this order:

1. **IdentityRegistry** - No dependencies
2. **ReputationRegistry** - Needs IdentityRegistry address (constructor parameter)
3. **ValidationRegistry** - Needs IdentityRegistry address (constructor parameter)

The deployment script handles this automatically.

## Troubleshooting

### Insufficient Balance

```
Error: Insufficient balance. Please fund your account with HBAR.
```

**Solution**: Fund your Hedera account with HBAR using:
- Hedera Portal
- Exchange
- Faucet (for testnet)

### Bytecode Not Found

```
Error: Bytecode file not found: ./contracts/bytecode/IdentityRegistry.bin
```

**Solution**: 
- Place compiled bytecode files in `contracts/bytecode/` directory
- Or provide bytecode via environment variables
- Or use existing deployed contract addresses

### RPC Connection Issues

```
Error: Failed to connect to RPC endpoint
```

**Solution**:
- Check your RPC URL is correct
- Try a different public RPC endpoint
- Set up your own Hedera JSON-RPC relay
- Check network connectivity

### Contract Deployment Fails

```
Error: Contract deployment failed
```

**Solution**:
- Verify bytecode is valid and complete
- Check constructor arguments are correct
- Ensure account has sufficient HBAR
- Verify contract source matches ERC-8004 spec

## Network Information

### Hedera Testnet
- Chain ID: `296`
- RPC: `https://testnet.hashio.io/api`
- Explorer: https://hashscan.io/testnet

### Hedera Mainnet
- Chain ID: `295`
- RPC: `https://mainnet.hashio.io/api`
- Explorer: https://hashscan.io/mainnet

## Next Steps

After successful deployment:

1. **Test the Contracts**: Use `examples/testHedera.ts` to test functionality
2. **Update Documentation**: Document your deployment addresses
3. **Set Up Monitoring**: Monitor contract usage and events
4. **Security**: Review and audit your deployment

## Resources

- [ERC-8004 Specification](https://eips.ethereum.org/EIPS/eip-8004)
- [Hedera Smart Contracts Docs](https://docs.hedera.com/hedera/smart-contracts/)
- [Hedera JSON-RPC](https://docs.hedera.com/hedera/smart-contracts/json-rpc-connectivity/)
- [HashScan Explorer](https://hashscan.io/)

