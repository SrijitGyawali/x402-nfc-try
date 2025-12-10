"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settle = settle;
exports.executeTransaction = executeTransaction;
exports.waitForTransactionWithTimeout = waitForTransactionWithTimeout;
const sdk_1 = require("@hashgraph/sdk");
const hedera_1 = require("../../../../shared/hedera");
const verify_1 = require("./verify");
/**
 * Settle the payment payload against the payment requirements.
 *
 * @param signer - The Hedera signer that will sign and submit the transaction
 * @param payload - The payment payload to settle
 * @param paymentRequirements - The payment requirements to settle against
 * @returns A SettleResponse indicating if the payment is settled and any error reason
 */
async function settle(signer, payload, paymentRequirements) {
    // First verify the payment
    const verifyResponse = await (0, verify_1.verify)(signer, payload, paymentRequirements);
    if (!verifyResponse.isValid) {
        return {
            success: false,
            errorReason: verifyResponse.invalidReason,
            network: payload.network,
            transaction: "",
        };
    }
    const hederaPayload = payload.payload;
    const transaction = (0, hedera_1.deserializeTransaction)(hederaPayload.transaction);
    const payer = signer.accountId.toString();
    try {
        const { success, errorReason, transactionId } = await executeTransaction(transaction, signer);
        return {
            success,
            errorReason,
            payer,
            transaction: transactionId,
            network: payload.network,
        };
    }
    catch (error) {
        console.error("Unexpected error during transaction settlement:", error);
        return {
            success: false,
            errorReason: "unexpected_settle_error",
            network: payload.network,
            transaction: "",
        };
    }
}
/**
 * Execute a Hedera transaction by adding facilitator signature and submitting to network
 *
 * @param transaction - The transaction to execute
 * @param signer - The facilitator signer
 * @returns The execution result with success status and transaction ID
 */
async function executeTransaction(transaction, signer) {
    try {
        // Add facilitator signature to the transaction
        const signedTransaction = await (0, hedera_1.addSignatureToTransaction)(transaction, signer);
        // Submit the transaction to the Hedera network
        const transactionResponse = await signedTransaction.execute(signer.client);
        // Wait for the transaction to be processed
        const receipt = await transactionResponse.getReceipt(signer.client);
        // Check if the transaction was successful
        if (receipt.status === sdk_1.Status.Success) {
            return {
                success: true,
                transactionId: transactionResponse.transactionId.toString(),
            };
        }
        else {
            return {
                success: false,
                errorReason: "settle_exact_hedera_transaction_failed",
                transactionId: transactionResponse.transactionId.toString(),
            };
        }
    }
    catch (error) {
        console.error("Transaction execution failed:", error);
        // Check for specific Hedera errors
        if (error instanceof Error) {
            if (error.message.includes("INSUFFICIENT_ACCOUNT_BALANCE")) {
                return {
                    success: false,
                    errorReason: "invalid_exact_hedera_payload_transaction_insufficient_balance",
                    transactionId: "",
                };
            }
            if (error.message.includes("timeout") || error.message.includes("TIMEOUT")) {
                return {
                    success: false,
                    errorReason: "settle_exact_hedera_transaction_confirmation_timeout",
                    transactionId: "",
                };
            }
        }
        return {
            success: false,
            errorReason: "settle_exact_hedera_transaction_failed",
            transactionId: "",
        };
    }
}
/**
 * Check transaction status with timeout
 *
 * @param transactionResponse - The transaction response from execution
 * @param client - The Hedera client
 * @param timeoutMs - Timeout in milliseconds (default: 30 seconds)
 * @returns The transaction receipt
 */
async function waitForTransactionWithTimeout(transactionResponse, client, timeoutMs = 30000) {
    return Promise.race([
        transactionResponse.getReceipt(client),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Transaction confirmation timeout")), timeoutMs)),
    ]);
}
//# sourceMappingURL=settle.js.map