"use strict";
/**
 * Viem adapter implementation
 * Viem is a modern TypeScript-first Ethereum library
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ViemAdapter = void 0;
const viem_1 = require("viem");
class ViemAdapter {
    constructor(publicClient, walletClient, account) {
        this.publicClient = publicClient;
        this.walletClient = walletClient;
        this.account = account;
    }
    async call(contractAddress, abi, functionName, args) {
        // Strip function signature if present (ethers format compatibility)
        // Viem auto-matches based on args, ethers uses "functionName(types)"
        const cleanFunctionName = functionName.includes('(')
            ? functionName.substring(0, functionName.indexOf('('))
            : functionName;
        // ABI is already in proper JSON format, use directly
        const result = await this.publicClient.readContract({
            address: contractAddress,
            abi: abi,
            functionName: cleanFunctionName,
            args,
        });
        return result;
    }
    async send(contractAddress, abi, functionName, args) {
        if (!this.walletClient || !this.account) {
            throw new Error('Wallet client and account required for write operations');
        }
        // Strip function signature if present (ethers format compatibility)
        // Viem auto-matches based on args, ethers uses "functionName(types)"
        const cleanFunctionName = functionName.includes('(')
            ? functionName.substring(0, functionName.indexOf('('))
            : functionName;
        // ABI is already in proper JSON format, use directly
        // Simulate the transaction first
        const { request } = await this.publicClient.simulateContract({
            address: contractAddress,
            abi: abi,
            functionName: cleanFunctionName,
            args,
            account: this.account,
        });
        // Write the transaction
        const hash = await this.walletClient.writeContract(request);
        // Wait for transaction receipt
        const receipt = await this.publicClient.waitForTransactionReceipt({
            hash,
        });
        // Parse events from the receipt
        const events = [];
        for (const log of receipt.logs) {
            try {
                const decoded = (0, viem_1.decodeEventLog)({
                    abi: abi,
                    data: log.data,
                    topics: log.topics,
                });
                events.push({
                    name: decoded.eventName,
                    args: decoded.args,
                });
            }
            catch {
                // Skip logs that can't be decoded with this ABI
            }
        }
        return {
            txHash: receipt.transactionHash,
            blockNumber: receipt.blockNumber,
            receipt,
            events,
        };
    }
    async getAddress() {
        if (!this.account) {
            return null;
        }
        // Handle both Account objects and raw addresses
        if (typeof this.account === 'string') {
            return this.account;
        }
        return this.account.address;
    }
    async getChainId() {
        const chainId = await this.publicClient.getChainId();
        return chainId;
    }
    async signMessage(message) {
        if (!this.walletClient || !this.account) {
            throw new Error('Wallet client and account required for signing');
        }
        const signature = await this.walletClient.signMessage({
            account: this.account,
            message: typeof message === 'string' ? message : { raw: message },
        });
        return signature;
    }
    async signTypedData(domain, types, value) {
        if (!this.walletClient || !this.account) {
            throw new Error('Wallet client and account required for signing');
        }
        const signature = await this.walletClient.signTypedData({
            account: this.account,
            domain,
            types,
            primaryType: Object.keys(types)[0], // Viem requires primaryType
            message: value,
        });
        return signature;
    }
}
exports.ViemAdapter = ViemAdapter;
//# sourceMappingURL=viem.js.map