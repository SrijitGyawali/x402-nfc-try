# Contract Bytecode Directory

This directory should contain the compiled bytecode files for ERC-8004 contracts.

## Required Files

Place the following bytecode files here:

- `IdentityRegistry.bin` - Compiled bytecode for IdentityRegistry contract
- `ReputationRegistry.bin` - Compiled bytecode for ReputationRegistry contract  
- `ValidationRegistry.bin` - Compiled bytecode for ValidationRegistry contract

## Getting Contract Bytecode

### Option 1: Compile from Source

If you have the Solidity source code:

1. Install Solidity compiler:
   ```bash
   npm install -g solc
   ```

2. Compile contracts:
   ```bash
   solc --bin IdentityRegistry.sol -o ./bytecode/
   solc --bin ReputationRegistry.sol -o ./bytecode/
   solc --bin ValidationRegistry.sol -o ./bytecode/
   ```

3. Copy the `.bin` files to this directory

### Option 2: Use Hardhat/Truffle

If using Hardhat or Truffle:

1. Compile contracts:
   ```bash
   npx hardhat compile
   # or
   truffle compile
   ```

2. Extract bytecode from `artifacts/` or `build/` directory

3. Save as `.bin` files in this directory

### Option 3: Get from Existing Deployment

If contracts are already deployed:

1. Use a block explorer (HashScan) to view the contract
2. Extract the bytecode from the contract creation transaction
3. Save it as a `.bin` file

## File Format

Each `.bin` file should contain:
- Hex-encoded bytecode (with or without `0x` prefix)
- No newlines or whitespace (or they will be trimmed)

Example:
```
0x608060405234801561001057600080fd5b50600436106100365760003560e01c8063...
```

## Notes

- The deployment script will automatically load these files
- If bytecode is provided via environment variables, those take precedence
- Constructor arguments are handled automatically (ReputationRegistry and ValidationRegistry typically need IdentityRegistry address)

