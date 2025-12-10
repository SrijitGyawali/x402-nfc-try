"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encodePayment = encodePayment;
exports.decodePayment = decodePayment;
const base64_1 = require("../../../../shared/base64");
const base64_2 = require("../../../../shared/base64");
const types_1 = require("../../../../types");
const verify_1 = require("../../../../types/verify");
/**
 * Encodes a payment payload into a base64 string, ensuring bigint values are properly stringified
 *
 * @param payment - The payment payload to encode
 * @returns A base64 encoded string representation of the payment payload
 */
function encodePayment(payment) {
    let safe;
    // evm
    if (types_1.SupportedEVMNetworks.includes(payment.network)) {
        const evmPayload = payment.payload;
        safe = {
            ...payment,
            payload: {
                ...evmPayload,
                authorization: Object.fromEntries(Object.entries(evmPayload.authorization).map(([key, value]) => [
                    key,
                    typeof value === "bigint" ? value.toString() : value,
                ])),
            },
        };
        return (0, base64_1.safeBase64Encode)(JSON.stringify(safe));
    }
    // svm
    if (types_1.SupportedSVMNetworks.includes(payment.network)) {
        safe = { ...payment, payload: payment.payload };
        return (0, base64_1.safeBase64Encode)(JSON.stringify(safe));
    }
    // hedera
    if (types_1.SupportedHederaNetworks.includes(payment.network)) {
        safe = { ...payment, payload: payment.payload };
        return (0, base64_1.safeBase64Encode)(JSON.stringify(safe));
    }
    throw new Error("Invalid network");
}
/**
 * Decodes a base64 encoded payment string back into a PaymentPayload object
 *
 * @param payment - The base64 encoded payment string to decode
 * @returns The decoded and validated PaymentPayload object
 */
function decodePayment(payment) {
    const decoded = (0, base64_2.safeBase64Decode)(payment);
    const parsed = JSON.parse(decoded);
    let obj;
    // evm
    if (types_1.SupportedEVMNetworks.includes(parsed.network)) {
        obj = {
            ...parsed,
            payload: parsed.payload,
        };
    }
    // svm
    else if (types_1.SupportedSVMNetworks.includes(parsed.network)) {
        obj = {
            ...parsed,
            payload: parsed.payload,
        };
    }
    // hedera
    else if (types_1.SupportedHederaNetworks.includes(parsed.network)) {
        obj = { ...parsed, payload: parsed.payload };
    }
    else {
        throw new Error("Invalid network");
    }
    const validated = verify_1.PaymentPayloadSchema.parse(obj);
    return validated;
}
//# sourceMappingURL=paymentUtils.js.map