"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeTransactionFromPayload = decodeTransactionFromPayload;
exports.getTokenPayerFromTransaction = getTokenPayerFromTransaction;
exports.signAndSimulateTransaction = signAndSimulateTransaction;
const kit_1 = require("@solana/kit");
const token_1 = require("@solana-program/token");
const token_2022_1 = require("@solana-program/token-2022");
/**
 * Given an object with a base64 encoded transaction, decode the
 * base64 encoded transaction into a solana transaction object.
 *
 * @param svmPayload - The SVM payload to decode
 * @returns The decoded transaction
 */
function decodeTransactionFromPayload(svmPayload) {
    try {
        const base64Encoder = (0, kit_1.getBase64Encoder)();
        const transactionBytes = base64Encoder.encode(svmPayload.transaction);
        const transactionDecoder = (0, kit_1.getTransactionDecoder)();
        return transactionDecoder.decode(transactionBytes);
    }
    catch (error) {
        console.error("error", error);
        throw new Error("invalid_exact_svm_payload_transaction");
    }
}
/**
 * Extract the token sender (owner of the source token account)
 * from the TransferChecked instruction.
 *
 * @param transaction - The transaction to extract the token payer from
 * @returns The token payer address as a base58 string
 */
function getTokenPayerFromTransaction(transaction) {
    const compiled = (0, kit_1.getCompiledTransactionMessageDecoder)().decode(transaction.messageBytes);
    const staticAccounts = compiled.staticAccounts ?? [];
    const instructions = compiled.instructions ?? [];
    for (const ix of instructions) {
        const programIndex = ix.programAddressIndex;
        const programAddress = staticAccounts[programIndex].toString();
        if (programAddress === token_1.TOKEN_PROGRAM_ADDRESS.toString() ||
            programAddress === token_2022_1.TOKEN_2022_PROGRAM_ADDRESS.toString()) {
            const accountIndices = ix.accountIndices ?? [];
            if (accountIndices.length >= 4) {
                // TransferChecked account order: [source, mint, destination, owner, ...]
                const ownerIndex = accountIndices[3];
                const ownerAddress = staticAccounts[ownerIndex].toString();
                if (ownerAddress)
                    return ownerAddress;
            }
        }
    }
    return "";
}
/**
 * Sign and simulate a transaction.
 *
 * @param signer - The signer that will sign the transaction
 * @param transaction - The transaction to sign and simulate
 * @param rpc - The RPC client to use to simulate the transaction
 * @returns The transaction simulation result
 */
async function signAndSimulateTransaction(signer, transaction, rpc) {
    // sign the transaction as the fee payer
    const signedTransaction = await (0, kit_1.partiallySignTransaction)([signer.keyPair], transaction);
    // serialize the signed transaction into a base64 encoded wire transaction
    const base64EncodedTransaction = (0, kit_1.getBase64EncodedWireTransaction)(signedTransaction);
    // simulate the transaction and verify that it will succeed
    const simulateTxConfig = {
        sigVerify: true,
        replaceRecentBlockhash: false,
        commitment: "confirmed",
        encoding: "base64",
        accounts: undefined,
        innerInstructions: undefined,
        minContextSlot: undefined,
    };
    const simulateResult = await rpc
        .simulateTransaction(base64EncodedTransaction, simulateTxConfig)
        .send();
    return simulateResult;
}
//# sourceMappingURL=transaction.js.map