import React from "react";

interface TransactionResultProps {
  result: { success: boolean; message?: string; transactionId?: string };
  onReset: () => void;
}

export function TransactionResult(props: TransactionResultProps): JSX.Element {
  const { result, onReset } = props;
  return (
    <div style={{ background: "#fff", padding: 16, borderRadius: 8 }}>
      <h3>{result.success ? "Payment Complete" : "Payment Failed"}</h3>
      {result.transactionId && <div>Transaction ID: {result.transactionId}</div>}
      {result.message && <div>Message: {result.message}</div>}

      <div style={{ marginTop: 12 }}>
        <button onClick={onReset} style={{ padding: "10px 14px" }}>
          New Payment
        </button>
      </div>
    </div>
  );
}




