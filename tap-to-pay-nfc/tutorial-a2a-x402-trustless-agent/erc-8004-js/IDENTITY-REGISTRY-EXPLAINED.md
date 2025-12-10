# IdentityRegistry: How It Works

## Overview

The **IdentityRegistry** is an **ERC-721 NFT contract**. Each registered agent becomes an NFT token.

## How Agent IDs Are Generated

### 1. Agent ID = NFT Token ID

When you call `register()` or `registerWithURI()`:

```typescript
const { agentId } = await client.identity.register();
// agentId is the NFT token ID (e.g., 1, 2, 3, ...)
```

**The agentId IS the ERC-721 token ID**. The contract:
1. Mints a new NFT token
2. Assigns it an auto-incremented token ID (typically starting at 1)
3. Returns that token ID as the `agentId`

### 2. Contract Addresses

The contract addresses we deployed are:
- **IdentityRegistry**: `0x614138C7fF8bA11acD0508Ef23c26DD816a9d8AF`
- **ReputationRegistry**: `0x15cd31dC1Edf9Baf36553c2086E16f56C0c809Dc`
- **ValidationRegistry**: `0x7Bf6E55918764D77059a6C987A39D4CC38A1f090`

These are **deployed contract addresses on Hedera testnet** (chain ID 296).

### 3. How Addresses Are Generated

Contract addresses are generated during deployment:
- When you deploy a contract, Hedera/EVM generates a unique address
- The address is deterministic based on:
  - Deployer address
  - Nonce (transaction count from deployer)
  - Or CREATE2 (if using salt)

**Your deployed addresses are unique to your deployment transaction.**

## ERC-721 Functions Available

Since IdentityRegistry is ERC-721, you can use standard NFT functions:

```typescript
// Get owner of agent (NFT owner)
const owner = await client.identity.getOwner(agentId);

// Get token URI (agent metadata URI)
const uri = await client.identity.getTokenURI(agentId);

// Standard ERC-721 functions also work:
// - balanceOf(address) - How many agents an address owns
// - ownerOf(uint256) - Who owns a specific agent
// - transferFrom() - Transfer agent ownership
// - approve() - Approve someone to transfer your agent
```

## Agent Registration Flow

```
1. Call register() or registerWithURI()
   ↓
2. Contract mints new NFT (ERC-721)
   ↓
3. Token ID assigned (auto-incremented: 1, 2, 3, ...)
   ↓
4. Registered event emitted with agentId (token ID)
   ↓
5. Token URI set (if provided)
   ↓
6. Agent ID returned to caller
```

## Why We're Seeing Issues

The deployed contracts might be **proxy contracts** (we saw short bytecode). Proxy contracts:
- Delegate calls to implementation contracts
- May emit events differently
- May need special handling

### Solution: Check Transfer Event

Since it's ERC-721, we can also check for the `Transfer` event:
- `Transfer(address(0), owner, tokenId)` - Mint event
- This is the standard ERC-721 way to detect new tokens

The code now checks both:
1. `Registered` event (ERC-8004 specific)
2. `Transfer` event (ERC-721 standard fallback)

## Example: Complete Agent Identity

```typescript
// Register agent
const { agentId } = await client.identity.registerWithURI('ipfs://Qm...');

// Agent ID is the NFT token ID
console.log(`Agent ID (Token ID): ${agentId}`); // e.g., 1

// Get owner (who registered it)
const owner = await client.identity.getOwner(agentId);
console.log(`Owner: ${owner}`); // e.g., 0xfA6EE6a208fF52C640E0218E19657a335032b761

// Get token URI (agent metadata)
const uri = await client.identity.getTokenURI(agentId);
console.log(`Token URI: ${uri}`); // e.g., ipfs://Qm...

// Full agent identifier
const agentIdentifier = `eip155:296:${IDENTITY_REGISTRY}:${agentId}`;
console.log(`Agent Identifier: ${agentIdentifier}`);
// e.g., eip155:296:0x614138C7fF8bA11acD0508Ef23c26DD816a9d8AF:1
```

## Summary

- ✅ **IdentityRegistry = ERC-721 NFT Contract**
- ✅ **Agent ID = NFT Token ID** (auto-incremented: 1, 2, 3...)
- ✅ **Contract Address = Deployed Address** (unique to your deployment)
- ✅ **Each Agent = One NFT Token**
- ✅ **Agent Owner = NFT Owner**

The agent ID is **not randomly generated** - it's the sequential token ID from the ERC-721 contract's minting process.

