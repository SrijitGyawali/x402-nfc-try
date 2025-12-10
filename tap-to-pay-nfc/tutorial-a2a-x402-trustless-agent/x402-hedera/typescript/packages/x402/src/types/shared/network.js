"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChainIdToNetwork = exports.HederaNetworkToChainId = exports.SupportedHederaNetworks = exports.SvmNetworkToChainId = exports.SupportedSVMNetworks = exports.EvmNetworkToChainId = exports.SupportedEVMNetworks = exports.NetworkSchema = void 0;
exports.getNetworkFamily = getNetworkFamily;
const zod_1 = require("zod");
exports.NetworkSchema = zod_1.z.enum([
    "base-sepolia",
    "base",
    "avalanche-fuji",
    "avalanche",
    "iotex",
    "solana-devnet",
    "solana",
    "sei",
    "sei-testnet",
    "polygon",
    "polygon-amoy",
    "peaq",
    "hedera-testnet",
    "hedera-mainnet",
]);
// evm
exports.SupportedEVMNetworks = [
    "base-sepolia",
    "base",
    "avalanche-fuji",
    "avalanche",
    "iotex",
    "sei",
    "sei-testnet",
    "polygon",
    "polygon-amoy",
    "peaq",
];
exports.EvmNetworkToChainId = new Map([
    ["base-sepolia", 84532],
    ["base", 8453],
    ["avalanche-fuji", 43113],
    ["avalanche", 43114],
    ["iotex", 4689],
    ["sei", 1329],
    ["sei-testnet", 1328],
    ["polygon", 137],
    ["polygon-amoy", 80002],
    ["peaq", 3338],
]);
// svm
exports.SupportedSVMNetworks = ["solana-devnet", "solana"];
exports.SvmNetworkToChainId = new Map([
    ["solana-devnet", 103],
    ["solana", 101],
]);
// hedera
exports.SupportedHederaNetworks = ["hedera-testnet", "hedera-mainnet"];
exports.HederaNetworkToChainId = new Map([
    ["hedera-testnet", 296],
    ["hedera-mainnet", 295],
]);
function getNetworkFamily(network) {
    if (exports.SupportedEVMNetworks.includes(network))
        return "evm";
    if (exports.SupportedSVMNetworks.includes(network))
        return "svm";
    if (exports.SupportedHederaNetworks.includes(network))
        return "hedera";
    throw new Error(`Unsupported network: ${network}`);
}
// Build a unified reverse lookup from chainId to network across all supported families
const chainIdNetworkPairs = [
    ...Array.from(exports.EvmNetworkToChainId.entries()),
    ...Array.from(exports.SvmNetworkToChainId.entries()),
    ...Array.from(exports.HederaNetworkToChainId.entries()),
];
const chainIdEntries = chainIdNetworkPairs.map(([network, chainId]) => [String(chainId), network]);
exports.ChainIdToNetwork = Object.fromEntries(chainIdEntries);
//# sourceMappingURL=network.js.map