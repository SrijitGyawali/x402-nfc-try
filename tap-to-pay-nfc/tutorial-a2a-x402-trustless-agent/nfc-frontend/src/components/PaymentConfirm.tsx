import React, { useMemo, useState } from "react";
import type { PaymentRequest } from "../types";

interface PaymentConfirmProps {
  backendUrl: string;
  paymentRequest: PaymentRequest;
  onPaymentComplete: (result: { success: boolean; transactionId?: string; message?: string }) => void;
  onCancel: () => void;
}

export function PaymentConfirm(props: PaymentConfirmProps): JSX.Element {
  const { backendUrl, paymentRequest, onPaymentComplete, onCancel } = props;
  const [transactionId, setTransactionId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const amountDisplay = useMemo<string>(() => {
    return paymentRequest.amount;
  }, [paymentRequest.amount]);

  async function handleVerifyAndRecord(): Promise<void> {
    try {
      setLoading(true);
      setError(null);
      if (!transactionId) {
        setError("Please paste your Hedera Transaction ID after sending the payment in your wallet.");
        return;
      }
      // Verify
      const verifyRes = await fetch(`${backendUrl}/api/verify/${encodeURIComponent(transactionId)}`);
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || verifyJson.status !== "SUCCESS") {
        setError(verifyJson.error || "Transaction not confirmed yet. Try again in a few seconds.");
        return;
      }
      // Record + Reputation
      const recordRes = await fetch(`${backendUrl}/api/payment/record`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId,
          agentId: paymentRequest.paymentId ? undefined : undefined, // optional; map if you use agentId in QR
          buyerAddress: undefined, // optional EVM address for reputation
        }),
      });
      const recordJson = await recordRes.json();
      if (!recordRes.ok || !recordJson.success) {
        setError(recordJson.error || "Failed to record payment");
        return;
      }
      onPaymentComplete({
        success: true,
        transactionId,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ background: "#fff", padding: 16, borderRadius: 8 }}>
      <h3>Confirm Payment</h3>
      <div style={{ marginBottom: 12, color: "#333" }}>
        <div>Agent (pay to): {paymentRequest.agentAddress}</div>
        <div>Token: {paymentRequest.tokenId}</div>
        <div>Chain ID: {paymentRequest.chainId}</div>
        <div>Amount (smallest units): {amountDisplay}</div>
      </div>

      <ol style={{ margin: 0, paddingLeft: 18 }}>
        <li>Open your Hedera wallet (HashPack / Blade)</li>
        <li>Send a token transfer to the agent address above</li>
        <li>Paste the Transaction ID below and click Verify & Record</li>
      </ol>

      <div style={{ marginTop: 12 }}>
        <input
          type="text"
          placeholder="Paste Hedera Transaction ID (e.g., 0.0.123-1234567890-123456789)"
          value={transactionId}
          onChange={(e) => setTransactionId(e.target.value)}
          style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #ddd" }}
        />
      </div>

      {error && <div style={{ color: "crimson", marginTop: 8 }}>{error}</div>}

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button disabled={loading} onClick={handleVerifyAndRecord} style={{ padding: "10px 14px" }}>
          {loading ? "Verifying..." : "Verify & Record"}
        </button>
        <button disabled={loading} onClick={onCancel} style={{ padding: "10px 14px", background: "#eee" }}>
          Cancel
        </button>
      </div>
    </div>
  );
}




