/**
 * Reputation Updater for ERC-8004
 * 
 * Updates agent reputation on-chain after successful payment settlement
 */

import { ERC8004Client, EthersAdapter } from "../../erc-8004-js/src";
import { ethers } from "ethers";

export interface ReputationUpdateParams {
  agentId: bigint;
  paymentAmount: bigint;
  buyerAddress: string;
  transactionHash: string;
  erc8004Client: ERC8004Client;
}

export interface ReputationUpdateResult {
  success: boolean;
  feedbackTxHash?: string;
  error?: string;
}

/**
 * Update agent reputation after successful payment
 * 
 * This function:
 * 1. Creates a positive feedback entry for the agent
 * 2. Links it to the payment transaction
 * 3. Updates reputation score on-chain
 * 
 * @param params - Reputation update parameters
 * @returns Update result with transaction hash
 * 
 * @example
 * ```typescript
 * const result = await updateAgentReputationAfterPayment({
 *   agentId: 253n,
 *   paymentAmount: 1000000n,
 *   buyerAddress: "0x...",
 *   transactionHash: "0.0.123-1234567890-123456789",
 *   erc8004Client: client
 * });
 * ```
 */
export async function updateAgentReputationAfterPayment(
  params: ReputationUpdateParams
): Promise<ReputationUpdateResult> {
  const { agentId, paymentAmount, buyerAddress, transactionHash, erc8004Client } = params;

  try {
    // Get chain ID
    const chainId = await erc8004Client.getChainId();
    const agentOwnerAddress = await erc8004Client.getAddress();
    
    if (!agentOwnerAddress) {
      throw new Error("ERC8004Client must have a signer configured");
    }

    // Get the last feedback index for this buyer
    const lastIndex = await erc8004Client.reputation.getLastIndex(agentId, buyerAddress);

    // Create feedback authorization
    // Agent owner authorizes buyer to give feedback
    const feedbackAuth = erc8004Client.reputation.createFeedbackAuth(
      agentId,
      buyerAddress,
      lastIndex + BigInt(1), // Allow next feedback
      BigInt(Math.floor(Date.now() / 1000) + 3600), // Valid for 1 hour
      BigInt(chainId),
      agentOwnerAddress
    );

    // Agent owner signs the feedback authorization
    const signedAuth = await erc8004Client.reputation.signFeedbackAuth(feedbackAuth);

    // Calculate reputation score based on payment amount
    // Simple scoring: payment amount normalized to 0-100 scale
    // You can adjust this formula based on your needs
    const maxScore = 100;
    const minScore = 50; // Minimum positive score for any payment
    const score = Math.min(
      maxScore,
      Math.max(
        minScore,
        Math.floor(Number(paymentAmount) / 10000) // Adjust divisor based on token decimals
      )
    );

    // Create feedback URI (can be IPFS or HCS)
    const feedbackUri = `payment://${transactionHash}`;

    // Submit feedback
    const feedbackResult = await erc8004Client.reputation.giveFeedback({
      agentId,
      score,
      tag1: "payment-received",
      tag2: "nfc-transaction",
      feedbackUri,
      feedbackAuth: signedAuth,
    });

    return {
      success: true,
      feedbackTxHash: feedbackResult.txHash,
    };
  } catch (error) {
    console.error("Failed to update reputation:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Update reputation with custom feedback
 * 
 * @param params - Reputation update parameters with custom feedback
 * @param customScore - Custom score (0-100)
 * @param customTags - Custom tags
 * @returns Update result
 */
export async function updateReputationWithCustomFeedback(
  params: ReputationUpdateParams,
  customScore: number,
  customTags?: { tag1?: string; tag2?: string }
): Promise<ReputationUpdateResult> {
  const { agentId, buyerAddress, transactionHash, erc8004Client } = params;

  try {
    // Validate score
    if (customScore < 0 || customScore > 100) {
      throw new Error("Score must be between 0 and 100");
    }

    const chainId = await erc8004Client.getChainId();
    const agentOwnerAddress = await erc8004Client.getAddress();
    
    if (!agentOwnerAddress) {
      throw new Error("ERC8004Client must have a signer configured");
    }

    const lastIndex = await erc8004Client.reputation.getLastIndex(agentId, buyerAddress);

    const feedbackAuth = erc8004Client.reputation.createFeedbackAuth(
      agentId,
      buyerAddress,
      lastIndex + BigInt(1),
      BigInt(Math.floor(Date.now() / 1000) + 3600),
      BigInt(chainId),
      agentOwnerAddress
    );

    const signedAuth = await erc8004Client.reputation.signFeedbackAuth(feedbackAuth);
    const feedbackUri = `payment://${transactionHash}`;

    const feedbackResult = await erc8004Client.reputation.giveFeedback({
      agentId,
      score: customScore,
      tag1: customTags?.tag1 || "payment-received",
      tag2: customTags?.tag2 || "nfc-transaction",
      feedbackUri,
      feedbackAuth: signedAuth,
    });

    return {
      success: true,
      feedbackTxHash: feedbackResult.txHash,
    };
  } catch (error) {
    console.error("Failed to update reputation:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

