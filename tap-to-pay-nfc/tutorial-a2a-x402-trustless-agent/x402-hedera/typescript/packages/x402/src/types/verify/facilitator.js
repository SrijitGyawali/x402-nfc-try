"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.facilitatorRequestSchema = void 0;
exports.settleResponseHeader = settleResponseHeader;
exports.settleResponseFromHeader = settleResponseFromHeader;
const zod_1 = require("zod");
const shared_1 = require("../../shared");
const x402Specs_1 = require("./x402Specs");
exports.facilitatorRequestSchema = zod_1.z.object({
    paymentHeader: zod_1.z.string(),
    paymentRequirements: x402Specs_1.PaymentRequirementsSchema,
});
/**
 * Encodes a settlement response into a base64 header string
 *
 * @param response - The settlement response to encode
 * @returns A base64 encoded string containing the settlement response
 */
function settleResponseHeader(response) {
    return (0, shared_1.safeBase64Encode)(JSON.stringify(response));
}
/**
 * Decodes a base64 header string back into a settlement response
 *
 * @param header - The base64 encoded settlement response header
 * @returns The decoded settlement response object
 */
function settleResponseFromHeader(header) {
    const decoded = (0, shared_1.safeBase64Decode)(header);
    return JSON.parse(decoded);
}
//# sourceMappingURL=facilitator.js.map