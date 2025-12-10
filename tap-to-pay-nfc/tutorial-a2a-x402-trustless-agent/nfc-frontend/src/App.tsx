import React, { useMemo, useState } from "react";
import { QRScanner } from "./components/QRScanner";
import { PaymentConfirm } from "./components/PaymentConfirm";
import { TransactionResult } from "./components/TransactionResult";
import type { PaymentRequest } from "./types";

export function App(): JSX.Element {
  const [step, setStep] = useState<"scan" | "confirm" | "result">("scan");
  const [paymentRequest, setPaymentRequest] = useState<PaymentRequest | null>(null);
  const [result, setResult] = useState<{ success: boolean; message?: string; transactionId?: string } | null>(null);

  const backendUrl = useMemo<string>(() => {
    return import.meta.env.VITE_BACKEND_URL || "http://localhost:4022";
  }, []);

  function handleQRCodeDetected(request: PaymentRequest): void {
    setPaymentRequest(request);
    setStep("confirm");
  }

  function handlePaymentComplete(data: { success: boolean; transactionId?: string; message?: string }): void {
    setResult(data);
    setStep("result");
  }

  function resetFlow(): void {
    setStep("scan");
    setPaymentRequest(null);
    setResult(null);
  }

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 16 }}>
      <h2>NFC Web Wallet (Hedera)</h2>
      <div style={{ marginBottom: 8, color: "#666" }}>Backend: {backendUrl}</div>

      {step === "scan" && <QRScanner onQRCodeDetected={handleQRCodeDetected} />}

      {step === "confirm" && paymentRequest && (
        <PaymentConfirm
          backendUrl={backendUrl}
          paymentRequest={paymentRequest}
          onPaymentComplete={handlePaymentComplete}
          onCancel={resetFlow}
        />
      )}

      {step === "result" && result && (
        <TransactionResult
          result={result}
          onReset={resetFlow}
        />
      )}
    </div>
  );
}

