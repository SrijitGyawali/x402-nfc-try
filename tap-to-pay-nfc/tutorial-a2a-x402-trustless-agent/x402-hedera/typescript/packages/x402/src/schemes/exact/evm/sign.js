"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signAuthorization = signAuthorization;
exports.createNonce = createNonce;
const viem_1 = require("viem");
const shared_1 = require("../../../shared");
const evm_1 = require("../../../types/shared/evm");
/**
 * Signs an EIP-3009 authorization for USDC transfer
 *
 * @param walletClient - The wallet client that will sign the authorization
 * @param params - The authorization parameters containing transfer details
 * @param params.from - The address tokens will be transferred from
 * @param params.to - The address tokens will be transferred to
 * @param params.value - The amount of USDC tokens to transfer (in base units)
 * @param params.validAfter - Unix timestamp after which the authorization becomes valid
 * @param params.validBefore - Unix timestamp before which the authorization is valid
 * @param params.nonce - Random 32-byte nonce to prevent replay attacks
 * @param paymentRequirements - The payment requirements containing asset and network information
 * @param paymentRequirements.asset - The address of the USDC contract
 * @param paymentRequirements.network - The network where the USDC contract exists
 * @param paymentRequirements.extra - The extra information containing the name and version of the ERC20 contract
 * @returns The signature for the authorization
 */
async function signAuthorization(walletClient, { from, to, value, validAfter, validBefore, nonce }, { asset, network, extra }) {
    const chainId = (0, shared_1.getNetworkId)(network);
    const name = extra?.name;
    const version = extra?.version;
    const data = {
        types: evm_1.authorizationTypes,
        domain: {
            name,
            version,
            chainId,
            verifyingContract: (0, viem_1.getAddress)(asset),
        },
        primaryType: "TransferWithAuthorization",
        message: {
            from: (0, viem_1.getAddress)(from),
            to: (0, viem_1.getAddress)(to),
            value,
            validAfter,
            validBefore,
            nonce: nonce,
        },
    };
    if ((0, evm_1.isSignerWallet)(walletClient)) {
        const signature = await walletClient.signTypedData(data);
        return {
            signature,
        };
    }
    else if ((0, evm_1.isAccount)(walletClient) && walletClient.signTypedData) {
        const signature = await walletClient.signTypedData(data);
        return {
            signature,
        };
    }
    else {
        throw new Error("Invalid wallet client provided does not support signTypedData");
    }
}
/**
 * Generates a random 32-byte nonce for use in authorization signatures
 *
 * @returns A random 32-byte nonce as a hex string
 */
function createNonce() {
    const cryptoObj = typeof globalThis.crypto !== "undefined" &&
        typeof globalThis.crypto.getRandomValues === "function"
        ? globalThis.crypto
        : // Dynamic require is needed to support node.js
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            require("crypto").webcrypto;
    return (0, viem_1.toHex)(cryptoObj.getRandomValues(new Uint8Array(32)));
}
//# sourceMappingURL=sign.js.map