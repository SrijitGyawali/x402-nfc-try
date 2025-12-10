"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUsdcAddress = getUsdcAddress;
exports.getUsdcAddressForChain = getUsdcAddressForChain;
exports.getUsdcChainConfigForChain = getUsdcChainConfigForChain;
exports.getVersion = getVersion;
exports.getUSDCBalance = getUSDCBalance;
const config_1 = require("../../types/shared/evm/config");
const erc20PermitABI_1 = require("../../types/shared/evm/erc20PermitABI");
/**
 * Gets the USDC contract address for the current chain from the client
 *
 * @param client - The Viem client instance connected to the blockchain
 * @returns The USDC contract address for the current chain
 */
function getUsdcAddress(client) {
    return config_1.config[client.chain.id.toString()].usdcAddress;
}
/**
 * Gets the USDC contract address for a specific chain ID
 *
 * @deprecated Use `getUsdcChainConfigForChain` instead
 * @param chainId - The chain ID to get the USDC contract address for
 * @returns The USDC contract address for the specified chain
 */
function getUsdcAddressForChain(chainId) {
    return config_1.config[chainId.toString()].usdcAddress;
}
/**
 * Gets the USDC address and eip712 domain name for a specific chain ID
 *
 * @param chainId - The chain ID
 * @returns The USDC contract address and eip712 domain name  for the specified chain
 */
function getUsdcChainConfigForChain(chainId) {
    return config_1.config[chainId.toString()];
}
// Cache for storing the version value
let versionCache = null;
/**
 * Gets the version of the USDC contract, using a cache to avoid repeated calls
 *
 * @param client - The Viem client instance connected to the blockchain
 * @returns A promise that resolves to the USDC contract version string
 */
async function getVersion(client) {
    // Return cached version if available
    if (versionCache !== null) {
        return versionCache;
    }
    // Fetch and cache version if not available
    const version = await client.readContract({
        address: getUsdcAddress(client),
        abi: erc20PermitABI_1.usdcABI,
        functionName: "version",
    });
    versionCache = version;
    return versionCache;
}
/**
 * Gets the USDC balance for a specific address
 *
 * @param client - The Viem client instance connected to the blockchain
 * @param address - The address to check the USDC balance for
 * @returns A promise that resolves to the USDC balance as a bigint
 */
async function getUSDCBalance(client, address) {
    const chainId = client.chain.id;
    const usdc = getUsdcChainConfigForChain(chainId);
    if (!usdc) {
        return 0n;
    }
    const balance = await client.readContract({
        address: usdc.usdcAddress,
        abi: erc20PermitABI_1.usdcABI,
        functionName: "balanceOf",
        args: [address],
    });
    return balance;
}
//# sourceMappingURL=usdc.js.map