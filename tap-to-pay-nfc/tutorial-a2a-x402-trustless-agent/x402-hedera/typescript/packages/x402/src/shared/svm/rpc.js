"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDevnetRpcClient = createDevnetRpcClient;
exports.createMainnetRpcClient = createMainnetRpcClient;
exports.getRpcClient = getRpcClient;
exports.getRpcSubscriptions = getRpcSubscriptions;
const kit_1 = require("@solana/kit");
/**
 * Default public RPC endpoint for Solana devnet
 */
const DEVNET_RPC_URL = "https://api.devnet.solana.com";
/**
 * Default public RPC endpoint for Solana mainnet
 */
const MAINNET_RPC_URL = "https://api.mainnet-beta.solana.com";
/**
 * Default public WebSocket endpoint for Solana devnet
 */
const DEVNET_WS_URL = "wss://api.devnet.solana.com";
/**
 * Default public WebSocket endpoint for Solana mainnet
 */
const MAINNET_WS_URL = "wss://api.mainnet-beta.solana.com";
/**
 * Creates a Solana RPC client for the devnet network.
 *
 * @param url - Optional URL of the devnet network.
 * @returns A Solana RPC client.
 */
function createDevnetRpcClient(url) {
    return (0, kit_1.createSolanaRpc)(url ? (0, kit_1.devnet)(url) : (0, kit_1.devnet)(DEVNET_RPC_URL));
}
/**
 * Creates a Solana RPC client for the mainnet network.
 *
 * @param url - Optional URL of the mainnet network.
 * @returns A Solana RPC client.
 */
function createMainnetRpcClient(url) {
    return (0, kit_1.createSolanaRpc)(url ? (0, kit_1.mainnet)(url) : (0, kit_1.mainnet)(MAINNET_RPC_URL));
}
/**
 * Gets the RPC client for the given network.
 *
 * @param network - The network to get the RPC client for
 * @param url - Optional URL of the network. If not provided, the default URL will be used.
 * @returns The RPC client for the given network
 */
function getRpcClient(network, url) {
    // TODO: should the networks be replaced with enum references?
    if (network === "solana-devnet") {
        return createDevnetRpcClient(url);
    }
    else if (network === "solana") {
        return createMainnetRpcClient(url);
    }
    else {
        throw new Error("Invalid network");
    }
}
/**
 * Gets the RPC subscriptions for the given network.
 *
 * @param network - The network to get the RPC subscriptions for
 * @param url - Optional URL of the network. If not provided, the default URL will be used.
 * @returns The RPC subscriptions for the given network
 */
function getRpcSubscriptions(network, url) {
    // TODO: should the networks be replaced with enum references?
    if (network === "solana-devnet") {
        return (0, kit_1.createSolanaRpcSubscriptions)((0, kit_1.devnet)(url ? httpToWs(url) : DEVNET_WS_URL));
    }
    else if (network === "solana") {
        return (0, kit_1.createSolanaRpcSubscriptions)((0, kit_1.mainnet)(url ? httpToWs(url) : MAINNET_WS_URL));
    }
    else {
        throw new Error("Invalid network");
    }
}
/**
 *
 * Converts an HTTP URL to a WebSocket URL
 *
 * @param url - The URL to convert to a WebSocket URL
 * @returns The WebSocket URL
 */
function httpToWs(url) {
    if (url.startsWith("http")) {
        return url.replace("http", "ws");
    }
    return url;
}
//# sourceMappingURL=rpc.js.map