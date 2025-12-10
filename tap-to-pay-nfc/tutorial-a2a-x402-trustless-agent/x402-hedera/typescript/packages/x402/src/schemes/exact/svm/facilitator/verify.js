"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verify = verify;
exports.verifySchemesAndNetworks = verifySchemesAndNetworks;
exports.transactionIntrospection = transactionIntrospection;
exports.verifyTransactionInstructions = verifyTransactionInstructions;
exports.verifyComputeLimitInstruction = verifyComputeLimitInstruction;
exports.verifyComputePriceInstruction = verifyComputePriceInstruction;
exports.verifyCreateATAInstruction = verifyCreateATAInstruction;
exports.verifyTransferInstruction = verifyTransferInstruction;
exports.verifyTransferCheckedInstruction = verifyTransferCheckedInstruction;
exports.getValidatedTransferCheckedInstruction = getValidatedTransferCheckedInstruction;
const verify_1 = require("../../../../types/verify");
const shared_1 = require("../../../../types/shared");
const kit_1 = require("@solana/kit");
const compute_budget_1 = require("@solana-program/compute-budget");
const token_2022_1 = require("@solana-program/token-2022");
const token_1 = require("@solana-program/token");
const svm_1 = require("../../../../shared/svm");
const rpc_1 = require("../../../../shared/svm/rpc");
const __1 = require("../../");
/**
 * Verify the payment payload against the payment requirements.
 *
 * @param signer - The signer that will sign and simulate the transaction
 * @param payload - The payment payload to verify
 * @param paymentRequirements - The payment requirements to verify against
 * @param config - Optional configuration for X402 operations (e.g., custom RPC URLs)
 * @returns A VerifyResponse indicating if the payment is valid and any invalidation reason
 */
async function verify(signer, payload, paymentRequirements, config) {
    try {
        // verify that the scheme and network are supported
        verifySchemesAndNetworks(payload, paymentRequirements);
        // decode the base64 encoded transaction
        const svmPayload = payload.payload;
        const decodedTransaction = (0, svm_1.decodeTransactionFromPayload)(svmPayload);
        const rpc = (0, rpc_1.getRpcClient)(paymentRequirements.network, config?.svmConfig?.rpcUrl);
        // perform transaction introspection to validate the transaction structure and details
        await transactionIntrospection(svmPayload, paymentRequirements, config);
        // simulate the transaction to ensure it will execute successfully
        const simulateResult = await (0, svm_1.signAndSimulateTransaction)(signer, decodedTransaction, rpc);
        if (simulateResult.value?.err) {
            throw new Error(`invalid_exact_svm_payload_transaction_simulation_failed`);
        }
        return {
            isValid: true,
            invalidReason: undefined,
            payer: (0, svm_1.getTokenPayerFromTransaction)(decodedTransaction),
        };
    }
    catch (error) {
        // if the error is one of the known error reasons, return the error reason
        if (error instanceof Error) {
            if (verify_1.ErrorReasons.includes(error.message)) {
                return {
                    isValid: false,
                    invalidReason: error.message,
                    payer: (() => {
                        try {
                            const tx = (0, svm_1.decodeTransactionFromPayload)(payload.payload);
                            return (0, svm_1.getTokenPayerFromTransaction)(tx);
                        }
                        catch {
                            return undefined;
                        }
                    })(),
                };
            }
        }
        // if the error is not one of the known error reasons, return an unexpected error reason
        console.error(error);
        return {
            isValid: false,
            invalidReason: "unexpected_verify_error",
            payer: (() => {
                try {
                    const tx = (0, svm_1.decodeTransactionFromPayload)(payload.payload);
                    return (0, svm_1.getTokenPayerFromTransaction)(tx);
                }
                catch {
                    return undefined;
                }
            })(),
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
        !shared_1.SupportedSVMNetworks.includes(paymentRequirements.network)) {
        throw new Error("invalid_network");
    }
}
/**
 * Perform transaction introspection to validate the transaction structure and transfer details.
 * This function handles decoding the transaction, validating the transfer instruction,
 * and verifying all transfer details against the payment requirements.
 *
 * @param svmPayload - The SVM payload containing the transaction
 * @param paymentRequirements - The payment requirements to verify against
 * @param config - Optional configuration for X402 operations (e.g., custom RPC URLs)
 */
async function transactionIntrospection(svmPayload, paymentRequirements, config) {
    const rpc = (0, rpc_1.getRpcClient)(paymentRequirements.network, config?.svmConfig?.rpcUrl);
    const decodedTransaction = (0, svm_1.decodeTransactionFromPayload)(svmPayload);
    const compiledTransactionMessage = (0, kit_1.getCompiledTransactionMessageDecoder)().decode(decodedTransaction.messageBytes);
    const transactionMessage = (0, kit_1.decompileTransactionMessage)(compiledTransactionMessage);
    await verifyTransactionInstructions(transactionMessage, paymentRequirements, rpc);
}
/**
 * Verify that the transaction contains the expected instructions.
 *
 * @param transactionMessage - The transaction message to verify
 * @param paymentRequirements - The payment requirements to verify against
 * @param rpc - The RPC client to use for verifying account existence
 * @throws Error if the transaction does not contain the expected instructions
 */
async function verifyTransactionInstructions(transactionMessage, paymentRequirements, rpc) {
    // validate the number of expected instructions
    if (transactionMessage.instructions.length !== 3 &&
        transactionMessage.instructions.length !== 4) {
        throw new Error(`invalid_exact_svm_payload_transaction_instructions_length`);
    }
    // verify that the compute limit and price instructions are valid
    verifyComputeLimitInstruction(transactionMessage.instructions[0]);
    verifyComputePriceInstruction(transactionMessage.instructions[1]);
    // verify that the transfer instruction is valid
    // this expects the destination ATA to already exist
    if (transactionMessage.instructions.length === 3) {
        await verifyTransferInstruction(transactionMessage.instructions[2], paymentRequirements, {
            txHasCreateDestATAInstruction: false,
        }, rpc);
    }
    // verify that the transfer instruction is valid
    // this expects the destination ATA to be created in the same transaction
    else {
        verifyCreateATAInstruction(transactionMessage.instructions[2], paymentRequirements);
        await verifyTransferInstruction(transactionMessage.instructions[3], paymentRequirements, {
            txHasCreateDestATAInstruction: true,
        }, rpc);
    }
}
/**
 * Verify that the compute limit instruction is valid.
 *
 * @param instruction - The compute limit instruction to verify
 * @throws Error if the compute limit instruction is invalid
 */
function verifyComputeLimitInstruction(instruction) {
    try {
        if (instruction.programAddress.toString() !== compute_budget_1.COMPUTE_BUDGET_PROGRAM_ADDRESS.toString() ||
            instruction.data?.[0] !== 2 // discriminator of set compute unit limit instruction
        ) {
            throw new Error(`invalid_exact_svm_payload_transaction_instructions_compute_limit_instruction`);
        }
        (0, compute_budget_1.parseSetComputeUnitLimitInstruction)(instruction);
    }
    catch (error) {
        console.error(error);
        throw new Error(`invalid_exact_svm_payload_transaction_instructions_compute_limit_instruction`);
    }
}
/**
 * Verify that the compute price instruction is valid.
 * This function throws an error if the compute unit price is greater than 5 lamports,
 * to protect the facilitator against gas fee abuse from the client.
 *
 * @param instruction - The compute price instruction to verify
 * @throws Error if the compute price instruction is invalid
 */
function verifyComputePriceInstruction(instruction) {
    if (instruction.programAddress.toString() !== compute_budget_1.COMPUTE_BUDGET_PROGRAM_ADDRESS.toString() ||
        instruction.data?.[0] !== 3 // discriminator of set compute unit price instruction
    ) {
        throw new Error(`invalid_exact_svm_payload_transaction_instructions_compute_price_instruction`);
    }
    const parsedInstruction = (0, compute_budget_1.parseSetComputeUnitPriceInstruction)(instruction);
    // TODO: allow the facilitator to pass in an optional max compute unit price
    if (parsedInstruction.data.microLamports > 5 * 1000000) {
        throw new Error(`invalid_exact_svm_payload_transaction_instructions_compute_price_instruction_too_high`);
    }
}
/**
 * Verify that the create ATA instruction is valid.
 *
 * @param instruction - The create ATA instruction to verify
 * @param paymentRequirements - The payment requirements to verify against
 * @throws Error if the create ATA instruction is invalid
 */
function verifyCreateATAInstruction(instruction, paymentRequirements) {
    let createATAInstruction;
    // validate and refine the type of the create ATA instruction
    try {
        (0, kit_1.assertIsInstructionWithAccounts)(instruction);
        (0, kit_1.assertIsInstructionWithData)(instruction);
        // parse the create ATA instruction
        createATAInstruction = (0, token_2022_1.parseCreateAssociatedTokenInstruction)({
            ...instruction,
            data: new Uint8Array(instruction.data),
        });
    }
    catch (error) {
        console.error(error);
        throw new Error(`invalid_exact_svm_payload_transaction_create_ata_instruction`);
    }
    // verify that the ATA is created for the expected payee
    if (createATAInstruction.accounts.owner.address !== paymentRequirements.payTo) {
        throw new Error(`invalid_exact_svm_payload_transaction_create_ata_instruction_incorrect_payee`);
    }
    // verify that the ATA is created for the expected asset
    if (createATAInstruction.accounts.mint.address !== paymentRequirements.asset) {
        throw new Error(`invalid_exact_svm_payload_transaction_create_ata_instruction_incorrect_asset`);
    }
}
/**
 * Verify that the transfer instruction is valid.
 *
 * @param instruction - The transfer instruction to verify
 * @param paymentRequirements - The payment requirements to verify against
 * @param {object} options - The options for the verification of the transfer instruction
 * @param {boolean} options.txHasCreateDestATAInstruction - Whether the transaction has a create destination ATA instruction
 * @param rpc - The RPC client to use for verifying account existence
 * @throws Error if the transfer instruction is invalid
 */
async function verifyTransferInstruction(instruction, paymentRequirements, { txHasCreateDestATAInstruction }, rpc) {
    // get a validated and parsed transferChecked instruction
    const tokenInstruction = getValidatedTransferCheckedInstruction(instruction);
    await verifyTransferCheckedInstruction(tokenInstruction, paymentRequirements, {
        txHasCreateDestATAInstruction,
    }, rpc);
}
/**
 * Verify that the transfer checked instruction is valid.
 *
 * @param parsedInstruction - The parsed transfer checked instruction to verify
 * @param paymentRequirements - The payment requirements to verify against
 * @param {object} options - The options for the verification of the transfer checked instruction
 * @param {boolean} options.txHasCreateDestATAInstruction - Whether the transaction has a create destination ATA instruction
 * @param rpc - The RPC client to use for verifying account existence
 * @throws Error if the transfer checked instruction is invalid
 */
async function verifyTransferCheckedInstruction(parsedInstruction, paymentRequirements, { txHasCreateDestATAInstruction }, rpc) {
    // get the token program address
    const tokenProgramAddress = parsedInstruction.programAddress.toString() === token_1.TOKEN_PROGRAM_ADDRESS.toString()
        ? token_1.TOKEN_PROGRAM_ADDRESS
        : token_2022_1.TOKEN_2022_PROGRAM_ADDRESS;
    // get the expected receiver's ATA
    const payToATA = await (0, token_2022_1.findAssociatedTokenPda)({
        mint: paymentRequirements.asset,
        owner: paymentRequirements.payTo,
        tokenProgram: tokenProgramAddress,
    });
    // verify that the transfer is to the expected ATA
    if (parsedInstruction.accounts.destination.address !== payToATA[0]) {
        throw new Error(`invalid_exact_svm_payload_transaction_transfer_to_incorrect_ata`);
    }
    // verify that the source and destination ATAs exist
    const addresses = [parsedInstruction.accounts.source.address, payToATA[0]];
    const maybeAccounts = await (0, kit_1.fetchEncodedAccounts)(rpc, addresses);
    const missingAccounts = maybeAccounts.filter(a => !a.exists);
    for (const missingAccount of missingAccounts) {
        if (missingAccount.address === parsedInstruction.accounts.source.address) {
            throw new Error(`invalid_exact_svm_payload_transaction_sender_ata_not_found`);
        }
        if (missingAccount.address === payToATA[0] && !txHasCreateDestATAInstruction) {
            throw new Error(`invalid_exact_svm_payload_transaction_receiver_ata_not_found`);
        }
    }
    // verify that the amount is correct
    const instructionAmount = parsedInstruction.data.amount;
    const paymentRequirementsAmount = BigInt(paymentRequirements.maxAmountRequired);
    if (instructionAmount !== paymentRequirementsAmount) {
        throw new Error(`invalid_exact_svm_payload_transaction_amount_mismatch`);
    }
}
/**
 * Inspect the decompiled transaction message to make sure that it is a valid
 * transfer instruction.
 *
 * @param instruction - The instruction to get the transfer instruction from
 * @returns The validated transfer instruction
 * @throws Error if the instruction is not a valid transfer checked instruction
 */
function getValidatedTransferCheckedInstruction(instruction) {
    try {
        (0, kit_1.assertIsInstructionWithData)(instruction);
        (0, kit_1.assertIsInstructionWithAccounts)(instruction);
    }
    catch (error) {
        console.error(error);
        throw new Error(`invalid_exact_svm_payload_transaction_instructions`);
    }
    let tokenInstruction;
    // spl-token program
    if (instruction.programAddress.toString() === token_1.TOKEN_PROGRAM_ADDRESS.toString()) {
        const identifiedInstruction = (0, token_1.identifyTokenInstruction)(instruction);
        if (identifiedInstruction !== token_1.TokenInstruction.TransferChecked) {
            throw new Error(`invalid_exact_svm_payload_transaction_instruction_not_spl_token_transfer_checked`);
        }
        tokenInstruction = (0, token_1.parseTransferCheckedInstruction)({
            ...instruction,
            data: new Uint8Array(instruction.data),
        });
    }
    // token-2022 program
    else if (instruction.programAddress.toString() === token_2022_1.TOKEN_2022_PROGRAM_ADDRESS.toString()) {
        const identifiedInstruction = (0, token_2022_1.identifyToken2022Instruction)(instruction);
        if (identifiedInstruction !== token_2022_1.Token2022Instruction.TransferChecked) {
            throw new Error(`invalid_exact_svm_payload_transaction_instruction_not_token_2022_transfer_checked`);
        }
        tokenInstruction = (0, token_2022_1.parseTransferCheckedInstruction)({
            ...instruction,
            data: new Uint8Array(instruction.data),
        });
    }
    // invalid instruction
    else {
        throw new Error(`invalid_exact_svm_payload_transaction_not_a_transfer_instruction`);
    }
    return tokenInstruction;
}
//# sourceMappingURL=verify.js.map