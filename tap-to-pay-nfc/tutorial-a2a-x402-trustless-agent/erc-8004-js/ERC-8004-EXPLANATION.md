# ERC-8004-JS: How It Works and Contract Usage

## Overview

`erc-8004-js` is a TypeScript SDK that provides a simple interface to interact with ERC-8004 Trustless Agents protocol contracts. The protocol uses three core smart contracts:

1. **Identity Registry** - Manages agent registration and identity (ERC-721 based)
2. **Reputation Registry** - Handles feedback and reputation scoring
3. **Validation Registry** - Manages validation requests and responses

## Architecture

### Adapter Pattern

The SDK uses an **adapter pattern** to support multiple blockchain libraries (ethers.js, viem, etc.) without being tied to a specific implementation:

```typescript
// Adapter interface (src/adapters/types.ts)
interface BlockchainAdapter {
  call(contractAddress, abi, functionName, args): Promise<any>      // Read operations
  send(contractAddress, abi, functionName, args): Promise<result>    // Write operations
  getAddress(): Promise<string | null>
  getChainId(): Promise<number>
  signMessage(message): Promise<string>
  signTypedData(domain, types, value): Promise<string>
}
```

### How Contracts Are Used

1. **ABI Files**: Contract ABIs are stored in `src/abis/`:
   - `IdentityRegistry.json`
   - `ReputationRegistry.json`
   - `ValidationRegistry.json`

2. **Client Classes**: Each registry has a dedicated client:
   - `IdentityClient` - Agent registration, metadata management
   - `ReputationClient` - Feedback submission, reputation queries
   - `ValidationClient` - Validation requests/responses

3. **Contract Interaction Flow**:
   ```
   User Code
      ↓
   ERC8004Client (or individual clients)
      ↓
   BlockchainAdapter (ethers/viem)
      ↓
   Smart Contract (via RPC)
   ```

### Example: How Identity Registration Works

```typescript
// 1. User calls client method
await client.identity.registerWithURI('ipfs://Qm...')

// 2. IdentityClient uses adapter to send transaction
// (src/IdentityClient.ts:46-60)
const result = await this.adapter.send(
  this.contractAddress,           // Contract address
  IdentityRegistryABI,            // ABI from JSON file
  'register(string)',             // Function name
  [tokenURI]                      // Function arguments
);

// 3. Adapter (e.g., EthersAdapter) creates contract instance
// (src/adapters/ethers.ts:27-38)
const contract = new Contract(contractAddress, abi, signer);
const tx = await contract[functionName](...args);
const receipt = await tx.wait();

// 4. Result is parsed and returned to user
return { agentId, txHash: receipt.hash };
```

## Getting Hedera Contracts

### Option 1: Use Existing Deployed Contracts

From the example file (`examples/testHedera.ts`), you can see testnet contract addresses:

```typescript
const IDENTITY_REGISTRY = "0x4c74ebd72921d537159ed2053f46c12a7d8e5923";
const REPUTATION_REGISTRY = "0xc565edcba77e3abeade40bfd6cf6bf583b3293e0";
const VALIDATION_REGISTRY = "0x18df085d85c586e9241e0cd121ca422f571c2da6";
```

**Note**: These are testnet addresses. For production, you'll need mainnet addresses or deploy your own.

### Option 2: Deploy Your Own Contracts

To deploy ERC-8004 contracts on Hedera:

1. **Get the Contract Source Code**:
   - ERC-8004 is an EIP specification: https://eips.ethereum.org/EIPS/eip-8004
   - You need to find or implement the Solidity contracts that comply with the spec
   - The contracts must implement the interfaces defined in the ABI files

2. **Compile Contracts**:
   - Use Solidity compiler (solc) or Hardhat/Truffle
   - Ensure the compiled ABIs match the ABI files in `src/abis/`

3. **Deploy to Hedera**:
   - Hedera supports EVM-compatible contracts
   - Use Hedera's JSON-RPC endpoint (similar to Ethereum)
   - Deploy via:
     - Hardhat with Hedera network config
     - Remix IDE (if it supports Hedera)
     - Direct deployment script using ethers.js/viem

4. **Deployment Example** (conceptual):
   ```typescript
   import { ethers } from 'ethers';
   
   const provider = new ethers.JsonRpcProvider('https://testnet.hashio.io/api');
   const signer = new ethers.Wallet(PRIVATE_KEY, provider);
   
   // Deploy IdentityRegistry
   const IdentityFactory = new ethers.ContractFactory(
     IdentityRegistryABI,
     IdentityRegistryBytecode,
     signer
   );
   const identityRegistry = await IdentityFactory.deploy();
   await identityRegistry.waitForDeployment();
   const identityAddress = await identityRegistry.getAddress();
   
   // Repeat for ReputationRegistry and ValidationRegistry
   // Note: ReputationRegistry and ValidationRegistry may need
   // the IdentityRegistry address as a constructor parameter
   ```

### Option 3: Find Community Deployments

- Check ERC-8004 GitHub repositories for deployment addresses
- Look for Hedera-specific ERC-8004 implementations
- Check Hedera ecosystem documentation

## Configuration

Once you have contract addresses, configure the client:

```typescript
import { ERC8004Client, EthersAdapter } from 'erc-8004-js';
import { ethers } from 'ethers';

// Connect to Hedera
const provider = new ethers.JsonRpcProvider(process.env.HEDERA_RPC_URL);
const signer = new ethers.Wallet(PRIVATE_KEY, provider);

// Create adapter
const adapter = new EthersAdapter(provider, signer);

// Initialize client with contract addresses
const client = new ERC8004Client({
  adapter,
  addresses: {
    identityRegistry: '0x...',    // Your Identity Registry address
    reputationRegistry: '0x...',  // Your Reputation Registry address
    validationRegistry: '0x...',  // Your Validation Registry address
    chainId: 296,                 // Hedera Testnet (295 for Mainnet)
  },
});
```

## Key Points

1. **Contract Independence**: The SDK doesn't include contract source code - only ABIs
2. **EVM Compatibility**: Hedera supports EVM, so standard Solidity contracts work
3. **Address Required**: You must provide deployed contract addresses
4. **Chain ID**: 
   - Hedera Testnet: `296`
   - Hedera Mainnet: `295`

## Next Steps

1. **For Testing**: Use the testnet addresses from `examples/testHedera.ts`
2. **For Production**: 
   - Deploy your own contracts, OR
   - Find official/mainnet deployments
   - Verify contract addresses match the ERC-8004 specification

## Resources

- [ERC-8004 Specification](https://eips.ethereum.org/EIPS/eip-8004)
- [Hedera EVM Documentation](https://docs.hedera.com/hedera/smart-contracts/)
- [Hedera JSON-RPC](https://docs.hedera.com/hedera/smart-contracts/json-rpc-connectivity/)

