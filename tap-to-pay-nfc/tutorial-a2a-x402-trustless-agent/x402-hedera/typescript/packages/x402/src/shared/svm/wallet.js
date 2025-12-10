"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSvmConnectedClient = createSvmConnectedClient;
exports.createSignerFromBase58 = createSignerFromBase58;
exports.isSignerWallet = isSignerWallet;
const kit_1 = require("@solana/kit");
const base_1 = require("@scure/base");
const rpc_1 = require("./rpc");
const shared_1 = require("../../types/shared");
/**
 * Creates a public client configured for the specified SVM network
 *
 * @param network - The network to connect to
 * @returns A public client instance connected to the specified chain
 */
function createSvmConnectedClient(network) {
    if (!shared_1.SupportedSVMNetworks.find(n => n === network)) {
        throw new Error(`Unsupported SVM network: ${network}`);
    }
    return (0, rpc_1.getRpcClient)(network);
}
/**
 * Creates a Solana signer from a private key.
 *
 * @param privateKey - The base58 encoded private key to create a signer from.
 * @returns A Solana signer.
 */
async function createSignerFromBase58(privateKey) {
    // decode the base58 encoded private key
    const bytes = base_1.base58.decode(privateKey);
    // generate a keypair signer from the bytes based on the byte-length
    // 64 bytes represents concatenated private + public key
    if (bytes.length === 64) {
        return await (0, kit_1.createKeyPairSignerFromBytes)(bytes);
    }
    // 32 bytes represents only the private key
    if (bytes.length === 32) {
        return await (0, kit_1.createKeyPairSignerFromPrivateKeyBytes)(bytes);
    }
    throw new Error(`Unexpected key length: ${bytes.length}. Expected 32 or 64 bytes.`);
}
/**
 * Checks if the given wallet is a solana KeyPairSigner wallet.
 *
 * @param wallet - The object wallet to check.
 * @returns True if the wallet is a solana KeyPairSigner wallet, false otherwise.
 */
function isSignerWallet(wallet) {
    return (0, kit_1.isKeyPairSigner)(wallet);
}
//# sourceMappingURL=wallet.js.map