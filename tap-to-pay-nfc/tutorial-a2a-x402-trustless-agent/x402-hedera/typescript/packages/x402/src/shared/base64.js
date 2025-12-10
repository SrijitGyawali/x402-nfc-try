"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Base64EncodedRegex = void 0;
exports.safeBase64Encode = safeBase64Encode;
exports.safeBase64Decode = safeBase64Decode;
exports.Base64EncodedRegex = /^[A-Za-z0-9+/]*={0,2}$/;
/**
 * Encodes a string to base64 format
 *
 * @param data - The string to be encoded to base64
 * @returns The base64 encoded string
 */
function safeBase64Encode(data) {
    if (typeof globalThis !== "undefined" && typeof globalThis.btoa === "function") {
        return globalThis.btoa(data);
    }
    return Buffer.from(data).toString("base64");
}
/**
 * Decodes a base64 string back to its original format
 *
 * @param data - The base64 encoded string to be decoded
 * @returns The decoded string in UTF-8 format
 */
function safeBase64Decode(data) {
    if (typeof globalThis !== "undefined" && typeof globalThis.atob === "function") {
        return globalThis.atob(data);
    }
    return Buffer.from(data, "base64").toString("utf-8");
}
//# sourceMappingURL=base64.js.map