"use strict";
/**
 * Ethers.js v6 adapter implementation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EthersAdapter = void 0;
const ethers_1 = require("ethers");
class EthersAdapter {
    constructor(provider, signer) {
        this.provider = provider;
        this.signer = signer;
    }
    async call(contractAddress, abi, functionName, args) {
        const contract = new ethers_1.Contract(contractAddress, abi, this.provider);
        return await contract[functionName](...args);
    }
    async send(contractAddress, abi, functionName, args) {
        if (!this.signer) {
            throw new Error('Signer required for write operations');
        }
        const contract = new ethers_1.Contract(contractAddress, abi, this.signer);
        const tx = await contract[functionName](...args);
        const receipt = await tx.wait();
        // Check transaction status
        if (receipt.status === 0) {
            throw new Error(`Transaction failed. Hash: ${receipt.hash}`);
        }
        // Parse events from the receipt
        const events = [];
        if (receipt && receipt.logs) {
            // Debug: log all event signatures found
            const allEventSignatures = new Set();
            receipt.logs.forEach((log) => {
                if (log.topics && log.topics[0]) {
                    allEventSignatures.add(log.topics[0]);
                }
            });
            for (const log of receipt.logs) {
                try {
                    const parsed = contract.interface.parseLog({
                        topics: [...log.topics],
                        data: log.data,
                    });
                    if (parsed) {
                        events.push({
                            name: parsed.name,
                            args: parsed.args,
                        });
                    }
                }
                catch (error) {
                    // Skip logs that don't match this contract's ABI
                    // This is normal for logs from other contracts or proxy contracts
                }
            }
            // Also try to parse as raw logs (for proxy contracts that might emit events differently)
            // Check for Transfer event signature (ERC-721 standard) and Registered event
            const transferEventSignature = ethers_1.ethers.id("Transfer(address,address,uint256)");
            const registeredEventSignature = ethers_1.ethers.id("Registered(uint256,string,address)");
            for (const log of receipt.logs) {
                // For proxy contracts, events might come from implementation, so check all logs
                // Check if it matches Transfer event (ERC-721 mint)
                if (log.topics[0] === transferEventSignature && log.topics.length >= 4) {
                    // Transfer(address indexed from, address indexed to, uint256 indexed tokenId)
                    // topics[1] = from, topics[2] = to, topics[3] = tokenId
                    const from = ethers_1.ethers.getAddress("0x" + log.topics[1].slice(26));
                    const to = ethers_1.ethers.getAddress("0x" + log.topics[2].slice(26));
                    const tokenId = BigInt(log.topics[3]);
                    // Only add if it's a mint (from = zero address) and to matches our contract or deployer
                    if (from === ethers_1.ethers.ZeroAddress) {
                        events.push({
                            name: "Transfer",
                            args: {
                                from,
                                to,
                                tokenId,
                            },
                        });
                    }
                }
                // Check for Registered event (ERC-8004 specific)
                if (log.topics[0] === registeredEventSignature && log.topics.length >= 2) {
                    // Registered(uint256 indexed agentId, string tokenURI, address indexed owner)
                    // topics[1] = agentId, topics[3] = owner (if indexed)
                    const agentId = BigInt(log.topics[1]);
                    // Decode tokenURI and owner from data if needed
                    events.push({
                        name: "Registered",
                        args: {
                            agentId,
                        },
                    });
                }
            }
        }
        return {
            txHash: receipt.hash,
            blockNumber: BigInt(receipt.blockNumber),
            receipt,
            events,
        };
    }
    async getAddress() {
        if (!this.signer) {
            return null;
        }
        return await this.signer.getAddress();
    }
    async getChainId() {
        const network = await this.provider.getNetwork();
        return Number(network.chainId);
    }
    async signMessage(message) {
        if (!this.signer) {
            throw new Error('Signer required for signing');
        }
        return await this.signer.signMessage(message);
    }
    async signTypedData(domain, types, value) {
        if (!this.signer) {
            throw new Error('Signer required for signing');
        }
        // Check if signer supports signTypedData (Wallet does, but not all signers)
        if ('signTypedData' in this.signer && typeof this.signer.signTypedData === 'function') {
            return await this.signer.signTypedData(domain, types, value);
        }
        throw new Error('Signer does not support EIP-712 typed data signing');
    }
}
exports.EthersAdapter = EthersAdapter;
//# sourceMappingURL=ethers.js.map