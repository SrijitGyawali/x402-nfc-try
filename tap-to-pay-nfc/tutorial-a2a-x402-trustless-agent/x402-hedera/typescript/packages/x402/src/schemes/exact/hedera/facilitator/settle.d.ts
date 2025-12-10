import { SettleResponse, PaymentPayload, PaymentRequirements, ErrorReasons } from "../../../../types/verify";
import { Transaction, TransactionResponse } from "@hashgraph/sdk";
import { HederaSigner } from "../../../../shared/hedera";
/**
 * Settle the payment payload against the payment requirements.
 *
 * @param signer - The Hedera signer that will sign and submit the transaction
 * @param payload - The payment payload to settle
 * @param paymentRequirements - The payment requirements to settle against
 * @returns A SettleResponse indicating if the payment is settled and any error reason
 */
export declare function settle(signer: HederaSigner, payload: PaymentPayload, paymentRequirements: PaymentRequirements): Promise<SettleResponse>;
/**
 * Execute a Hedera transaction by adding facilitator signature and submitting to network
 *
 * @param transaction - The transaction to execute
 * @param signer - The facilitator signer
 * @returns The execution result with success status and transaction ID
 */
export declare function executeTransaction(transaction: Transaction, signer: HederaSigner): Promise<{
    success: boolean;
    errorReason?: (typeof ErrorReasons)[number];
    transactionId: string;
}>;
/**
 * Check transaction status with timeout
 *
 * @param transactionResponse - The transaction response from execution
 * @param client - The Hedera client
 * @param timeoutMs - Timeout in milliseconds (default: 30 seconds)
 * @returns The transaction receipt
 */
export declare function waitForTransactionWithTimeout(transactionResponse: TransactionResponse, client: any, timeoutMs?: number): Promise<any>;
//# sourceMappingURL=settle.d.ts.map