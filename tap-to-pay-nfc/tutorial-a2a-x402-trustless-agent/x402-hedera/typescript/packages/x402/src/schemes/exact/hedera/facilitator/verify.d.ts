import { VerifyResponse, PaymentPayload, PaymentRequirements } from "../../../../types/verify";
import { Transaction } from "@hashgraph/sdk";
import { HederaSigner } from "../../../../shared/hedera";
/**
 * Verify the payment payload against the payment requirements.
 *
 * @param signer - The Hedera signer that will verify the transaction
 * @param payload - The payment payload to verify
 * @param paymentRequirements - The payment requirements to verify against
 * @returns A VerifyResponse indicating if the payment is valid and any invalidation reason
 */
export declare function verify(signer: HederaSigner, payload: PaymentPayload, paymentRequirements: PaymentRequirements): Promise<VerifyResponse>;
/**
 * Verify that the scheme and network are supported.
 *
 * @param payload - The payment payload to verify
 * @param paymentRequirements - The payment requirements to verify against
 */
export declare function verifySchemesAndNetworks(payload: PaymentPayload, paymentRequirements: PaymentRequirements): void;
/**
 * Perform transaction introspection to validate the transaction structure and transfer details.
 *
 * @param signer - The facilitator signer
 * @param transaction - The Hedera transaction to inspect
 * @param paymentRequirements - The payment requirements to verify against
 */
export declare function transactionIntrospection(signer: HederaSigner, transaction: Transaction, paymentRequirements: PaymentRequirements): Promise<void>;
//# sourceMappingURL=verify.d.ts.map