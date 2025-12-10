# Proxy Contracts vs Implementation Contracts

## The Issue

When we extracted bytecode from `0x4c74ebd72921d537159ed2053f46c12a7d8e5923`, we got **proxy contract bytecode** (262 bytes), not the full implementation.

## What We Deployed

- **Your new contracts** (`0x6141...`) = Proxy contracts
- **Old contracts** (`0x4c74...`) = Full implementation contracts (or proxies pointing to verified implementations)

## Why HashScan Shows Different Status

### Old Contract (`0x4c74ebd72921d537159ed2053f46c12a7d8e5923`)
- ✅ **Verified** - Source code uploaded to HashScan
- ✅ **ERC-721 Detected** - HashScan recognizes the interface
- ✅ **Full Functionality** - Complete contract

### New Contract (`0x614138C7fF8bA11acD0508Ef23c26DD816a9d8AF`)
- ❌ **Not Verified** - No source code uploaded
- ❌ **ERC-721 Not Detected** - HashScan sees only proxy bytecode
- ⚠️ **Proxy Contract** - Delegates to implementation

## Proxy Contract Pattern (EIP-1967)

Proxy contracts use a delegatecall pattern:

```
User → Proxy Contract → Implementation Contract
         (262 bytes)      (Full bytecode)
```

The proxy:
1. Stores minimal code (delegation logic)
2. Points to implementation contract address
3. Forwards all calls to implementation
4. Events are emitted from proxy address

## Solutions

### Option 1: Use Verified Contracts (Recommended for Testing)
```typescript
// Use the verified testnet addresses
const IDENTITY_REGISTRY = "0x4c74ebd72921d537159ed2053f46c12a7d8e5923";
const REPUTATION_REGISTRY = "0xc565edcba77e3abeade40bfd6cf6bf583b3293e0";
const VALIDATION_REGISTRY = "0x18df085d85c586e9241e0cd121ca422f571c2da6";
```

### Option 2: Find Implementation Contract
To use your new proxy contracts, you need to:
1. Find the implementation contract address (stored in proxy storage)
2. Extract bytecode from implementation (not proxy)
3. Deploy the implementation
4. Or verify your proxy on HashScan

### Option 3: Get Full Implementation Source Code
1. Find ERC-8004 contract source code
2. Compile it yourself
3. Deploy full implementation (not proxy)
4. Verify on HashScan

## How to Check if Contract is Proxy

On HashScan, check:
- **Contract Code** - If very short (~262 bytes) = Proxy
- **Storage** - Look for EIP-1967 storage slots
- **Read Contract** - Try calling `implementation()` if available

## Current Status

- ✅ **Test file updated** to use verified contracts by default
- ✅ **Your proxy contracts deployed** (but need implementation)
- ⚠️ **Events not detected** - Proxy contracts may emit events differently

## Recommendation

**For testing**: Use the verified contracts (`0x4c74...`)
**For production**: Deploy full implementation contracts (not proxies)

