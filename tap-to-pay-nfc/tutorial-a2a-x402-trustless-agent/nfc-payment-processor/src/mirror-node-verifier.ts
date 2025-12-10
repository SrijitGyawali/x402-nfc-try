/**
 * Hedera Mirror Node Transaction Verifier
 *
 * Verifies transactions via Hedera Mirror Node API
 * Queries transaction by hash and checks confirmation status
 *
 * Note: This module is intentionally decoupled from x402-hedera to avoid pulling
 * in '@hashgraph/sdk' at server startup. We inline the Mirror Node URL helper.
 */

export interface TransactionStatus {
  transactionId: string;
  status: "SUCCESS" | "FAILED" | "PENDING" | "UNKNOWN";
  consensusTimestamp?: string;
  result?: string;
  transfers?: Array<{
    account: string;
    amount: number;
    tokenId?: string;
  }>;
}

/**
 * Verify transaction via Hedera Mirror Node
 * 
 * @param txHash - Transaction hash (format: shard.realm.num-sss.nnn)
 * @param network - Network identifier ("hedera-testnet" or "hedera-mainnet")
 * @param timeoutMs - Timeout in milliseconds (default: 30000)
 * @returns Transaction status
 * 
 * @example
 * ```typescript
 * const status = await verifyTransactionViaMirrorNode(
 *   "0.0.123456-1234567890-123456789",
 *   "hedera-testnet"
 * );
 * ```
 */
export async function verifyTransactionViaMirrorNode(
  txHash: string,
  network: string,
  timeoutMs: number = 30000
): Promise<TransactionStatus> {
  const mirrorUrl = getMirrorNodeUrlInline(network);
  
  // Convert transaction hash to Mirror Node format if needed
  // Mirror Node expects: shard.realm.num-sss.nnn format
  const txId = normalizeTransactionId(txHash);
  
  const startTime = Date.now();
  const maxAttempts = 10;
  const delayMs = 2000; // 2 seconds between attempts

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      // Check if timeout exceeded
      if (Date.now() - startTime > timeoutMs) {
        throw new Error("Transaction verification timeout");
      }

      // Query Mirror Node API
      const response = await fetch(`${mirrorUrl}/api/v1/transactions/${txId}`);
      
      if (response.status === 404) {
        // Transaction not found yet, wait and retry
        if (attempt < maxAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
          continue;
        }
        return {
          transactionId: txId,
          status: "PENDING",
        };
      }

      if (!response.ok) {
        throw new Error(`Mirror Node API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json() as any;
      const transactions = data.transactions || [];

      if (transactions.length === 0) {
        return {
          transactionId: txId,
          status: "PENDING",
        };
      }

      // Get the first transaction (most recent)
      const tx = transactions[0];
      const result = tx.result || "UNKNOWN";
      const status = result === "SUCCESS" ? "SUCCESS" : result === "FAILED" ? "FAILED" : "PENDING";

      // Extract transfers if available
      const transfers: TransactionStatus["transfers"] = [];
      if (tx.transfers && Array.isArray(tx.transfers)) {
        for (const transfer of tx.transfers) {
          transfers.push({
            account: transfer.account || "",
            amount: parseInt(transfer.amount || "0"),
            tokenId: transfer.token_id || undefined,
          });
        }
      }

      return {
        transactionId: txId,
        status,
        consensusTimestamp: tx.consensus_timestamp,
        result: tx.result,
        transfers,
      };
    } catch (error) {
      if (attempt === maxAttempts - 1) {
        throw new Error(
          `Failed to verify transaction after ${maxAttempts} attempts: ${error instanceof Error ? error.message : "Unknown error"}`
        );
      }
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  return {
    transactionId: txId,
    status: "PENDING",
  };
}

/**
 * Resolve Mirror Node base URL for given network.
 * Accepts "hedera-testnet" | "hedera-mainnet" | fallbacks.
 */
function getMirrorNodeUrlInline(network: string): string {
  const n = (network || "").toLowerCase();
  if (n.includes("mainnet")) {
    return "https://mainnet-public.mirrornode.hedera.com";
  }
  // default to testnet
  return "https://testnet.mirrornode.hedera.com";
}

/**
 * Normalize transaction ID to Mirror Node format
 * Handles different transaction ID formats
 * 
 * @param txHash - Transaction hash in various formats
 * @returns Normalized transaction ID
 */
function normalizeTransactionId(txHash: string): string {
  // If already in correct format (shard.realm.num-sss.nnn), return as is
  if (/^\d+\.\d+\.\d+-\d+\.\d+$/.test(txHash)) {
    return txHash;
  }

  // If it's a hex hash (0x...), we need to query by transaction ID from receipt
  // For now, assume it's already in the correct format or throw error
  if (txHash.startsWith("0x")) {
    throw new Error(
      "Hex transaction hashes are not directly queryable via Mirror Node. " +
      "Use transaction ID format: shard.realm.num-sss.nnn"
    );
  }

  return txHash;
}

/**
 * Get transaction by transaction ID (from TransactionResponse)
 * 
 * @param transactionId - Transaction ID in format: shard.realm.num-sss.nnn
 * @param network - Network identifier
 * @returns Transaction status
 */
export async function getTransactionById(
  transactionId: string,
  network: string
): Promise<TransactionStatus> {
  return verifyTransactionViaMirrorNode(transactionId, network);
}

/**
 * Wait for transaction confirmation via Mirror Node
 * 
 * @param txHash - Transaction hash
 * @param network - Network identifier
 * @param maxWaitMs - Maximum wait time in milliseconds
 * @param pollIntervalMs - Polling interval in milliseconds
 * @returns Transaction status when confirmed
 */
export async function waitForTransactionConfirmation(
  txHash: string,
  network: string,
  maxWaitMs: number = 60000,
  pollIntervalMs: number = 2000
): Promise<TransactionStatus> {
  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitMs) {
    const status = await verifyTransactionViaMirrorNode(txHash, network, pollIntervalMs * 2);

    if (status.status === "SUCCESS" || status.status === "FAILED") {
      return status;
    }

    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
  }

  throw new Error(`Transaction confirmation timeout after ${maxWaitMs}ms`);
}

