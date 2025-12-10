"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settle = settle;
exports.sendSignedTransaction = sendSignedTransaction;
exports.confirmSignedTransaction = confirmSignedTransaction;
exports.sendAndConfirmSignedTransaction = sendAndConfirmSignedTransaction;
const kit_1 = require("@solana/kit");
const svm_1 = require("../../../../shared/svm");
const rpc_1 = require("../../../../shared/svm/rpc");
const transaction_confirmation_1 = require("@solana/transaction-confirmation");
const verify_1 = require("./verify");
/**
 * Settle the payment payload against the payment requirements.
 * TODO: handle durable nonce lifetime transactions
 *
 * @param signer - The signer that will sign the transaction
 * @param payload - The payment payload to settle
 * @param paymentRequirements - The payment requirements to settle against
 * @param config - Optional configuration for X402 operations (e.g., custom RPC URLs)
 * @returns A SettleResponse indicating if the payment is settled and any error reason
 */
async function settle(signer, payload, paymentRequirements, config) {
    const verifyResponse = await (0, verify_1.verify)(signer, payload, paymentRequirements, config);
    if (!verifyResponse.isValid) {
        return {
            success: false,
            errorReason: verifyResponse.invalidReason,
            network: payload.network,
            transaction: "",
        };
    }
    const svmPayload = payload.payload;
    const decodedTransaction = (0, svm_1.decodeTransactionFromPayload)(svmPayload);
    const signedTransaction = await (0, kit_1.signTransaction)([signer.keyPair], decodedTransaction);
    const payer = (0, svm_1.getTokenPayerFromTransaction)(decodedTransaction);
    const rpc = (0, rpc_1.getRpcClient)(paymentRequirements.network, config?.svmConfig?.rpcUrl);
    const rpcSubscriptions = (0, rpc_1.getRpcSubscriptions)(paymentRequirements.network, config?.svmConfig?.rpcUrl);
    try {
        const { success, errorReason, signature } = await sendAndConfirmSignedTransaction(signedTransaction, rpc, rpcSubscriptions);
        return {
            success,
            errorReason,
            payer,
            transaction: signature,
            network: payload.network,
        };
    }
    catch (error) {
        console.error("Unexpected error during transaction settlement:", error);
        return {
            success: false,
            errorReason: "unexpected_settle_error",
            network: payload.network,
            transaction: (0, kit_1.getSignatureFromTransaction)(signedTransaction),
            payer,
        };
    }
}
/**
 * Send a signed transaction to the RPC.
 * TODO: should this be moved to the shared/svm/rpc.ts file?
 *
 * @param signedTransaction - The signed transaction to send
 * @param rpc - The RPC client to use to send the transaction
 * @param sendTxConfig - The configuration for the transaction send
 * @returns The signature of the sent transaction
 */
async function sendSignedTransaction(signedTransaction, rpc, sendTxConfig = {
    skipPreflight: true,
    encoding: "base64",
}) {
    const base64EncodedTransaction = (0, kit_1.getBase64EncodedWireTransaction)(signedTransaction);
    return await rpc.sendTransaction(base64EncodedTransaction, sendTxConfig).send();
}
/**
 * Confirm a signed transaction.
 * TODO: can some of this be refactored to be moved to the shared/svm/rpc.ts file?
 * TODO: should the commitment and the timeout be passed in as parameters?
 *
 * @param signedTransaction - The signed transaction to confirm
 * @param rpc - The RPC client to use to confirm the transaction
 * @param rpcSubscriptions - The RPC subscriptions to use to confirm the transaction
 * @returns The success and signature of the confirmed transaction
 */
async function confirmSignedTransaction(signedTransaction, rpc, rpcSubscriptions) {
    // get the signature from the signed transaction
    const signature = (0, kit_1.getSignatureFromTransaction)(signedTransaction);
    // set a timeout for the transaction confirmation
    const abortController = new AbortController();
    const timeout = setTimeout(() => {
        abortController.abort("Transaction confirmation timed out after 60 seconds");
    }, 60000);
    try {
        // decompile the transaction message to get the blockhash lifetime
        const compiledTransactionMessage = (0, kit_1.getCompiledTransactionMessageDecoder)().decode(signedTransaction.messageBytes);
        const decompiledTransactionMessage = await (0, kit_1.decompileTransactionMessageFetchingLookupTables)(compiledTransactionMessage, rpc);
        (0, kit_1.assertIsTransactionMessageWithBlockhashLifetime)(decompiledTransactionMessage);
        // add the blockhash lifetime to the signed transaction
        const signedTransactionWithBlockhashLifetime = {
            ...signedTransaction,
            lifetimeConstraint: decompiledTransactionMessage.lifetimeConstraint,
        };
        // create the config for the transaction confirmation
        const commitment = "confirmed";
        const getRecentSignatureConfirmationPromise = (0, transaction_confirmation_1.createRecentSignatureConfirmationPromiseFactory)({
            rpc,
            rpcSubscriptions,
        });
        const getBlockHeightExceedencePromise = (0, transaction_confirmation_1.createBlockHeightExceedencePromiseFactory)({
            rpc,
            rpcSubscriptions,
        });
        const config = {
            abortSignal: abortController.signal,
            commitment,
            getBlockHeightExceedencePromise,
            getRecentSignatureConfirmationPromise,
        };
        // wait for the transaction to be confirmed
        await (0, transaction_confirmation_1.waitForRecentTransactionConfirmation)({
            ...config,
            transaction: signedTransactionWithBlockhashLifetime,
        });
        // return the success and signature
        return {
            success: true,
            signature,
        };
    }
    catch (error) {
        console.error(error);
        // block height exceeded error
        if ((0, kit_1.isSolanaError)(error, kit_1.SOLANA_ERROR__BLOCK_HEIGHT_EXCEEDED)) {
            return {
                success: false,
                errorReason: "settle_exact_svm_block_height_exceeded",
                signature,
            };
        }
        // transaction confirmation timed out error
        else if (error instanceof DOMException && error.name === "AbortError") {
            return {
                success: false,
                errorReason: "settle_exact_svm_transaction_confirmation_timed_out",
                signature,
            };
        }
        // unexpected error
        else {
            throw error;
        }
    }
    finally {
        // clear the timeout
        clearTimeout(timeout);
    }
}
/**
 * Send and confirm a signed transaction.
 *
 * @param signedTransaction - The signed transaction to send and confirm
 * @param rpc - The RPC client to use to send and confirm the transaction
 * @param rpcSubscriptions - The RPC subscriptions to use to send and confirm the transaction
 * @returns The success and signature of the confirmed transaction
 */
async function sendAndConfirmSignedTransaction(signedTransaction, rpc, rpcSubscriptions) {
    await sendSignedTransaction(signedTransaction, rpc);
    return await confirmSignedTransaction(signedTransaction, rpc, rpcSubscriptions);
}
//# sourceMappingURL=settle.js.map