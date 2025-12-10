"use strict";
/**
 * ERC-8004 Trustless Agents Client
 *
 * This SDK makes ZERO assumptions about implementations beyond what the spec says.
 * All "MAY" fields in the spec are treated as optional, not mandatory.
 *
 * Uses adapter pattern to support any blockchain library (ethers, viem, etc.)
 *
 * Usage example:
 * ```typescript
 * import { ERC8004Client, EthersAdapter } from 'erc-8004-js';
 * import { ethers } from 'ethers';
 *
 * const provider = new ethers.JsonRpcProvider('http://localhost:8545');
 * const signer = await provider.getSigner();
 * const adapter = new EthersAdapter(provider, signer);
 *
 * const client = new ERC8004Client({
 *   adapter,
 *   addresses: {
 *     identityRegistry: '0x...',
 *     reputationRegistry: '0x...',
 *     validationRegistry: '0x...',
 *     chainId: 31337
 *   }
 * });
 * ```
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ERC8004Client = void 0;
const IdentityClient_1 = require("./IdentityClient");
const ReputationClient_1 = require("./ReputationClient");
const ValidationClient_1 = require("./ValidationClient");
class ERC8004Client {
    constructor(config) {
        this.adapter = config.adapter;
        this.addresses = config.addresses;
        // Initialize Identity Client
        this.identity = new IdentityClient_1.IdentityClient(this.adapter, this.addresses.identityRegistry);
        // Initialize Reputation Client
        this.reputation = new ReputationClient_1.ReputationClient(this.adapter, this.addresses.reputationRegistry, this.addresses.identityRegistry);
        // Initialize Validation Client
        this.validation = new ValidationClient_1.ValidationClient(this.adapter, this.addresses.validationRegistry);
    }
    /**
     * Get the current signer/wallet address
     * Returns null if no signer configured (read-only mode)
     */
    async getAddress() {
        return await this.adapter.getAddress();
    }
    /**
     * Get the chain ID
     */
    async getChainId() {
        return await this.adapter.getChainId();
    }
    /**
     * Get the configured contract addresses
     */
    getAddresses() {
        return { ...this.addresses };
    }
}
exports.ERC8004Client = ERC8004Client;
//# sourceMappingURL=ERC8004Client.js.map