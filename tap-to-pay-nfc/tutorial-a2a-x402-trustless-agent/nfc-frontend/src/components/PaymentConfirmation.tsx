import React from 'react';
import { PaymentConfirmation as PaymentConfirmationType } from '../types/payment';

interface PaymentConfirmationProps {
  confirmation: PaymentConfirmationType;
}

export function PaymentConfirmation({ confirmation }: PaymentConfirmationProps) {
  const getStatusColor = () => {
    switch (confirmation.status) {
      case 'confirmed':
        return '#4caf50';
      case 'pending':
        return '#ff9800';
      case 'failed':
        return '#f44336';
      default:
        return '#757575';
    }
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="payment-confirmation">
      <h2>Payment Confirmation</h2>
      <div className="confirmation-details">
        <div className="status-badge" style={{ backgroundColor: getStatusColor() }}>
          {confirmation.status.toUpperCase()}
        </div>
        <div className="detail-row">
          <label>Transaction Hash:</label>
          <span className="tx-hash">{confirmation.transactionHash}</span>
        </div>
        <div className="detail-row">
          <label>Timestamp:</label>
          <span>{formatTimestamp(confirmation.timestamp)}</span>
        </div>
      </div>
      {confirmation.status === 'confirmed' && (
        <div className="success-message">
          Payment settled successfully! Transaction confirmed on Hedera.
        </div>
      )}
    </div>
  );
}

