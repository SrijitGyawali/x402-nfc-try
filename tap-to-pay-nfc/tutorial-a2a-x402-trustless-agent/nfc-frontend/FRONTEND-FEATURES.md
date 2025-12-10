# Frontend Features - NFC Payment Wallet

## ✅ Complete Payment Flow

The frontend includes a **complete buyer mobile wallet** with the following features:

### 1. **Wallet Connection** (`WalletConnection.tsx`)
- ✅ Connect to **MetaMask** via wagmi (real wallet connection)
- ✅ Connect to **HashPack** via HashConnect
- ✅ Auto-switch to Hedera network (Testnet/Mainnet)
- ✅ Display connected wallet address and chain ID
- ✅ Disconnect functionality

### 2. **QR Code Scanner** (`QRScanner.tsx`)
- ✅ **Camera scanning** - Real-time QR code scanning using device camera
- ✅ **File upload** - Upload QR code image file
- ✅ **Manual input** - Enter QR code data manually (for testing)
- ✅ Parses payment request: `{agentAddress, amount, tokenId, chainId, agentId}`

### 3. **Payment Processor** (`PaymentProcessor.tsx`)
- ✅ Displays payment details (agent address, amount, token ID, chain ID)
- ✅ Integrates with **wagmi wallet** (MetaMask) or **custom wallet** (HashPack)
- ✅ Creates payment request with wallet provider info
- ✅ Sends payment to backend `/api/payment` endpoint
- ✅ Handles payment processing states (loading, success, error)

### 4. **Payment Confirmation** (`PaymentConfirmation.tsx`)
- ✅ Shows transaction hash/ID
- ✅ Displays payment status (confirmed, pending, failed)
- ✅ Shows timestamp
- ✅ Success message for confirmed payments

## 📱 User Flow

1. **Connect Wallet** → User clicks "Connect Wallet" button
   - MetaMask popup appears
   - User approves connection
   - Wallet address displayed

2. **Scan QR Code** → User scans merchant's payment QR code
   - Options: Camera, File Upload, or Manual Input
   - QR code parsed: `{agentAddress, amount, tokenId, chainId}`

3. **Review & Pay** → Payment details displayed
   - Shows agent address, amount, token ID
   - User clicks "Confirm Payment"
   - Payment sent to backend

4. **Confirmation** → Transaction result displayed
   - Transaction hash shown
   - Status: confirmed/pending/failed
   - User clicks "Done" to start new payment

## 🔧 Technical Implementation

### Wallet Integration
- **wagmi** for MetaMask/EVM wallets (real wallet connections)
- **HashConnect** for HashPack wallet
- **Hedera SDK** for Hedera-native operations

### Backend Integration
- Sends payment requests to `/api/payment` endpoint
- Backend handles:
  - Transaction signing (for MetaMask/HashPack)
  - HTS transfer execution
  - Mirror Node verification
  - Reputation updates

### Payment Request Format
```typescript
{
  agentAddress: string;
  amount: string;
  tokenId: string;
  chainId: string;
  agentId?: string;
  provider: 'wagmi' | 'hashpack' | 'metamask' | 'privatekey';
  evmAddress?: string; // For MetaMask/wagmi
  hashconnectData?: {...}; // For HashPack
}
```

## 🎨 UI Features

- **Flow indicator** showing current step (Connect → Scan → Pay)
- **Responsive design** for mobile and desktop
- **Error handling** with user-friendly messages
- **Loading states** during operations
- **Modern Material Design** styling

## 🚀 How to Use

1. **Start the frontend:**
   ```bash
   cd nfc-frontend
   npm install
   npm run dev
   ```

2. **Connect wallet:**
   - Click "Connect Wallet" button
   - Approve MetaMask connection

3. **Scan QR code:**
   - Click "Start Camera Scan" (or upload file/manual input)
   - Point camera at merchant's QR code

4. **Make payment:**
   - Review payment details
   - Click "Confirm Payment"
   - Wait for confirmation

## 📝 Environment Variables

Create `.env` file:
```env
VITE_HEDERA_NETWORK=testnet
VITE_BACKEND_URL=http://localhost:4022
```

## ✅ All Features Complete

The frontend is **fully functional** and ready to:
- ✅ Connect to real wallets (MetaMask, HashPack)
- ✅ Scan payment QR codes
- ✅ Process payments
- ✅ Display confirmations
- ✅ Integrate with backend payment processor



