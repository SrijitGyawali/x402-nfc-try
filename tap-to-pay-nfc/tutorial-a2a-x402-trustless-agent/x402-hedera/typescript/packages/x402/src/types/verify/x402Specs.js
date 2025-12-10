"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupportedPaymentKindsResponseSchema = exports.SupportedPaymentKindSchema = exports.ListDiscoveryResourcesResponseSchema = exports.ListDiscoveryResourcesRequestSchema = exports.SettleResponseSchema = exports.VerifyResponseSchema = exports.VerifyRequestSchema = exports.SettleRequestSchema = exports.DiscoveredResourceSchema = exports.RequestStructureSchema = exports.HTTPRequestStructureSchema = exports.x402ResponseSchema = exports.PaymentPayloadSchema = exports.ExactHederaPayloadSchema = exports.ExactSvmPayloadSchema = exports.ExactEvmPayloadSchema = exports.ExactEvmPayloadAuthorizationSchema = exports.PaymentRequirementsSchema = exports.ErrorReasons = exports.x402Versions = exports.schemes = void 0;
const zod_1 = require("zod");
const shared_1 = require("../shared");
const svm_1 = require("../shared/svm");
const base64_1 = require("../../shared/base64");
const hedera_1 = require("../shared/hedera");
// Constants
const EvmMaxAtomicUnits = 18;
const EvmAddressRegex = /^0x[0-9a-fA-F]{40}$/;
const MixedAddressRegex = /^0x[a-fA-F0-9]{40}|[A-Za-z0-9][A-Za-z0-9-]{0,34}[A-Za-z0-9]$/;
const HexEncoded64ByteRegex = /^0x[0-9a-fA-F]{64}$/;
const EvmSignatureRegex = /^0x[0-9a-fA-F]+$/; // Flexible hex signature validation
// Enums
exports.schemes = ["exact"];
exports.x402Versions = [1];
exports.ErrorReasons = [
    "insufficient_funds",
    "invalid_exact_evm_payload_authorization_valid_after",
    "invalid_exact_evm_payload_authorization_valid_before",
    "invalid_exact_evm_payload_authorization_value",
    "invalid_exact_evm_payload_signature",
    "invalid_exact_evm_payload_recipient_mismatch",
    "invalid_exact_svm_payload_transaction",
    "invalid_exact_svm_payload_transaction_amount_mismatch",
    "invalid_exact_svm_payload_transaction_create_ata_instruction",
    "invalid_exact_svm_payload_transaction_create_ata_instruction_incorrect_payee",
    "invalid_exact_svm_payload_transaction_create_ata_instruction_incorrect_asset",
    "invalid_exact_svm_payload_transaction_instructions",
    "invalid_exact_svm_payload_transaction_instructions_length",
    "invalid_exact_svm_payload_transaction_instructions_compute_limit_instruction",
    "invalid_exact_svm_payload_transaction_instructions_compute_price_instruction",
    "invalid_exact_svm_payload_transaction_instructions_compute_price_instruction_too_high",
    "invalid_exact_svm_payload_transaction_instruction_not_spl_token_transfer_checked",
    "invalid_exact_svm_payload_transaction_instruction_not_token_2022_transfer_checked",
    "invalid_exact_svm_payload_transaction_not_a_transfer_instruction",
    "invalid_exact_svm_payload_transaction_receiver_ata_not_found",
    "invalid_exact_svm_payload_transaction_sender_ata_not_found",
    "invalid_exact_svm_payload_transaction_simulation_failed",
    "invalid_exact_svm_payload_transaction_transfer_to_incorrect_ata",
    "invalid_network",
    "invalid_payload",
    "invalid_payment_requirements",
    "invalid_scheme",
    "invalid_payment",
    "payment_expired",
    "unsupported_scheme",
    "invalid_x402_version",
    "invalid_transaction_state",
    "settle_exact_svm_block_height_exceeded",
    "settle_exact_svm_transaction_confirmation_timed_out",
    "invalid_exact_hedera_payload_transaction",
    "invalid_exact_hedera_payload_transaction_amount_mismatch",
    "invalid_exact_hedera_payload_transaction_recipient_mismatch",
    "invalid_exact_hedera_payload_transaction_asset_mismatch",
    "invalid_exact_hedera_payload_transaction_signature",
    "invalid_exact_hedera_payload_transaction_insufficient_balance",
    "settle_exact_hedera_transaction_failed",
    "settle_exact_hedera_transaction_confirmation_timeout",
    "unexpected_settle_error",
    "unexpected_verify_error",
];
// Refiners
const isInteger = value => Number.isInteger(Number(value)) && Number(value) >= 0;
const hasMaxLength = (maxLength) => (value) => value.length <= maxLength;
// x402PaymentRequirements
const EvmOrSvmOrHederaAddress = zod_1.z
    .string()
    .regex(EvmAddressRegex)
    .or(zod_1.z.string().regex(svm_1.SvmAddressRegex))
    .or(zod_1.z.string().regex(hedera_1.HederaAccountIdRegex));
const mixedAddressOrSvmOrHederaAddress = zod_1.z
    .string()
    .regex(MixedAddressRegex)
    .or(zod_1.z.string().regex(svm_1.SvmAddressRegex))
    .or(zod_1.z.string().regex(hedera_1.HederaAccountIdRegex));
exports.PaymentRequirementsSchema = zod_1.z.object({
    scheme: zod_1.z.enum(exports.schemes),
    network: shared_1.NetworkSchema,
    maxAmountRequired: zod_1.z.string().refine(isInteger),
    resource: zod_1.z.string().url(),
    description: zod_1.z.string(),
    mimeType: zod_1.z.string(),
    outputSchema: zod_1.z.record(zod_1.z.any()).optional(),
    payTo: EvmOrSvmOrHederaAddress,
    maxTimeoutSeconds: zod_1.z.number().int(),
    asset: mixedAddressOrSvmOrHederaAddress,
    extra: zod_1.z.record(zod_1.z.any()).optional(),
});
// x402ExactEvmPayload
exports.ExactEvmPayloadAuthorizationSchema = zod_1.z.object({
    from: zod_1.z.string().regex(EvmAddressRegex),
    to: zod_1.z.string().regex(EvmAddressRegex),
    value: zod_1.z.string().refine(isInteger).refine(hasMaxLength(EvmMaxAtomicUnits)),
    validAfter: zod_1.z.string().refine(isInteger),
    validBefore: zod_1.z.string().refine(isInteger),
    nonce: zod_1.z.string().regex(HexEncoded64ByteRegex),
});
exports.ExactEvmPayloadSchema = zod_1.z.object({
    signature: zod_1.z.string().regex(EvmSignatureRegex),
    authorization: exports.ExactEvmPayloadAuthorizationSchema,
});
// x402ExactSvmPayload
exports.ExactSvmPayloadSchema = zod_1.z.object({
    transaction: zod_1.z.string().regex(base64_1.Base64EncodedRegex),
});
// x402ExactHederaPayload
exports.ExactHederaPayloadSchema = zod_1.z.object({
    transaction: zod_1.z.string().regex(base64_1.Base64EncodedRegex),
});
// x402PaymentPayload
exports.PaymentPayloadSchema = zod_1.z.object({
    x402Version: zod_1.z.number().refine(val => exports.x402Versions.includes(val)),
    scheme: zod_1.z.enum(exports.schemes),
    network: shared_1.NetworkSchema,
    payload: zod_1.z.union([exports.ExactEvmPayloadSchema, exports.ExactSvmPayloadSchema, exports.ExactHederaPayloadSchema]),
});
// x402 Resource Server Response
exports.x402ResponseSchema = zod_1.z.object({
    x402Version: zod_1.z.number().refine(val => exports.x402Versions.includes(val)),
    error: zod_1.z.enum(exports.ErrorReasons).optional(),
    accepts: zod_1.z.array(exports.PaymentRequirementsSchema).optional(),
    payer: zod_1.z.string().regex(MixedAddressRegex).optional(),
});
// x402RequestStructure
const HTTPVerbsSchema = zod_1.z.enum(["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"]);
exports.HTTPRequestStructureSchema = zod_1.z.object({
    type: zod_1.z.literal("http"),
    method: HTTPVerbsSchema,
    queryParams: zod_1.z.record(zod_1.z.string(), zod_1.z.string()).optional(),
    bodyType: zod_1.z.enum(["json", "form-data", "multipart-form-data", "text", "binary"]).optional(),
    bodyFields: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).optional(),
    headerFields: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).optional(),
});
// export const MCPRequestStructureSchema = z.object({
//   type: z.literal("mcp"),
//   sessionIsPayed: z.boolean(),
//   payedAction: z.object({
//     kind: z.enum(["prompts", "resources", "tools"]),
//     name: z.string(),
//   }).optional(),
// });
// export const OpenAPIRequestStructureSchema = z.object({
//   type: z.literal("openapi"),
//   openApiUrl: z.string().url(),
//   path: z.string(),
// });
exports.RequestStructureSchema = zod_1.z.discriminatedUnion("type", [
    exports.HTTPRequestStructureSchema,
    // MCPRequestStructureSchema,
    // OpenAPIRequestStructureSchema,
]);
// x402DiscoveryResource
exports.DiscoveredResourceSchema = zod_1.z.object({
    resource: zod_1.z.string(),
    type: zod_1.z.enum(["http"]),
    x402Version: zod_1.z.number().refine(val => exports.x402Versions.includes(val)),
    accepts: zod_1.z.array(exports.PaymentRequirementsSchema),
    lastUpdated: zod_1.z.date(),
    metadata: zod_1.z.record(zod_1.z.any()).optional(),
});
// x402SettleRequest
exports.SettleRequestSchema = zod_1.z.object({
    paymentPayload: exports.PaymentPayloadSchema,
    paymentRequirements: exports.PaymentRequirementsSchema,
});
// x402VerifyRequest
exports.VerifyRequestSchema = zod_1.z.object({
    paymentPayload: exports.PaymentPayloadSchema,
    paymentRequirements: exports.PaymentRequirementsSchema,
});
// x402VerifyResponse
exports.VerifyResponseSchema = zod_1.z.object({
    isValid: zod_1.z.boolean(),
    invalidReason: zod_1.z.enum(exports.ErrorReasons).optional(),
    payer: EvmOrSvmOrHederaAddress.optional(),
});
// x402SettleResponse
exports.SettleResponseSchema = zod_1.z.object({
    success: zod_1.z.boolean(),
    errorReason: zod_1.z.enum(exports.ErrorReasons).optional(),
    payer: EvmOrSvmOrHederaAddress.optional(),
    transaction: zod_1.z.string().regex(MixedAddressRegex),
    network: shared_1.NetworkSchema,
});
// x402DiscoverListRequest
exports.ListDiscoveryResourcesRequestSchema = zod_1.z.object({
    type: zod_1.z.string().optional(),
    limit: zod_1.z.number().optional(),
    offset: zod_1.z.number().optional(),
});
// x402ListDiscoveryResourcesResponse
exports.ListDiscoveryResourcesResponseSchema = zod_1.z.object({
    x402Version: zod_1.z.number().refine(val => exports.x402Versions.includes(val)),
    items: zod_1.z.array(exports.DiscoveredResourceSchema),
    pagination: zod_1.z.object({
        limit: zod_1.z.number(),
        offset: zod_1.z.number(),
        total: zod_1.z.number(),
    }),
});
// x402SupportedPaymentKind
exports.SupportedPaymentKindSchema = zod_1.z.object({
    x402Version: zod_1.z.number().refine(val => exports.x402Versions.includes(val)),
    scheme: zod_1.z.enum(exports.schemes),
    network: shared_1.NetworkSchema,
    extra: zod_1.z.record(zod_1.z.any()).optional(),
});
// x402SupportedPaymentKindsResponse
exports.SupportedPaymentKindsResponseSchema = zod_1.z.object({
    kinds: zod_1.z.array(exports.SupportedPaymentKindSchema),
});
//# sourceMappingURL=x402Specs.js.map