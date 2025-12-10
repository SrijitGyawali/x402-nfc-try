# 🎬 NFC Payment System - Demo Script

## Overview
This demo script walks through the complete NFC payment flow:
1. **Merchant** generates payment QR code
2. **Buyer** scans QR code and signs HTS transfer locally
3. Payment settles on Hedera in 3-5 seconds
4. Agent reputation increments on-chain
5. Mirror Node confirms transaction (audit trail)

**Estimated Time**: ~1 hour

---

## Prerequisites

### 1. Backend Setup
```bash
cd nfc-payment-processor
npm install
```

Create `.env` file:
```env
HEDERA_NETWORK=testnet
HEDERA_TESTNET_ACCOUNT_1=0.0.XXXXXX
HEDERA_TESTNET_PRIVATE_KEY_1=302e020100300506032b657004220420...
FACILITATOR_ACCOUNT_ID=0.0.XXXXXX
FACILITATOR_PRIVATE_KEY=302e020100300506032b657004220420...
IDENTITY_REGISTRY_ADDRESS=0x4c74ebd72921d537159ed2053f46c12a7d8e5923
REPUTATION_REGISTRY_ADDRESS=0x...
VALIDATION_REGISTRY_ADDRESS=0x...
PORT=4022
```

### 2. Frontend Setup
```bash
cd nfc-frontend
npm install
```

Create `.env` file:
```env
VITE_HEDERA_NETWORK=testnet
VITE_BACKEND_URL=http://localhost:4022
```

### 3. Start Services
```bash
# Terminal 1: Start Backend
cd nfc-payment-processor
npm run dev

# Terminal 2: Start Frontend
cd nfc-frontend
npm run dev
```

---

## Demo Flow

### Step 1: Merchant Generates Payment QR Code ⏱️ 5 min

**Location**: Frontend (Merchant/Agent View)

1. Open frontend: `http://localhost:5173`
2. Click **"🎨 Switch to Generator"**
3. Fill in payment details:
   ```
   Agent Address: 0x4c74ebd72921d537159ed2053f46c12a7d8e5923
   Amount: 1000000
   Token ID: 0.0.429274
   Chain ID: 296
   ```
4. Click **"Generate QR Code"**
5. QR code appears on screen
6. **Download QR Code** or **Copy JSON Data**

**Expected Result**: QR code image displayed with payment data

**Alternative**: Use Backend API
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

---

### Step 2: Buyer Connects Wallet ⏱️ 5 min

**Location**: Frontend (Buyer View)

1. Open frontend in a new tab/window: `http://localhost:5173`
2. Click **"Connect Wallet"** button
3. **MetaMask popup appears**
4. Approve connection
5. Wallet address displayed
6. Verify chain ID is **296** (Hedera Testnet)

**Expected Result**: 
- ✅ Wallet connected
- ✅ Address displayed (e.g., `0x1234...5678`)
- ✅ Chain ID: 296

**Note**: If MetaMask doesn't have Hedera Testnet, it will prompt to add it.

---

### Step 3: Buyer Scans QR Code ⏱️ 5 min

**Location**: Frontend (Buyer View)

1. Click **"📱 Switch to Scanner"** (if in Generator mode)
2. Choose scanning method:
   - **Option A**: Camera Scan
     - Click "Start Camera Scan"
     - Point camera at QR code
     - QR code automatically detected
   
   - **Option B**: File Upload
     - Click "Upload QR Image"
     - Select downloaded QR code image
   
   - **Option C**: Manual Input
     - Click "Enter QR Code Manually"
     - Paste JSON data:
     ```json
     {
       "agentAddress": "0x4c74ebd72921d537159ed2053f46c12a7d8e5923",
       "amount": "1000000",
       "tokenId": "0.0.429274",
       "chainId": 296
     }
     ```

**Expected Result**: 
- ✅ Payment details displayed:
  - Agent Address
  - Amount: 1000000
  - Token ID: 0.0.429274
  - Chain ID: 296

---

### Step 4: Buyer Reviews & Confirms Payment ⏱️ 5 min

**Location**: Frontend (Buyer View)

1. Review payment details in **PaymentProcessor** component
2. Verify:
   - ✅ Agent address is correct
   - ✅ Amount is correct
   - ✅ Token ID is correct
3. Click **"Confirm Payment"** button
4. **MetaMask popup appears** (if using MetaMask)
   - Review transaction details
   - Approve transaction
5. Payment processing starts

**Expected Result**: 
- ✅ "Processing..." state shown
- ✅ Transaction sent to backend

---

### Step 5: Backend Processes Payment ⏱️ 10 min

**Location**: Backend (`/api/payment` endpoint)

**What happens automatically:**

1. **Backend receives payment request**
   ```json
   {
     "agentAddress": "0x4c74ebd72921d537159ed2053f46c12a7d8e5923",
     "amount": "1000000",
     "tokenId": "0.0.429274",
     "buyerAddress": "0x...",
     "provider": "wagmi",
     "evmAddress": "0x...",
     "network": "hedera-testnet"
   }
   ```

2. **Backend creates HTS transfer transaction**
   - Uses `x402-hedera` SDK to create transfer
   - Signs transaction with facilitator account
   - Submits to Hedera network

3. **Transaction submitted to Hedera**
   - Transaction ID returned (e.g., `0.0.123456@1234567890.123456789`)
   - Transaction hash returned (e.g., `0xabc123...`)

4. **Mirror Node verification** (3-5 seconds)
   - Backend polls Mirror Node API
   - Waits for transaction confirmation
   - Verifies transaction status

5. **Reputation update**
   - Calculates reputation score based on payment amount
   - Submits feedback to ReputationRegistry
   - Agent reputation increments on-chain

**Check Backend Logs:**
```bash
# Terminal 1 (Backend)
Payment received: { agentAddress: '0x...', amount: '1000000' }
Creating HTS transfer...
Transaction submitted: 0.0.123456@1234567890.123456789
Waiting for Mirror Node confirmation...
Transaction confirmed! Status: SUCCESS
Updating agent reputation...
Reputation updated successfully!
```

**Expected Result**: 
- ✅ Transaction ID returned
- ✅ Transaction confirmed in 3-5 seconds
- ✅ Reputation updated on-chain

---

### Step 6: Payment Confirmation Displayed ⏱️ 2 min

**Location**: Frontend (Buyer View)

1. **PaymentConfirmation** component displays:
   - ✅ Transaction Hash/ID
   - ✅ Status: **CONFIRMED**
   - ✅ Timestamp
   - ✅ Success message: "Payment settled successfully! Transaction confirmed on Hedera."

2. Click **"Done"** button to start new payment

**Expected Result**: 
- ✅ Green status badge: "CONFIRMED"
- ✅ Transaction hash displayed
- ✅ Success message shown

---

### Step 7: Verify on Hedera Mirror Node ⏱️ 10 min

**Location**: Hedera Mirror Node API / HashScan

1. **Get Transaction Hash** from confirmation screen
2. **Query Mirror Node**:
   ```bash
   curl "https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.123456@1234567890.123456789"
   ```

3. **Verify on HashScan**:
   - Go to: `https://hashscan.io/testnet/transaction/0.0.123456@1234567890.123456789`
   - Verify:
     - ✅ Transaction status: SUCCESS
     - ✅ Token transfer details
     - ✅ From: Buyer address
     - ✅ To: Agent address
     - ✅ Amount: 1000000

4. **Verify Reputation Update**:
   - Query ReputationRegistry contract
   - Check agent's reputation score increased

**Expected Result**: 
- ✅ Transaction visible on HashScan
- ✅ Status: SUCCESS
- ✅ Token transfer confirmed
- ✅ Reputation score increased

---

## Complete Demo Checklist ✅

- [ ] Backend started and running
- [ ] Frontend started and running
- [ ] Merchant generates QR code
- [ ] Buyer connects wallet (MetaMask)
- [ ] Buyer scans QR code
- [ ] Payment details displayed
- [ ] Buyer confirms payment
- [ ] Transaction submitted to Hedera
- [ ] Transaction confirmed in 3-5 seconds
- [ ] Reputation updated on-chain
- [ ] Payment confirmation displayed
- [ ] Transaction verified on HashScan
- [ ] Reputation score verified

---

## Troubleshooting

### Issue: MetaMask not connecting
**Solution**: 
- Make sure MetaMask is installed and unlocked
- Refresh the page
- Check browser console for errors

### Issue: Transaction not confirming
**Solution**:
- Check backend logs for errors
- Verify Hedera network is accessible
- Check Mirror Node API status

### Issue: Reputation not updating
**Solution**:
- Verify ReputationRegistry contract address is correct
- Check backend logs for reputation update errors
- Verify facilitator has permission to submit feedback

### Issue: QR code not scanning
**Solution**:
- Use "Enter QR Code Manually" option
- Copy JSON data from generator
- Paste into manual input

---

## Expected Timeline

| Step | Duration | Status |
|------|----------|--------|
| Setup | 10 min | ⚙️ |
| Generate QR | 5 min | ✅ |
| Connect Wallet | 5 min | ✅ |
| Scan QR | 5 min | ✅ |
| Confirm Payment | 5 min | ✅ |
| Backend Processing | 10 min | ✅ |
| Confirmation Display | 2 min | ✅ |
| Mirror Node Verify | 10 min | ✅ |
| **Total** | **~1 hour** | ✅ |

---

## Success Criteria

✅ **Payment Flow Complete**
- Merchant generates QR code
- Buyer scans and signs transaction
- Payment settles on Hedera

✅ **Fast Settlement**
- Transaction confirms in 3-5 seconds
- Mirror Node verification successful

✅ **Reputation System**
- Agent reputation increments on-chain
- Feedback submitted to ReputationRegistry

✅ **Audit Trail**
- Transaction visible on HashScan
- All steps logged and verifiable

---

## Next Steps

After completing the demo:
1. Test with different payment amounts
2. Test with different tokens
3. Test reputation scoring algorithm
4. Test error scenarios (insufficient balance, etc.)
5. Deploy to Hedera Mainnet

---

## Demo Video Script

**Narrator**: "Welcome to the NFC Payment System demo. Today we'll demonstrate a complete trustless payment flow on Hedera."

**Scene 1**: "First, the merchant generates a payment QR code with payment details."

**Scene 2**: "The buyer connects their MetaMask wallet to the Hedera network."

**Scene 3**: "The buyer scans the QR code using their mobile device."

**Scene 4**: "The buyer reviews and confirms the payment, signing the transaction locally."

**Scene 5**: "The payment settles on Hedera in just 3-5 seconds, as we can see from the transaction confirmation."

**Scene 6**: "The agent's reputation is automatically updated on-chain, creating a trustless reputation system."

**Scene 7**: "Finally, we verify the transaction on HashScan, showing the complete audit trail."

**Closing**: "This demonstrates a complete, trustless payment system with fast settlement and on-chain reputation tracking."



