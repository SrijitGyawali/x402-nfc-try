# Quick Start: Deploy ERC-8004 to Hedera

## Fastest Way to Deploy (3 Steps)

### Step 1: Extract Bytecode from Existing Contracts

Extract bytecode from already-deployed testnet contracts:

```bash
npm run extract-bytecode
```

This will:
- ✅ Connect to Hedera testnet
- ✅ Extract bytecode from existing deployments
- ✅ Save to `contracts/bytecode/` directory

**No private key needed for this step!**

### Step 2: Configure Environment

Create/update `.env` file:

```bash
HEDERA_NETWORK=testnet
HEDERA_RPC_URL=https://testnet.hashio.io/api
HEDERA_DEPLOYER_PRIVATE_KEY=your_private_key_here
```

### Step 3: Deploy

```bash
npm run deploy:hedera:testnet
```

That's it! 🎉

## What This Does

1. **Extract Bytecode**: Gets the actual contract bytecode from existing Hedera deployments
2. **Deploy New Instances**: Uses that bytecode to deploy your own contract instances
3. **Save Addresses**: Automatically saves deployment addresses to `deployment-addresses.json`

## Why This Works

- **ABIs** (in `src/abis/`) describe the contract interface
- **Bytecode** is the actual compiled contract code
- We can't generate bytecode from ABIs, but we CAN extract bytecode from deployed contracts
- Once we have bytecode, we can deploy new instances

## Next Steps

After deployment:

1. **Verify on HashScan**: Check your contracts at https://hashscan.io/testnet
2. **Test**: Use `examples/testHedera.ts` with your new addresses
3. **Update Config**: Use the new addresses in your application

## Troubleshooting

**"No bytecode found"**
- Contracts might not be deployed at those addresses
- Check RPC URL is correct
- Try different contract addresses

**"Insufficient balance"**
- Fund your Hedera account with HBAR
- Use testnet faucet if needed

**"Bytecode file not found"**
- Run `npm run extract-bytecode` first
- Check files exist in `contracts/bytecode/`

