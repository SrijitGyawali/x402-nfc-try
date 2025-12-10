"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPaymentHeader = createPaymentHeader;
exports.createAndSignPayment = createAndSignPayment;
const utils_1 = require("../../utils");
const kit_1 = require("@solana/kit");
const token_2022_1 = require("@solana-program/token-2022");
const token_1 = require("@solana-program/token");
const compute_budget_1 = require("@solana-program/compute-budget");
const rpc_1 = require("../../../shared/svm/rpc");
/**
 * Creates and encodes a payment header for the given client and payment requirements.
 *
 * @param client - The signer instance used to create the payment header
 * @param x402Version - The version of the X402 protocol to use
 * @param paymentRequirements - The payment requirements containing scheme and network information
 * @param config - Optional configuration for X402 operations (e.g., custom RPC URLs)
 * @returns A promise that resolves to a base64 encoded payment header string
 */
async function createPaymentHeader(client, x402Version, paymentRequirements, config) {
    const paymentPayload = await createAndSignPayment(client, x402Version, paymentRequirements, config);
    return (0, utils_1.encodePayment)(paymentPayload);
}
/**
 * Creates and signs a payment for the given client and payment requirements.
 *
 * @param client - The signer instance used to create and sign the payment tx
 * @param x402Version - The version of the X402 protocol to use
 * @param paymentRequirements - The payment requirements
 * @param config - Optional configuration for X402 operations (e.g., custom RPC URLs)
 * @returns A promise that resolves to a payment payload containing a base64 encoded solana token transfer tx
 */
async function createAndSignPayment(client, x402Version, paymentRequirements, config) {
    const transactionMessage = await createTransferTransactionMessage(client, paymentRequirements, config);
    const signedTransaction = await (0, kit_1.partiallySignTransactionMessageWithSigners)(transactionMessage);
    const base64EncodedWireTransaction = (0, kit_1.getBase64EncodedWireTransaction)(signedTransaction);
    // return payment payload
    return {
        scheme: paymentRequirements.scheme,
        network: paymentRequirements.network,
        x402Version: x402Version,
        payload: {
            transaction: base64EncodedWireTransaction,
        },
    };
}
/**
 * Creates a transfer transaction message for the given client and payment requirements.
 *
 * @param client - The signer instance used to create the transfer transaction message
 * @param paymentRequirements - The payment requirements
 * @param config - Optional configuration for X402 operations (e.g., custom RPC URLs)
 * @returns A promise that resolves to the transaction message with the transfer instruction
 */
async function createTransferTransactionMessage(client, paymentRequirements, config) {
    const rpc = (0, rpc_1.getRpcClient)(paymentRequirements.network, config?.svmConfig?.rpcUrl);
    // create the transfer instruction
    const transferInstructions = await createAtaAndTransferInstructions(client, paymentRequirements, config);
    // create tx to simulate
    const feePayer = paymentRequirements.extra?.feePayer;
    const txToSimulate = (0, kit_1.pipe)((0, kit_1.createTransactionMessage)({ version: 0 }), tx => (0, compute_budget_1.setTransactionMessageComputeUnitPrice)(1, tx), // 1 microlamport priority fee
    // 1 microlamport priority fee
    tx => (0, kit_1.setTransactionMessageFeePayer)(feePayer, tx), tx => (0, kit_1.appendTransactionMessageInstructions)(transferInstructions, tx));
    // estimate the compute budget limit (gas limit)
    const estimateComputeUnitLimit = (0, compute_budget_1.estimateComputeUnitLimitFactory)({ rpc });
    const estimatedUnits = await estimateComputeUnitLimit(txToSimulate);
    // finalize the transaction message by adding the compute budget limit and blockhash
    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
    const tx = (0, kit_1.pipe)(txToSimulate, tx => (0, kit_1.prependTransactionMessageInstruction)((0, compute_budget_1.getSetComputeUnitLimitInstruction)({ units: estimatedUnits }), tx), tx => (0, kit_1.setTransactionMessageLifetimeUsingBlockhash)(latestBlockhash, tx));
    return tx;
}
/**
 * Creates a transfer instruction for the given client and payment requirements.
 * This function will determine which transfer instruction to create
 * based on the program that created the token (token-2022 or token).
 *
 * @param client - The signer instance used to create the transfer instruction
 * @param paymentRequirements - The payment requirements
 * @param config - Optional configuration for X402 operations (e.g., custom RPC URLs)
 * @returns A promise that resolves to the create ATA (if needed) and transfer instruction
 */
async function createAtaAndTransferInstructions(client, paymentRequirements, config) {
    const { asset } = paymentRequirements;
    const rpc = (0, rpc_1.getRpcClient)(paymentRequirements.network, config?.svmConfig?.rpcUrl);
    const tokenMint = await (0, token_2022_1.fetchMint)(rpc, asset);
    const tokenProgramAddress = tokenMint.programAddress;
    // validate that the asset was created by a known token program
    if (tokenProgramAddress.toString() !== token_1.TOKEN_PROGRAM_ADDRESS.toString() &&
        tokenProgramAddress.toString() !== token_2022_1.TOKEN_2022_PROGRAM_ADDRESS.toString()) {
        throw new Error("Asset was not created by a known token program");
    }
    const instructions = [];
    // create the ATA (if needed)
    const createAtaIx = await createAtaInstructionOrUndefined(paymentRequirements, tokenProgramAddress, config);
    if (createAtaIx) {
        instructions.push(createAtaIx);
    }
    // create the transfer instruction
    const transferIx = await createTransferInstruction(client, paymentRequirements, tokenMint.data.decimals, tokenProgramAddress);
    instructions.push(transferIx);
    return instructions;
}
/**
 * Returns a create ATA instruction for the payTo address if the ATA account does not exist.
 * The create ATA instruction will be paid for by the feePayer in the payment requirements.
 *
 * This function will work for both spl-token and token-2022.
 *
 * Returns undefined if the ATA account already exists.
 *
 * @param paymentRequirements - The payment requirements
 * @param tokenProgramAddress - The address of the token program
 * @param config - Optional configuration for X402 operations (e.g., custom RPC URLs)
 * @returns A promise that resolves to the create ATA instruction or undefined if the ATA account already exists
 * @throws an error if the feePayer is not provided in the payment requirements
 */
async function createAtaInstructionOrUndefined(paymentRequirements, tokenProgramAddress, config) {
    const { asset, payTo, extra } = paymentRequirements;
    const feePayer = extra?.feePayer;
    // feePayer is required
    if (!feePayer) {
        throw new Error("feePayer is required in paymentRequirements.extra in order to set the " +
            "facilitator as the fee payer for the create associated token account instruction");
    }
    // derive the ATA of the payTo address
    const [destinationATAAddress] = await (0, token_2022_1.findAssociatedTokenPda)({
        mint: asset,
        owner: payTo,
        tokenProgram: tokenProgramAddress,
    });
    // check if the ATA exists
    const rpc = (0, rpc_1.getRpcClient)(paymentRequirements.network, config?.svmConfig?.rpcUrl);
    const maybeAccount = await (0, kit_1.fetchEncodedAccount)(rpc, destinationATAAddress);
    // if the ATA does not exist, return an instruction to create it
    if (!maybeAccount.exists) {
        return (0, token_2022_1.getCreateAssociatedTokenInstruction)({
            payer: paymentRequirements.extra?.feePayer,
            ata: destinationATAAddress,
            owner: payTo,
            mint: asset,
            tokenProgram: tokenProgramAddress,
        });
    }
    // if the ATA exists, return undefined
    return undefined;
}
/**
 * Creates a transfer instruction for the given client and payment requirements.
 * This function will create a transfer instruction for a token created by either
 * the token program or the token-2022 program.
 *
 * @param client - The signer instance who's tokens will be debited from
 * @param paymentRequirements - The payment requirements
 * @param decimals - The decimals of the token
 * @param tokenProgramAddress - The address of the token program
 * @returns A promise that resolves to the transfer instruction
 */
async function createTransferInstruction(client, paymentRequirements, decimals, tokenProgramAddress) {
    const { asset, maxAmountRequired: amount, payTo } = paymentRequirements;
    const [sourceATA] = await (0, token_2022_1.findAssociatedTokenPda)({
        mint: asset,
        owner: client.address,
        tokenProgram: tokenProgramAddress,
    });
    const [destinationATA] = await (0, token_2022_1.findAssociatedTokenPda)({
        mint: asset,
        owner: payTo,
        tokenProgram: tokenProgramAddress,
    });
    return (0, token_2022_1.getTransferCheckedInstruction)({
        source: sourceATA,
        mint: asset,
        destination: destinationATA,
        authority: client,
        amount: BigInt(amount),
        decimals: decimals,
    }, { programAddress: tokenProgramAddress });
}
//# sourceMappingURL=client.js.map