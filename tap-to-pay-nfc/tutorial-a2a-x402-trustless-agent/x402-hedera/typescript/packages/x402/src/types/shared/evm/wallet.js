"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createConnectedClient = createConnectedClient;
exports.createClientSepolia = createClientSepolia;
exports.createClientAvalancheFuji = createClientAvalancheFuji;
exports.createSigner = createSigner;
exports.createSignerSepolia = createSignerSepolia;
exports.createSignerAvalancheFuji = createSignerAvalancheFuji;
exports.isSignerWallet = isSignerWallet;
exports.isAccount = isAccount;
exports.getChainFromNetwork = getChainFromNetwork;
const viem_1 = require("viem");
const chains_1 = require("viem/chains");
const accounts_1 = require("viem/accounts");
/**
 * Creates a public client configured for the specified network
 *
 * @param network - The network to connect to
 * @returns A public client instance connected to the specified chain
 */
function createConnectedClient(network) {
    const chain = getChainFromNetwork(network);
    return (0, viem_1.createPublicClient)({
        chain,
        transport: (0, viem_1.http)(),
    }).extend(viem_1.publicActions);
}
/**
 * Creates a public client configured for the Base Sepolia testnet
 *
 * @deprecated Use `createConnectedClient("base-sepolia")` instead
 * @returns A public client instance connected to Base Sepolia
 */
function createClientSepolia() {
    return createConnectedClient("base-sepolia");
}
/**
 * Creates a public client configured for the Avalanche Fuji testnet
 *
 * @deprecated Use `createConnectedClient("avalanche-fuji")` instead
 * @returns A public client instance connected to Avalanche Fuji
 */
function createClientAvalancheFuji() {
    return createConnectedClient("avalanche-fuji");
}
/**
 * Creates a wallet client configured for the specified chain with a private key
 *
 * @param network - The network to connect to
 * @param privateKey - The private key to use for signing transactions
 * @returns A wallet client instance connected to the specified chain with the provided private key
 */
function createSigner(network, privateKey) {
    const chain = getChainFromNetwork(network);
    return (0, viem_1.createWalletClient)({
        chain,
        transport: (0, viem_1.http)(),
        account: (0, accounts_1.privateKeyToAccount)(privateKey),
    }).extend(viem_1.publicActions);
}
/**
 * Creates a wallet client configured for the Base Sepolia testnet with a private key
 *
 * @deprecated Use `createSigner("base-sepolia", privateKey)` instead
 * @param privateKey - The private key to use for signing transactions
 * @returns A wallet client instance connected to Base Sepolia with the provided private key
 */
function createSignerSepolia(privateKey) {
    return createSigner("base-sepolia", privateKey);
}
/**
 * Creates a wallet client configured for the Avalanche Fuji testnet with a private key
 *
 * @deprecated Use `createSigner("avalanche-fuji", privateKey)` instead
 * @param privateKey - The private key to use for signing transactions
 * @returns A wallet client instance connected to Avalanche Fuji with the provided private key
 */
function createSignerAvalancheFuji(privateKey) {
    return createSigner("avalanche-fuji", privateKey);
}
/**
 * Checks if a wallet is a signer wallet
 *
 * @param wallet - The wallet to check
 * @returns True if the wallet is a signer wallet, false otherwise
 */
function isSignerWallet(wallet) {
    return (typeof wallet === "object" && wallet !== null && "chain" in wallet && "transport" in wallet);
}
/**
 * Checks if a wallet is an account
 *
 * @param wallet - The wallet to check
 * @returns True if the wallet is an account, false otherwise
 */
function isAccount(wallet) {
    const w = wallet;
    return (typeof wallet === "object" &&
        wallet !== null &&
        typeof w.address === "string" &&
        typeof w.type === "string" &&
        // Check for essential signing capabilities
        typeof w.sign === "function" &&
        typeof w.signMessage === "function" &&
        typeof w.signTypedData === "function" &&
        // Check for transaction signing (required by LocalAccount)
        typeof w.signTransaction === "function");
}
/**
 * Maps network strings to Chain objects
 *
 * @param network - The network string to convert to a Chain object
 * @returns The corresponding Chain object
 */
function getChainFromNetwork(network) {
    if (!network) {
        throw new Error("NETWORK environment variable is not set");
    }
    switch (network) {
        case "base":
            return chains_1.base;
        case "base-sepolia":
            return chains_1.baseSepolia;
        case "avalanche":
            return chains_1.avalanche;
        case "avalanche-fuji":
            return chains_1.avalancheFuji;
        case "sei":
            return chains_1.sei;
        case "sei-testnet":
            return chains_1.seiTestnet;
        case "polygon":
            return chains_1.polygon;
        case "polygon-amoy":
            return chains_1.polygonAmoy;
        case "peaq":
            return chains_1.peaq;
        case "iotex":
            return chains_1.iotex;
        case "iotex-testnet":
            return chains_1.iotexTestnet;
        default:
            throw new Error(`Unsupported network: ${network}`);
    }
}
//# sourceMappingURL=wallet.js.map