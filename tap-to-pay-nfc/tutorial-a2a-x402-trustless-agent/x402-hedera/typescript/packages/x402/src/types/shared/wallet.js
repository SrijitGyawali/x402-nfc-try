"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createConnectedClient = createConnectedClient;
exports.createSigner = createSigner;
exports.isEvmSignerWallet = isEvmSignerWallet;
exports.isSvmSignerWallet = isSvmSignerWallet;
exports.isHederaSignerWallet = isHederaSignerWallet;
exports.isMultiNetworkSigner = isMultiNetworkSigner;
const evm = __importStar(require("./evm/wallet"));
const svm = __importStar(require("../../shared/svm/wallet"));
const hedera = __importStar(require("../../shared/hedera/wallet"));
const network_1 = require("./network");
/**
 * Creates a public client configured for the specified network.
 *
 * @param network - The network to connect to.
 * @returns A public client instance connected to the specified chain.
 */
function createConnectedClient(network) {
    if (network_1.SupportedEVMNetworks.includes(network)) {
        return evm.createConnectedClient(network);
    }
    if (network_1.SupportedSVMNetworks.includes(network)) {
        return svm.createSvmConnectedClient(network);
    }
    if (network_1.SupportedHederaNetworks.includes(network)) {
        return hedera.createHederaConnectedClient(network);
    }
    throw new Error(`Unsupported network: ${network}`);
}
/**
 * Creates a wallet client configured for the specified chain with a private key.
 *
 * @param network - The network to connect to.
 * @param privateKey - The private key to use for signing transactions. This should be a hex string for EVM or a base58 encoded string for SVM.
 * @returns A wallet client instance connected to the specified chain with the provided private key.
 */
function createSigner(network, privateKey, options) {
    // evm
    if (network_1.SupportedEVMNetworks.includes(network)) {
        return Promise.resolve(evm.createSigner(network, privateKey));
    }
    // svm
    if (network_1.SupportedSVMNetworks.includes(network)) {
        return svm.createSignerFromBase58(privateKey);
    }
    // hedera
    if (network_1.SupportedHederaNetworks.includes(network)) {
        if (!options?.accountId) {
            throw new Error("Hedera signer requires an accountId in options");
        }
        return Promise.resolve(hedera.createHederaSigner(network, privateKey, options.accountId));
    }
    throw new Error(`Unsupported network: ${network}`);
}
/**
 * Checks if the given wallet is an EVM signer wallet.
 *
 * @param wallet - The object wallet to check.
 * @returns True if the wallet is an EVM signer wallet, false otherwise.
 */
function isEvmSignerWallet(wallet) {
    return evm.isSignerWallet(wallet) || evm.isAccount(wallet);
}
/**
 * Checks if the given wallet is an SVM signer wallet
 *
 * @param wallet - The object wallet to check
 * @returns True if the wallet is an SVM signer wallet, false otherwise
 */
function isSvmSignerWallet(wallet) {
    return svm.isSignerWallet(wallet);
}
/**
 * Checks if the given wallet is a Hedera signer wallet
 *
 * @param wallet - The object wallet to check
 * @returns True if the wallet is a Hedera signer wallet, false otherwise
 */
function isHederaSignerWallet(wallet) {
    return hedera.isHederaSigner(wallet);
}
/**
 * Checks if the given wallet is a multi network signer wallet
 *
 * @param wallet - The object wallet to check
 * @returns True if the wallet is a multi network signer wallet, false otherwise
 */
function isMultiNetworkSigner(wallet) {
    return "evm" in wallet && "svm" in wallet && "hedera" in wallet;
}
//# sourceMappingURL=wallet.js.map