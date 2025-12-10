# How the NFC Payment System Works

## 🏗️ System Architecture

The NFC payment system consists of **three main components**:

```
┌─────────────────────────────────────────────────────────────┐
│                    1. ERC-8004 Contracts                     │
│              (Identity, Reputation, Validation)              │
│                    Deployed on Hedera EVM                    │
└─────────────────────────────────────────────────────────────┘
                            ▲
                            │ Updates reputation
                            │
┌─────────────────────────────────────────────────────────────┐
│              2. Backend: NFC Payment Processor                │
│              (Node.js + Express + Hedera SDK)                 │
│  - QR Code Generator                                         │
│  - Webhook Handler                                           │
│  - Mirror Node Verifier                                      │
│  - Reputation Updater                                        │
└─────────────────────────────────────────────────────────────┘
         ▲                                    │
         │ Receives payment                    │ Sends webhook
         │                                    │
┌─────────────────────────────────────────────────────────────┐
│           3. Frontend: Buyer Mobile Wallet                    │
│              (React + Hedera SDK)                             │
│  - Wallet Connection                                          │
│  - QR Code Scanner                                            │
│  - HTS Transfer Signing                                       │
│  - Payment Confirmation                                       │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Complete Payment Flow

### Step 1: Agent Creates Payment QR Code

**Location**: Backend (`/api/qr/generate`)

1. Agent (merchant) calls the backend API to generate a QR code:
   ```json
   POST /api/qr/generate
   {
     "agentAddress": "0.0.123456",
     "amount": "100",
     "tokenId": "0.0.789012",
     "chainId": 296
   }
   ```

2. Backend generates QR code containing payment request:
   ```json
   {
     "agentAddress": "0.0.123456",
     "amount": "100",
     "tokenId": "0.0.789012",
     "chainId": 296
   }
   ```

3. QR code is displayed on agent's device (NFC terminal, tablet, etc.)

---

### Step 2: Buyer Scans QR Code

**Location**: Frontend (`QRScanner` component)

1. Buyer opens the mobile wallet app
2. Buyer connects wallet:
   - Enters Hedera account ID (e.g., `0.0.987654`)
   - Enters private key (ECDSA format)
   - Wallet is connected and ready

3. Buyer scans the QR code using:
   - **Camera scan** (real-time using `html5-qrcode`)
   - **File upload** (upload QR image)
   - **Manual input** (paste JSON data)

4. QR code is parsed to extract payment request:
   ```typescript
   {
     agentAddress: "0.0.123456",
     amount: "100",
     tokenId: "0.0.789012",
     chainId: "296"
   }
   ```

---

### Step 3: Buyer Reviews & Signs Payment

**Location**: Frontend (`PaymentProcessor` component)

1. Buyer reviews payment details:
   - Agent address
   - Amount
   - Token ID
   - Chain ID

2. Buyer clicks "Confirm Payment"

3. Frontend signs HTS transfer **locally** (non-custodial):
   ```typescript
   // Create Hedera client
   const client = createHederaClient('testnet');
   client.setOperator(wallet.accountId, wallet.privateKey);
   
   // Sign HTS transfer transaction
   const transaction = new TransferTransaction()
     .addTokenTransfer(tokenId, buyerAccountId, -amount)  // Buyer sends
     .addTokenTransfer(tokenId, agentAddress, amount)     // Agent receives
     .freezeWith(client);
   
   const signedTransaction = await transaction.sign(wallet.privateKey);
   const response = await signedTransaction.execute(client);
   ```

4. Transaction is submitted to Hedera network
5. Transaction ID is received (e.g., `0.0.123456@1234567890.123456789`)

---

### Step 4: Backend Receives Payment Webhook

**Location**: Backend (`/webhook/payment`)

**Note**: In the current implementation, the frontend signs and submits directly. For a webhook-based flow, the buyer would send the pre-signed transaction to the backend.

1. Buyer's device sends payment to backend:
   ```json
   POST /webhook/payment
   {
     "paymentPayload": { ... },
     "paymentRequirements": { ... },
     "agentId": "123",
     "buyerAddress": "0.0.987654"
   }
   ```

2. Backend validates the request

3. Backend processes payment using Hedera SDK:
   ```typescript
   // Create facilitator signer
   const facilitatorSigner = createHederaSigner(
     network,
     facilitatorPrivateKey,
     facilitatorAccountId
   );
   
   // Settle payment (submit HTS transfer)
   const settleResponse = await settle(
     facilitatorSigner,
     paymentPayload,
     paymentRequirements
   );
   ```

---

### Step 5: Transaction Verification

**Location**: Backend (`mirror-node-verifier.ts`)

1. Backend queries Hedera Mirror Node:
   ```typescript
   GET https://testnet.mirrornode.hedera.com/api/v1/transactions/{transactionId}
   ```

2. Mirror Node returns transaction status:
   ```json
   {
     "transactions": [{
       "result": "SUCCESS",
       "consensus_timestamp": "1234567890.123456789",
       "transfers": [
         { "account": "0.0.987654", "amount": -100 },
         { "account": "0.0.123456", "amount": 100 }
       ]
     }]
   }
   ```

3. Backend confirms transaction is successful

---

### Step 6: Update Agent Reputation

**Location**: Backend (`reputation-updater.ts`)

1. Backend calculates reputation score based on payment:
   ```typescript
   // Score = payment amount / 100 (example)
   const score = paymentAmount / 100n;
   ```

2. Backend submits feedback to ERC-8004 ReputationRegistry:
   ```typescript
   const erc8004Client = new ERC8004Client({ ... });
   
   await erc8004Client.reputation.submitFeedback({
     agentId: BigInt(agentId),
     feedbackGiver: buyerAddress,
     score: score,
     tags: ["payment", "settled"],
     metadata: {
       transactionHash: transactionId,
       amount: paymentAmount.toString()
     }
   });
   ```

3. Reputation is updated on-chain
4. Agent's reputation score increases

---

### Step 7: Payment Confirmation

**Location**: Frontend (`PaymentConfirmation` component)

1. Frontend displays confirmation:
   - Transaction hash/ID
   - Status (confirmed/pending/failed)
   - Timestamp
   - Success message

2. Buyer sees: "Payment settled successfully! Transaction confirmed on Hedera."

---

## 🔑 Key Components Explained

### 1. ERC-8004 Contracts

**Purpose**: Trustless agent identity and reputation system

- **IdentityRegistry**: Stores agent identities as ERC-721 NFTs
- **ReputationRegistry**: Tracks agent reputation scores from feedback
- **ValidationRegistry**: Validates agent credentials

**Location**: Deployed on Hedera EVM (testnet/mainnet)

---

### 2. Backend: NFC Payment Processor

**Purpose**: Process payments, verify transactions, update reputation

**Key Files**:
- `src/server.ts` - Express server with API endpoints
- `src/qr-generator.ts` - Generate/parse QR codes
- `src/webhook-handler.ts` - Process payment webhooks
- `src/mirror-node-verifier.ts` - Verify transactions via Mirror Node
- `src/reputation-updater.ts` - Update agent reputation

**API Endpoints**:
- `POST /api/qr/generate` - Generate payment QR code
- `POST /api/qr/parse` - Parse QR code data
- `POST /webhook/payment` - Process payment webhook
- `GET /api/verify/:transactionId` - Verify transaction
- `GET /health` - Health check

---

### 3. Frontend: Buyer Mobile Wallet

**Purpose**: Buyer interface for scanning QR codes and making payments

**Key Files**:
- `src/App.tsx` - Main app component
- `src/components/WalletConnection.tsx` - Connect Hedera wallet
- `src/components/QRScanner.tsx` - Scan QR codes
- `src/components/PaymentProcessor.tsx` - Process payments
- `src/components/PaymentConfirmation.tsx` - Show confirmation
- `src/utils/hedera.ts` - Hedera SDK utilities
- `src/hooks/useWallet.ts` - Wallet state management

---

## 🔐 Security Features

1. **Non-Custodial**: Private keys never leave the buyer's device
2. **Local Signing**: Transactions signed locally using Hedera SDK
3. **On-Chain Verification**: All transactions verified via Hedera Mirror Node
4. **Reputation System**: Agent reputation tracked on-chain via ERC-8004

---

## 📊 Data Flow Diagram

```
Agent Device                    Backend                    Buyer Wallet
     │                            │                            │
     │ 1. Generate QR              │                            │
     ├───────────────────────────>│                            │
     │                            │                            │
     │                            │ 2. Display QR             │
     │                            │<───────────────────────────┤
     │                            │                            │
     │                            │ 3. Scan QR                 │
     │                            ├───────────────────────────>│
     │                            │                            │
     │                            │ 4. Sign HTS Transfer       │
     │                            │    (locally)               │
     │                            │                            │
     │                            │ 5. Submit to Hedera        │
     │                            ├───────────────────────────>│
     │                            │                            │
     │                            │ 6. Verify via Mirror Node  │
     │                            │                            │
     │                            │ 7. Update Reputation       │
     │                            │    (ERC-8004)              │
     │                            │                            │
     │ 8. Payment Confirmed       │                            │
     │<───────────────────────────┤                            │
```

---

## 🚀 How to Run

### Backend
```bash
cd nfc-payment-processor
npm install
npm start
```

### Frontend
```bash
cd nfc-frontend
npm install
npm run dev
```

---

## 📝 Notes

- **HTS Transfers**: Uses Hedera Token Service (HTS) for token transfers, not EIP-3009
- **Mirror Node**: All transactions verified via Hedera Mirror Node API
- **Reputation**: Agent reputation automatically updated after successful payments
- **Network**: Supports both Hedera testnet and mainnet
- **QR Format**: Payment data encoded as JSON in QR code

---

## 🔄 Alternative Flow (Webhook-Based)

If you want to use webhooks instead of direct signing:

1. Buyer signs transaction locally but doesn't submit
2. Buyer sends pre-signed transaction to backend webhook
3. Backend submits transaction using facilitator account
4. Backend verifies and updates reputation

This allows the backend to handle transaction submission and provides more control over the payment process.

