import React, { useState } from 'react';
import QRCode from 'qrcode';
import { PaymentRequest } from '../types/payment';

interface QRGeneratorProps {
  onQRGenerated?: (qrDataUrl: string, paymentData: PaymentRequest) => void;
}

export function QRGenerator({ onQRGenerated }: QRGeneratorProps) {
  const [agentAddress, setAgentAddress] = useState('0x4c74ebd72921d537159ed2053f46c12a7d8e5923');
  const [amount, setAmount] = useState('1000000');
  const [tokenId, setTokenId] = useState('0.0.429274');
  const [chainId, setChainId] = useState('296');
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateQR = async () => {
    if (!agentAddress || !amount || !tokenId || !chainId) {
      setError('Please fill in all fields');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const paymentData: PaymentRequest = {
        agentAddress: agentAddress.trim(),
        amount: amount.trim(),
        tokenId: tokenId.trim(),
        chainId: chainId.trim(),
      };

      const jsonData = JSON.stringify(paymentData);
      const dataUrl = await QRCode.toDataURL(jsonData, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        width: 300,
        margin: 1,
      });

      setQrCodeUrl(dataUrl);
      if (onQRGenerated) {
        onQRGenerated(dataUrl, paymentData);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate QR code');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadQR = () => {
    if (!qrCodeUrl) return;
    const link = document.createElement('a');
    link.href = qrCodeUrl;
    link.download = `payment-qr-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="qr-generator">
      <h2>Generate Payment QR Code</h2>
      <p className="hint">Create a QR code for testing the payment flow</p>
      
      <div className="qr-form">
        <div className="form-group">
          <label>Agent Address:</label>
          <input
            type="text"
            value={agentAddress}
            onChange={(e) => setAgentAddress(e.target.value)}
            placeholder="0x4c74ebd72921d537159ed2053f46c12a7d8e5923"
          />
        </div>
        
        <div className="form-group">
          <label>Amount:</label>
          <input
            type="text"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="1000000"
          />
        </div>
        
        <div className="form-group">
          <label>Token ID:</label>
          <input
            type="text"
            value={tokenId}
            onChange={(e) => setTokenId(e.target.value)}
            placeholder="0.0.429274"
          />
        </div>
        
        <div className="form-group">
          <label>Chain ID:</label>
          <input
            type="text"
            value={chainId}
            onChange={(e) => setChainId(e.target.value)}
            placeholder="296"
          />
        </div>
        
        {error && <div className="error">{error}</div>}
        
        <button
          onClick={generateQR}
          disabled={isGenerating}
          className="btn-generate"
        >
          {isGenerating ? 'Generating...' : 'Generate QR Code'}
        </button>
      </div>

      {qrCodeUrl && (
        <div className="qr-result">
          <h3>Generated QR Code</h3>
          <div className="qr-image-container">
            <img src={qrCodeUrl} alt="Payment QR Code" className="qr-image" />
          </div>
          <div className="qr-actions">
            <button onClick={downloadQR} className="btn-download">
              Download QR Code
            </button>
            <button
              onClick={() => {
                const jsonData = JSON.stringify({
                  agentAddress,
                  amount,
                  tokenId,
                  chainId,
                });
                navigator.clipboard.writeText(jsonData);
                alert('QR data copied to clipboard!');
              }}
              className="btn-copy"
            >
              Copy JSON Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}



