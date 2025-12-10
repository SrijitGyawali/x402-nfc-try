/**
 * Webhook Handler for NFC Payment Processor
 * 
 * Receives pre-signed transactions from NFC devices
 * Processes payment via Hedera SDK
 * Verifies via Mirror Node
 * Updates reputation
 */

// Use relative paths that work from the nfc-payment-processor directory
import { settle } from "../../x402-hedera/typescript/packages/x402/src/schemes/exact/hedera/facilitator/settle";
import { verifyTransactionViaMirrorNode, waitForTransactionConfirmation } from "./mirror-node-verifier";
import { updateAgentReputationAfterPayment, type ReputationUpdateParams } from "./reputation-updater";
import { HederaSigner, createHederaSigner } from "../../x402-hedera/typescript/packages/x402/src/shared/hedera/wallet";
import { PaymentPayload, PaymentRequirements } from "../../x402-hedera/typescript/packages/x402/src/types/verify";
import { ERC8004Client, EthersAdapter } from "../../erc-8004-js/src";
import { ethers } from "ethers";

export interface WebhookPaymentRequest {
  paymentPayload: PaymentPayload;
  paymentRequirements: PaymentRequirements;
  agentId?: string; // Optional: agent ID for reputation update
  buyerAddress?: string; // Optional: buyer address for reputation
}

export interface WebhookPaymentResponse {
  success: boolean;
  transactionId?: string;
  transactionHash?: string;
  verified?: boolean;
  reputationUpdated?: boolean;
  feedbackTxHash?: string;
  error?: string;
}

export interface WebhookHandlerConfig {
  hederaNetwork: "hedera-testnet" | "hedera-mainnet";
  facilitatorPrivateKey: string;
  facilitatorAccountId: string;
  erc8004Config?: {
    identityRegistry: string;
    reputationRegistry: string;
    validationRegistry: string;
    chainId: number;
    provider: ethers.Provider;
    signer: ethers.Signer;
  };
  enableReputationUpdate?: boolean;
  enableMirrorVerification?: boolean;
}

/**
 * Process payment webhook request
 * 
 * @param request - Webhook payment request
 * @param config - Handler configuration
 * @returns Payment processing result
 */
export async function processPaymentWebhook(
  request: WebhookPaymentRequest,
  config: WebhookHandlerConfig
): Promise<WebhookPaymentResponse> {
  const { paymentPayload, paymentRequirements, agentId, buyerAddress } = request;
  const { hederaNetwork, facilitatorPrivateKey, facilitatorAccountId } = config;

  try {
    // 1. Create Hedera signer for facilitator
    const facilitatorSigner = createHederaSigner(
      hederaNetwork,
      facilitatorPrivateKey,
      facilitatorAccountId
    );

    // 2. Settle payment (submit HTS transfer via Hedera SDK)
    console.log("Submitting payment transaction...");
    const settleResponse = await settle(facilitatorSigner, paymentPayload, paymentRequirements);

    if (!settleResponse.success) {
      return {
        success: false,
        error: settleResponse.errorReason || "Payment settlement failed",
      };
    }

    const transactionId = settleResponse.transaction || "";
    console.log(`✅ Payment settled. Transaction ID: ${transactionId}`);

    // 3. Verify transaction via Mirror Node (if enabled)
    let verified = false;
    if (config.enableMirrorVerification !== false) {
      try {
        console.log("Verifying transaction via Mirror Node...");
        const verificationStatus = await waitForTransactionConfirmation(
          transactionId,
          hederaNetwork,
          60000, // 60 second timeout
          2000 // 2 second polling interval
        );

        verified = verificationStatus.status === "SUCCESS";
        console.log(`✅ Transaction verified. Status: ${verificationStatus.status}`);
      } catch (error) {
        console.warn(`⚠️  Mirror Node verification failed: ${error instanceof Error ? error.message : "Unknown error"}`);
        // Continue even if verification fails (transaction might still be processing)
      }
    }

    // 4. Update agent reputation (if enabled and agent ID provided)
    let reputationUpdated = false;
    let feedbackTxHash: string | undefined;

    if (config.enableReputationUpdate !== false && agentId && buyerAddress && config.erc8004Config) {
      try {
        console.log("Updating agent reputation...");
        
        // Create ERC-8004 client
        const erc8004Client = new ERC8004Client({
          adapter: new EthersAdapter(config.erc8004Config.provider, config.erc8004Config.signer),
          addresses: {
            identityRegistry: config.erc8004Config.identityRegistry,
            reputationRegistry: config.erc8004Config.reputationRegistry,
            validationRegistry: config.erc8004Config.validationRegistry,
            chainId: config.erc8004Config.chainId,
          },
        });

        // Extract payment amount from requirements
        const paymentAmount = BigInt(paymentRequirements.maxAmountRequired || "0");

        const reputationResult = await updateAgentReputationAfterPayment({
          agentId: BigInt(agentId),
          paymentAmount,
          buyerAddress,
          transactionHash: transactionId,
          erc8004Client,
        });

        if (reputationResult.success) {
          reputationUpdated = true;
          feedbackTxHash = reputationResult.feedbackTxHash;
          console.log(`✅ Reputation updated. Feedback TX: ${feedbackTxHash}`);
        } else {
          console.warn(`⚠️  Reputation update failed: ${reputationResult.error}`);
        }
      } catch (error) {
        console.warn(`⚠️  Reputation update error: ${error instanceof Error ? error.message : "Unknown error"}`);
        // Continue even if reputation update fails
      }
    }

    return {
      success: true,
      transactionId,
      transactionHash: transactionId, // For compatibility
      verified,
      reputationUpdated,
      feedbackTxHash,
    };
  } catch (error) {
    console.error("Payment webhook processing failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Validate webhook request
 * 
 * @param request - Webhook request to validate
 * @returns Validation result
 */
export function validateWebhookRequest(request: any): {
  valid: boolean;
  error?: string;
} {
  if (!request) {
    return { valid: false, error: "Request body is required" };
  }

  if (!request.paymentPayload) {
    return { valid: false, error: "paymentPayload is required" };
  }

  if (!request.paymentRequirements) {
    return { valid: false, error: "paymentRequirements is required" };
  }

  // Validate payment payload structure
  const payload = request.paymentPayload;
  if (!payload.scheme || !payload.network || !payload.payload) {
    return { valid: false, error: "Invalid paymentPayload structure" };
  }

  // Validate payment requirements structure
  const requirements = request.paymentRequirements;
  if (!requirements.scheme || !requirements.network || !requirements.payTo || !requirements.asset) {
    return { valid: false, error: "Invalid paymentRequirements structure" };
  }

  return { valid: true };
}

