export interface VerifyResponse {
  success: boolean;
  transactionId: string;
  status: string;
  consensusTimestamp?: string;
  result?: string;
  transfers?: Array<{ account: string; amount: number; tokenId?: string }>;
}

export interface RecordResponse {
  success: boolean;
  verified: boolean;
  transactionId: string;
  status: string;
  consensusTimestamp?: string;
  reputationUpdated?: boolean;
  feedbackTxHash?: string;
}

export async function verifyTransaction(backendUrl: string, transactionId: string): Promise<VerifyResponse> {
  const res = await fetch(`${backendUrl}/api/verify/${encodeURIComponent(transactionId)}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error || "Failed to verify transaction");
  return json as VerifyResponse;
}

export async function recordTransaction(
  backendUrl: string,
  body: { transactionId: string; agentId?: string; buyerAddress?: string }
): Promise<RecordResponse> {
  const res = await fetch(`${backendUrl}/api/payment/record`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error || "Failed to record transaction");
  return json as RecordResponse;
}




