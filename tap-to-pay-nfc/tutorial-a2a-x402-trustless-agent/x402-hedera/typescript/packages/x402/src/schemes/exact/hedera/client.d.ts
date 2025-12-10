import { PaymentPayload, PaymentRequirements } from "../../../types/verify";
import { HederaSigner } from "../../../shared/hedera";
/**
 * Creates and encodes a payment header for the given client and payment requirements.
 *
 * This function orchestrates the complete payment creation process:
 * 1. Creates and signs a payment transaction
 * 2. Encodes the payment payload into a base64 string
 * 3. Returns the encoded payment header for transmission
 *
 * @param client - The Hedera signer instance used to create the payment header
 * @param x402Version - The version of the X402 protocol to use
 * @param paymentRequirements - The payment requirements containing scheme and network information
 * @returns A promise that resolves to a base64 encoded payment header string
 *
 * @throws Error if payment creation or encoding fails
 *
 * @example
 * ```typescript
 * const paymentHeader = await createPaymentHeader(
 *   hederaSigner,
 *   1,
 *   {
 *     scheme: "exact",
 *     network: "hedera-testnet",
 *     maxAmountRequired: "100000000", // 1 HBAR in tinybars
 *     payTo: "0.0.123456",
 *     asset: "0.0.0", // HBAR
 *     extra: { feePayer: "0.0.789012" }
 *   }
 * );
 * ```
 */
export declare function createPaymentHeader(client: HederaSigner, x402Version: number, paymentRequirements: PaymentRequirements): Promise<string>;
/**
 * Creates and signs a payment for the given client and payment requirements.
 *
 * This function handles the core payment creation workflow:
 * 1. Creates the appropriate transfer transaction (HBAR or token)
 * 2. Signs the transaction with the client's private key
 * 3. Serializes the signed transaction to base64
 * 4. Returns a complete payment payload
 *
 * @param client - The Hedera signer instance used to create and sign the payment tx
 * @param x402Version - The version of the X402 protocol to use
 * @param paymentRequirements - The payment requirements containing transfer details
 * @returns A promise that resolves to a payment payload containing a base64 encoded Hedera transaction
 *
 * @throws Error if transaction creation, signing, or serialization fails
 *
 * @example
 * ```typescript
 * const paymentPayload = await createAndSignPayment(
 *   hederaSigner,
 *   1,
 *   {
 *     scheme: "exact",
 *     network: "hedera-testnet",
 *     maxAmountRequired: "1000000", // Token amount
 *     payTo: "0.0.123456",
 *     asset: "0.0.429274", // Token ID
 *     extra: { feePayer: "0.0.789012" }
 *   }
 * );
 * ```
 */
export declare function createAndSignPayment(client: HederaSigner, x402Version: number, paymentRequirements: PaymentRequirements): Promise<PaymentPayload>;
//# sourceMappingURL=client.d.ts.map