## NFC Web Wallet (Hedera) - MVP

Minimal web wallet to scan merchant QR, display payment details, and verify/record payments using the existing backend.

### Setup

```bash
cd nfc-frontend
npm install
```

Create a `.env.local` (optional):

```
VITE_BACKEND_URL=http://localhost:4022
```

### Run

```bash
npm run dev
```

Open `http://localhost:5173` (default Vite port).

### Flow
- Scan merchant QR
- Manually send token transfer from your Hedera wallet
- Paste Transaction ID and click "Verify & Record"
- Backend verifies via Mirror Node and updates ERC-8004 reputation

# NFC Payment Wallet - Frontend

React frontend for the buyer mobile wallet that connects to Hedera-compatible wallets, scans QR codes for payment requests, and signs HTS transfers locally.

## Features

- **Wallet Connection**: Connect to Hedera wallet using private key and account ID
- **QR Code Scanning**: Parse payment requests from QR codes
- **HTS Transfer Signing**: Sign HTS transfers locally using Hedera SDK (non-custodial)
- **Payment Confirmation**: Display settlement confirmation with transaction hash and finality status

## Installation

```bash
cd nfc-frontend
npm install
```

## Configuration

Create a `.env` file in the `nfc-frontend` directory:

```env
VITE_HEDERA_NETWORK=testnet
VITE_HEDERA_MIRROR_NODE_URL=https://testnet.mirrornode.hedera.com
```

## Development

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## Build

```bash
npm run build
```

## Usage

1. **Connect Wallet**: Enter your Hedera account ID and private key (ECDSA format)
2. **Scan QR Code**: Use the manual input or upload QR image to parse payment request
3. **Review Payment**: Check payment details (agent address, amount, token ID, chain ID)
4. **Confirm Payment**: Sign and submit the HTS transfer transaction
5. **View Confirmation**: See transaction hash and confirmation status

## Wallet Integration

The frontend currently supports:
- **Direct Private Key**: Enter private key and account ID manually (fully implemented)

Optional integrations (can be added later):
- **HashPack**: Can be integrated when the official SDK is available
- **Blade Wallet**: Can be integrated when the official SDK is available
- **Ethers.js**: For Hedera EVM compatibility (already included)

## Payment Flow

1. QR code contains: `{agentAddress, amount, tokenId, chainId}`
2. User reviews payment details
3. Frontend signs HTS transfer using Hedera SDK locally
4. Transaction is submitted to Hedera network
5. Confirmation is displayed with transaction hash

## Notes

- Camera-based QR scanner is implemented using `html5-qrcode`
- EVM address to Account ID conversion requires mirror node queries
- Ensure the agent address in QR codes is in Account ID format (`0.0.xxxxx`) for HTS transfers
- All dependencies are compatible with React 18

