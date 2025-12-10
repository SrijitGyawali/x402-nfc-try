import { z } from "zod";
import { SettleResponse } from "./x402Specs";
export declare const facilitatorRequestSchema: any;
export type FacilitatorRequest = z.infer<typeof facilitatorRequestSchema>;
/**
 * Encodes a settlement response into a base64 header string
 *
 * @param response - The settlement response to encode
 * @returns A base64 encoded string containing the settlement response
 */
export declare function settleResponseHeader(response: SettleResponse): string;
/**
 * Decodes a base64 header string back into a settlement response
 *
 * @param header - The base64 encoded settlement response header
 * @returns The decoded settlement response object
 */
export declare function settleResponseFromHeader(header: string): SettleResponse;
//# sourceMappingURL=facilitator.d.ts.map