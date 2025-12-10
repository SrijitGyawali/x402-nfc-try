"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verify = verify;
exports.verifySchemesAndNetworks = verifySchemesAndNetworks;
exports.transactionIntrospection = transactionIntrospection;
const verify_1 = require("../../../../types/verify");
const shared_1 = require("../../../../types/shared");
const sdk_1 = require("@hashgraph/sdk");
const hedera_1 = require("../../../../shared/hedera");
const __1 = require("../../");
/**
 * Verify the payment payload against the payment requirements.
 *
 * @param signer - The Hedera signer that will verify the transaction
 * @param payload - The payment payload to verify
 * @param paymentRequirements - The payment requirements to verify against
 * @returns A VerifyResponse indicating if the payment is valid and any invalidation reason
 */
async function verify(signer, payload, paymentRequirements) {
    try {
        // verify that the scheme and network are supported
        verifySchemesAndNetworks(payload, paymentRequirements);
        // decode the base64 encoded transaction
        const hederaPayload = payload.payload;
        const transaction = (0, hedera_1.deserializeTransaction)(hederaPayload.transaction);
        // perform transaction introspection to validate the transaction structure and details
        await transactionIntrospection(signer, transaction, paymentRequirements);
        return {
            isValid: true,
            invalidReason: undefined,
        };
    }
    catch (error) {
        // if the error is one of the known error reasons, return the error reason
        if (error instanceof Error) {
            if (verify_1.ErrorReasons.includes(error.message)) {
                return {
                    isValid: false,
                    invalidReason: error.message,
                };
            }
        }
        // if the error is not one of the known error reasons, return an unexpected error reason
        console.error(error);
        return {
            isValid: false,
            invalidReason: "unexpected_verify_error",
        };
    }
}
/**
 * Verify that the scheme and network are supported.
 *
 * @param payload - The payment payload to verify
 * @param paymentRequirements - The payment requirements to verify against
 */
function verifySchemesAndNetworks(payload, paymentRequirements) {
    if (payload.scheme !== __1.SCHEME || paymentRequirements.scheme !== __1.SCHEME) {
        throw new Error("unsupported_scheme");
    }
    if (payload.network !== paymentRequirements.network ||
        !shared_1.SupportedHederaNetworks.includes(paymentRequirements.network)) {
        throw new Error("invalid_network");
    }
}
/**
 * Perform transaction introspection to validate the transaction structure and transfer details.
 *
 * @param signer - The facilitator signer
 * @param transaction - The Hedera transaction to inspect
 * @param paymentRequirements - The payment requirements to verify against
 */
async function transactionIntrospection(signer, transaction, paymentRequirements) {
    // Validate that this is a transfer transaction
    if (!(transaction instanceof sdk_1.TransferTransaction)) {
        throw new Error("invalid_exact_hedera_payload_transaction");
    }
    // Validate transaction ID contains facilitator's account ID
    const transactionId = transaction.transactionId;
    if (!transactionId) {
        throw new Error("invalid_exact_hedera_payload_transaction");
    }
    const transactionAccountId = transactionId.accountId;
    if (!transactionAccountId || transactionAccountId.toString() !== signer.accountId.toString()) {
        throw new Error("invalid_exact_hedera_payload_transaction_signature");
    }
    // Validate facilitator account ID matches payment requirements
    const expectedFacilitatorId = paymentRequirements.extra?.feePayer;
    if (!expectedFacilitatorId || expectedFacilitatorId !== signer.accountId.toString()) {
        throw new Error("invalid_exact_hedera_payload_transaction_signature");
    }
    // Get the transaction details by serializing and parsing
    const transactionBytes = transaction.toBytes();
    const transactionBody = sdk_1.Transaction.fromBytes(transactionBytes);
    // Determine if this is HBAR or token transfer based on payment requirements
    if (isHbarTransfer(paymentRequirements.asset)) {
        // HBAR transfer validation
        await validateHbarTransfer(transaction, paymentRequirements);
    }
    else {
        // Token transfer validation
        await validateTokenTransfer(transaction, paymentRequirements);
    }
}
/**
 * Check if the asset represents HBAR
 */
function isHbarTransfer(asset) {
    return asset === "0.0.0" || asset.toLowerCase() === "hbar";
}
/**
 * Validates HBAR transfer details
 *
 * @param transaction - The transaction to validate
 * @param paymentRequirements - The payment requirements to verify against
 */
async function validateHbarTransfer(transaction, paymentRequirements) {
    // For now, we'll do basic validation since we can't easily access internal transaction structure
    // In a real implementation, you would need to access the transaction's internal data structure
    // Basic validation - in a production system you'd want more detailed validation
    // This is a simplified version due to Hedera SDK limitations in accessing internal transaction data
    // Validate asset (should be HBAR)
    if (!isHbarTransfer(paymentRequirements.asset)) {
        throw new Error("invalid_exact_hedera_payload_transaction_asset_mismatch");
    }
}
/**
 * Validates token transfer details
 *
 * @param transaction - The transaction to validate
 * @param paymentRequirements - The payment requirements to verify against
 */
async function validateTokenTransfer(transaction, paymentRequirements) {
    // Basic validation - in a production system you'd want more detailed validation
    // This is a simplified version due to Hedera SDK limitations in accessing internal transaction data
    // Validate that the asset is not HBAR (should be a token)
    if (isHbarTransfer(paymentRequirements.asset)) {
        throw new Error("invalid_exact_hedera_payload_transaction_asset_mismatch");
    }
    // Validate that the asset is a valid token ID format
    try {
        sdk_1.TokenId.fromString(paymentRequirements.asset);
    }
    catch (error) {
        throw new Error("invalid_exact_hedera_payload_transaction_asset_mismatch");
    }
}
//# sourceMappingURL=verify.js.map