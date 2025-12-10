"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNetworkId = getNetworkId;
const shared_1 = require("../types/shared");
/**
 * Converts a network name to its corresponding chain ID
 *
 * @param network - The network name to convert to a chain ID
 * @returns The chain ID for the specified network
 * @throws Error if the network is not supported
 */
function getNetworkId(network) {
    if (shared_1.EvmNetworkToChainId.has(network)) {
        return shared_1.EvmNetworkToChainId.get(network);
    }
    if (shared_1.SvmNetworkToChainId.has(network)) {
        return shared_1.SvmNetworkToChainId.get(network);
    }
    if (shared_1.HederaNetworkToChainId.has(network)) {
        return shared_1.HederaNetworkToChainId.get(network);
    }
    throw new Error(`Unsupported network: ${network}`);
}
//# sourceMappingURL=network.js.map