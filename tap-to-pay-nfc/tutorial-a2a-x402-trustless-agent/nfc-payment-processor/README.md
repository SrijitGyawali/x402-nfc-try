# NFC Payment Processor

Backend service for processing NFC payments with Hedera HTS transfers and ERC-8004 reputation integration.

## Features

- ✅ **QR Code Generation** - Generate QR codes with payment data
- ✅ **Webhook Endpoint** - Receive pre-signed transactions from NFC devices
- ✅ **Hedera SDK Integration** - Submit HTS transfers directly (no EIP-3009)
- ✅ **Mirror Node Verification** - Verify transactions via Hedera Mirror Node
- ✅ **Reputation Updates** - Update agent reputation on-chain after payment

## Installation

```bash
cd nfc-payment-processor
npm install
```

**Note**: This module imports from `x402-hedera` and `erc-8004-js` packages. If you encounter TypeScript build errors related to missing dependencies (like `zod`, `viem`), these are from the imported packages and won't affect runtime functionality. The code will work correctly when running with `ts-node` or after building with proper dependency resolution.

## Configuration

Create `.env` file:

```bash
# Server
PORT=4022

# Hedera Network
HEDERA_NETWORK=hedera-testnet
HEDERA_RPC_URL=https://testnet.hashio.io/api

# Facilitator (for submitting transactions)
FACILITATOR_PRIVATE_KEY=your_facilitator_private_key
FACILITATOR_ACCOUNT_ID=0.0.123456

# ERC-8004 Contracts (for reputation updates)
IDENTITY_REGISTRY=0x4c74ebd72921d537159ed2053f46c12a7d8e5923
REPUTATION_REGISTRY=0xc565edcba77e3abeade40bfd6cf6bf583b3293e0
VALIDATION_REGISTRY=0x18df085d85c586e9241e0cd121ca422f571c2da6

# ERC-8004 Signer (for reputation updates)
ERC8004_SIGNER_PRIVATE_KEY=your_signer_private_key
```

## Usage

### Start Server

```bash
npm start
# or
npm run dev  # with watch mode
```

### Generate QR Code

```bash
curl -X POST http://localhost:4022/api/qr/generate \
  -H "Content-Type: application/json" \
  -d '{
    "agentAddress": "0x4c74ebd72921d537159ed2053f46c12a7d8e5923",
    "amount": "1000000",
    "tokenId": "0.0.429274",
    "chainId": 296
  }'
```

### Process Payment Webhook

```bash
curl -X POST http://localhost:4022/webhook/payment \
  -H "Content-Type: application/json" \
  -d '{
    "paymentPayload": {
      "x402Version": 1,
      "scheme": "exact",
      "network": "hedera-testnet",
      "payload": {
        "transaction": "base64_encoded_transaction"
      }
    },
    "paymentRequirements": {
      "scheme": "exact",
      "network": "hedera-testnet",
      "payTo": "0.0.123456",
      "asset": "0.0.429274",
      "maxAmountRequired": "1000000"
    },
    "agentId": "253",
    "buyerAddress": "0x..."
  }'
```

### Verify Transaction

```bash
curl http://localhost:4022/api/verify/0.0.123456-1234567890-123456789?network=hedera-testnet
```

## API Endpoints

### `POST /api/qr/generate`
Generate QR code for payment

**Request:**
```json
{
  "agentAddress": "0x...",
  "amount": "1000000",
  "tokenId": "0.0.429274",
  "chainId": 296
}
```

**Response:**
```json
{
  "success": true,
  "qrCode": "data:image/png;base64,...",
  "data": { ... }
}
```

### `POST /webhook/payment`
Process payment webhook

**Request:**
```json
{
  "paymentPayload": { ... },
  "paymentRequirements": { ... },
  "agentId": "253",
  "buyerAddress": "0x..."
}
```

**Response:**
```json
{
  "success": true,
  "transactionId": "0.0.123-1234567890-123456789",
  "verified": true,
  "reputationUpdated": true,
  "feedbackTxHash": "0x..."
}
```

### `GET /api/verify/:transactionId`
Verify transaction via Mirror Node

**Response:**
```json
{
  "success": true,
  "status": "SUCCESS",
  "consensusTimestamp": "...",
  "transfers": [ ... ]
}
```

## Architecture

```
NFC Device
    ↓ (scans QR code)
    ↓ (creates pre-signed transaction)
    ↓ (POST to webhook)
Webhook Handler
    ↓ (settle payment)
Hedera SDK
    ↓ (submit transaction)
Hedera Network
    ↓ (verify via Mirror Node)
Mirror Node API
    ↓ (update reputation)
ERC-8004 ReputationRegistry
```

## Integration

This module integrates with:
- `x402-hedera` - Payment settlement via Hedera SDK
- `erc-8004-js` - Reputation updates on-chain
- Hedera Mirror Node - Transaction verification

## License

MIT

