import React, { useCallback, useState } from "react";
import { QrReader } from "react-qr-reader";
import type { PaymentRequest } from "../types";

interface QRScannerProps {
  onQRCodeDetected: (request: PaymentRequest) => void;
}

export function QRScanner(props: QRScannerProps): JSX.Element {
  const { onQRCodeDetected } = props;
  const [error, setError] = useState<string | null>(null);

  const handleResult = useCallback(
    (data: string | null) => {
      if (!data) return;
      try {
        // Expect base64-encoded JSON or raw JSON
        let jsonString = data;
        try {
          // Try base64 decode
          jsonString = atob(data);
        } catch {
          // Not base64, assume plain JSON
        }
        const parsed = JSON.parse(jsonString) as PaymentRequest;
        if (!parsed.agentAddress || !parsed.amount || !parsed.tokenId || typeof parsed.chainId !== "number") {
          setError("Invalid QR payload");
          return;
        }
        onQRCodeDetected(parsed);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to parse QR");
      }
    },
    [onQRCodeDetected]
  );

  return (
    <div>
      <h3>Scan Merchant QR</h3>
      <div style={{ width: 320, height: 320, background: "#0000000d" }}>
        <QrReader
          constraints={{ facingMode: "environment" }}
          onResult={(result, err) => {
            if (result?.getText) {
              handleResult(result.getText());
            } else if (result?.text) {
              handleResult(result.text);
            } else if (typeof (result as any) === "string") {
              handleResult(result as unknown as string);
            }
            if (err) {
              // ignore continuous camera errors
            }
          }}
          scanDelay={250}
          videoStyle={{ width: "100%", height: "100%" }}
          containerStyle={{ width: "100%", height: "100%" }}
        />
      </div>
      {error && <div style={{ color: "crimson", marginTop: 8 }}>{error}</div>}
    </div>
  );
}

