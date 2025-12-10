# 🚀 Demo Quick Start Guide

## Prerequisites Check

```bash
# 1. Check Node.js
node --version  # Should be v18+

# 2. Check npm
npm --version

# 3. Install dependencies
cd nfc-payment-processor && npm install
cd ../nfc-frontend && npm install
```

## Start Services (2 terminals)

### Terminal 1: Backend
```bash
cd nfc-payment-processor
npm run dev
# Should see: "Server running on http://localhost:4022"
```

### Terminal 2: Frontend
```bash
cd nfc-frontend
npm run dev
# Should see: "Local: http://localhost:5173"
```

## 5-Minute Demo Flow

### 1. Generate QR Code (30 seconds)
- Open: `http://localhost:5173`
- Click: **"🎨 Switch to Generator"**
- Click: **"Generate QR Code"** (uses defaults)
- QR code appears ✅

### 2. Connect Wallet (1 minute)
- Click: **"Connect Wallet"**
- Approve MetaMask popup
- Wallet connected ✅

### 3. Scan QR Code (30 seconds)
- Click: **"📱 Switch to Scanner"**
- Click: **"Enter QR Code Manually"**
- Paste JSON from generator
- Payment details shown ✅

### 4. Confirm Payment (1 minute)
- Click: **"Confirm Payment"**
- Approve MetaMask transaction
- Processing... ✅

### 5. Wait for Confirmation (2 minutes)
- Transaction confirms in 3-5 seconds
- Status: **CONFIRMED** ✅
- Transaction hash displayed ✅

## Verify on HashScan

1. Copy transaction hash from confirmation
2. Open: `https://hashscan.io/testnet/transaction/[TX_HASH]`
3. Verify transaction details ✅

## Troubleshooting

**Backend not starting?**
```bash
cd nfc-payment-processor
# Check .env file exists
# Check PORT 4022 is available
```

**Frontend not starting?**
```bash
cd nfc-frontend
# Check .env file exists
# Run: npm install
```

**MetaMask not connecting?**
- Make sure MetaMask is installed
- Unlock MetaMask
- Refresh page

**Transaction not confirming?**
- Check backend logs
- Verify Hedera network is accessible
- Check Mirror Node API

## Full Demo Script

See `DEMO-SCRIPT.md` for complete step-by-step guide.



