/**
 * NFC Payment Processor Server
 * 
 * Express server with:
 * - QR code generation endpoint
 * - Webhook endpoint for pre-signed transactions
 * - Payment processing with Hedera SDK
 * - Mirror Node verification
 * - Reputation updates
 */

import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response } from "express";
import { generatePaymentQR, parsePaymentQR, type PaymentQRData } from "./qr-generator";
import { verifyTransactionViaMirrorNode } from "./mirror-node-verifier";
import { ethers } from "ethers";
import type { WebhookHandlerConfig, WebhookPaymentRequest } from "./webhook-handler";
import { updateAgentReputationAfterPayment } from "./reputation-updater";

const app = express();
app.use(express.json());

// Configuration
const PORT = process.env.PORT || 4022;
const HEDERA_NETWORK = (process.env.HEDERA_NETWORK || "hedera-testnet") as "hedera-testnet" | "hedera-mainnet";
const FACILITATOR_PRIVATE_KEY = process.env.FACILITATOR_PRIVATE_KEY || "";
const FACILITATOR_ACCOUNT_ID = process.env.FACILITATOR_ACCOUNT_ID || "";
const BACKEND_URL = process.env.BACKEND_URL || `http://localhost:${PORT}`;

// ERC-8004 Configuration
const IDENTITY_REGISTRY = process.env.IDENTITY_REGISTRY || "0x4c74ebd72921d537159ed2053f46c12a7d8e5923";
const REPUTATION_REGISTRY = process.env.REPUTATION_REGISTRY || "0xc565edcba77e3abeade40bfd6cf6bf583b3293e0";
const VALIDATION_REGISTRY = process.env.VALIDATION_REGISTRY || "0x18df085d85c586e9241e0cd121ca422f571c2da6";
const HEDERA_RPC_URL = process.env.HEDERA_RPC_URL || "https://testnet.hashio.io/api";
const ERC8004_SIGNER_PRIVATE_KEY = process.env.ERC8004_SIGNER_PRIVATE_KEY || process.env.FACILITATOR_PRIVATE_KEY || "";

// Initialize webhook handler config
let webhookConfig: WebhookHandlerConfig | null = null;

function initializeWebhookConfig(): WebhookHandlerConfig | null {
  if (!FACILITATOR_PRIVATE_KEY || !FACILITATOR_ACCOUNT_ID) {
    console.warn("⚠️  Facilitator credentials not configured. Webhook will be disabled.");
    return null;
  }

  // Initialize ERC-8004 client if credentials available
  let erc8004Config: WebhookHandlerConfig["erc8004Config"] | undefined;

  if (ERC8004_SIGNER_PRIVATE_KEY) {
    try {
      const provider = new ethers.JsonRpcProvider(HEDERA_RPC_URL);
      const normalizedKey = ERC8004_SIGNER_PRIVATE_KEY.replace(/\s+/g, "").replace(/^0x/, "");
      const signer = new ethers.Wallet(normalizedKey, provider);
      const chainId = HEDERA_NETWORK === "hedera-testnet" ? 296 : 295;

      erc8004Config = {
        identityRegistry: IDENTITY_REGISTRY,
        reputationRegistry: REPUTATION_REGISTRY,
        validationRegistry: VALIDATION_REGISTRY,
        chainId,
        provider,
        signer,
      };
    } catch (error) {
      console.warn("⚠️  Failed to initialize ERC-8004 config:", error);
    }
  }

  return {
    hederaNetwork: HEDERA_NETWORK,
    facilitatorPrivateKey: FACILITATOR_PRIVATE_KEY,
    facilitatorAccountId: FACILITATOR_ACCOUNT_ID,
    erc8004Config,
    enableReputationUpdate: true,
    enableMirrorVerification: true,
  };
}

// Health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "nfc-payment-processor",
    network: HEDERA_NETWORK,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Generate QR code for NFC payment
 * 
 * POST /api/qr/generate
 * Body: { agentAddress, amount, tokenId, chainId }
 */
app.post("/api/qr/generate", async (req: Request, res: Response) => {
  try {
    const { agentAddress, amount, tokenId, chainId } = req.body;

    if (!agentAddress || !amount || !tokenId || chainId === undefined) {
      return res.status(400).json({
        error: "Missing required fields: agentAddress, amount, tokenId, chainId",
      });
    }

    const qrData: PaymentQRData = {
      agentAddress,
      amount: String(amount),
      tokenId: String(tokenId),
      chainId: Number(chainId),
    };

    const qrResult = await generatePaymentQR(qrData);

    res.json({
      success: true,
      qrCode: qrResult.dataUrl,
      data: JSON.parse(qrResult.jsonData),
    });
  } catch (error) {
    console.error("QR generation error:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to generate QR code",
    });
  }
});

/**
 * Parse QR code data
 * 
 * POST /api/qr/parse
 * Body: { qrData: "json string from QR code" }
 */
app.post("/api/qr/parse", (req: Request, res: Response) => {
  try {
    const { qrData } = req.body;

    if (!qrData) {
      return res.status(400).json({
        error: "qrData is required",
      });
    }

    const parsed = parsePaymentQR(qrData);

    res.json({
      success: true,
      data: parsed,
    });
  } catch (error) {
    console.error("QR parsing error:", error);
    res.status(400).json({
      error: error instanceof Error ? error.message : "Failed to parse QR code",
    });
  }
});

/**
 * Simplified payment endpoint (from frontend)
 * 
 * POST /api/payment
 * Body: { agentAddress, amount, tokenId, buyerAddress, network, agentId?, provider, ... }
 * 
 * Supports:
 * - HashPack (native Hedera): provider='hashpack', hashconnectData
 * - MetaMask (Hedera EVM): provider='metamask', evmAddress
 * - Private Key: provider='privatekey', buyerPrivateKey
 */
app.post("/api/payment", async (req: Request, res: Response) => {
  try {
    // Lazy import to avoid loading heavy deps until needed
    const { processPaymentWebhook } = await import("./webhook-handler");
    const { 
      agentAddress, 
      amount, 
      tokenId, 
      buyerAddress, 
      network, 
      agentId,
      provider,
      buyerPrivateKey,
      evmAddress,
      hashconnectData
    } = req.body;

    if (!agentAddress || !amount || !tokenId || !buyerAddress || !network) {
      return res.status(400).json({
        error: "Missing required fields: agentAddress, amount, tokenId, buyerAddress, network",
      });
    }

    // Initialize config if not already done
    if (!webhookConfig) {
      webhookConfig = initializeWebhookConfig();
      if (!webhookConfig) {
        return res.status(503).json({
          error: "Payment processor not configured. Missing facilitator credentials.",
        });
      }
    }

    const { createHederaSigner } = await import("../../x402-hedera/typescript/packages/x402/src/shared/hedera/wallet");
    const { createAndSignPayment } = await import("../../x402-hedera/typescript/packages/x402/src/schemes/exact/hedera/client");

    let buyerSigner;
    let paymentPayload;
    let paymentRequirements;

    // Handle different wallet providers
    if (provider === 'hashpack') {
      // HashPack: For now, we'll need the private key or use HashConnect API
      // Note: In production, HashPack transactions should be signed on the frontend
      // and sent as pre-signed transactions
      if (!buyerPrivateKey) {
        return res.status(400).json({
          error: "HashPack provider requires buyerPrivateKey or pre-signed transaction",
        });
      }
      buyerSigner = createHederaSigner(network, buyerPrivateKey, buyerAddress);
    } else if (provider === 'metamask' || provider === 'wagmi') {
      // MetaMask: For Hedera EVM, contracts are deployed on EVM-compatible layer
      // The contracts use ERC-20 style tokens on Hedera EVM
      // We can use ethers.js to interact with them
      if (!evmAddress && !buyerAddress) {
        return res.status(400).json({
          error: "MetaMask provider requires evmAddress for Hedera EVM transactions",
        });
      }
      
      // For MetaMask/Wagmi on Hedera EVM:
      // 1. Contracts are ERC-20 compatible (deployed via ethers.js)
      // 2. Token transfers use standard ERC-20 transfer() function
      // 3. We need the EVM address, not account ID
      // 4. MetaMask/Wagmi doesn't expose private keys, so we need frontend signing
      
      if (buyerPrivateKey) {
        // If private key is provided (for testing), use it for signing
        try {
          buyerSigner = createHederaSigner(network, buyerPrivateKey, buyerAddress);
        } catch (error) {
          return res.status(400).json({
            error: `Invalid private key for ${provider}: ${error instanceof Error ? error.message : 'Unknown error'}`,
          });
        }
      } else {
        // For true MetaMask/Wagmi integration, transactions should be signed on frontend
        // and sent as pre-signed. For now, return helpful error.
        return res.status(400).json({
          error: `${provider} requires frontend transaction signing. Private keys cannot be extracted. Please implement frontend signing using wagmi or ethers.js.`,
          hint: "Use wagmi's useWalletClient() or ethers signer to sign transactions on the frontend, then send the signed transaction to the backend.",
        });
      }
    } else if (provider === 'privatekey' || !provider) {
      // Private key wallet (default/fallback)
      if (!buyerPrivateKey) {
        return res.status(400).json({
          error: "Private key provider requires buyerPrivateKey",
        });
      }
      buyerSigner = createHederaSigner(network, buyerPrivateKey, buyerAddress);
    } else {
      return res.status(400).json({
        error: `Unsupported wallet provider: ${provider}`,
      });
    }

    // Create payment requirements
    paymentRequirements = {
      scheme: "exact" as const,
      network,
      maxAmountRequired: String(amount),
      payTo: agentAddress,
      asset: tokenId,
      resource: `${BACKEND_URL}/api/payment`, // Resource URL for payment
      description: `NFC Payment: ${amount} tokens to ${agentAddress}`, // Payment description
      mimeType: "application/json", // Response MIME type
      maxTimeoutSeconds: 300, // 5 minutes timeout
      extra: {
        feePayer: buyerAddress,
      },
    };

    // Create and sign payment
    paymentPayload = await createAndSignPayment(buyerSigner, 1, paymentRequirements);

    // Process payment via webhook handler
    const request: WebhookPaymentRequest = {
      paymentPayload,
      paymentRequirements,
      agentId,
      buyerAddress,
    };

    const result = await processPaymentWebhook(request, webhookConfig);

    if (result.success) {
      res.json({
        success: true,
        transactionId: result.transactionId,
        transactionHash: result.transactionHash,
        verified: result.verified,
        reputationUpdated: result.reputationUpdated,
        feedbackTxHash: result.feedbackTxHash,
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
      });
    }
  } catch (error) {
    console.error("Payment processing error:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
});

/**
 * Webhook endpoint for pre-signed transactions
 * 
 * POST /webhook/payment
 * Body: { paymentPayload, paymentRequirements, agentId?, buyerAddress? }
 */
app.post("/webhook/payment", async (req: Request, res: Response) => {
  try {
    // Lazy import to avoid loading heavy deps until needed
    const { validateWebhookRequest, processPaymentWebhook } = await import("./webhook-handler");
    // Validate request
    const validation = validateWebhookRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.error,
      });
    }

    // Initialize config if not already done
    if (!webhookConfig) {
      webhookConfig = initializeWebhookConfig();
      if (!webhookConfig) {
        return res.status(503).json({
          error: "Payment processor not configured. Missing facilitator credentials.",
        });
      }
    }

    // Process payment
    const request: WebhookPaymentRequest = {
      paymentPayload: req.body.paymentPayload,
      paymentRequirements: req.body.paymentRequirements,
      agentId: req.body.agentId,
      buyerAddress: req.body.buyerAddress,
    };

    const result = await processPaymentWebhook(request, webhookConfig);

    if (result.success) {
      res.json({
        success: true,
        transactionId: result.transactionId,
        transactionHash: result.transactionHash,
        verified: result.verified,
        reputationUpdated: result.reputationUpdated,
        feedbackTxHash: result.feedbackTxHash,
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
      });
    }
  } catch (error) {
    console.error("Webhook processing error:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
});

/**
 * Verify transaction via Mirror Node
 * 
 * GET /api/verify/:transactionId
 */
app.get("/api/verify/:transactionId", async (req: Request, res: Response) => {
  try {
    const { transactionId } = req.params;
    const network = (req.query.network as string) || HEDERA_NETWORK;

    const status = await verifyTransactionViaMirrorNode(transactionId, network);

    res.json({
      success: true,
      transactionId: status.transactionId,
      status: status.status,
      consensusTimestamp: status.consensusTimestamp,
      result: status.result,
      transfers: status.transfers,
    });
  } catch (error) {
    console.error("Verification error:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to verify transaction",
    });
  }
});

/**
 * Record a settled payment by Hedera Transaction ID and optionally update ERC-8004 reputation.
 *
 * POST /api/payment/record
 * Body: { transactionId: string; agentId?: string; buyerAddress?: string }
 */
app.post("/api/payment/record", async (req: Request, res: Response) => {
  try {
    const { transactionId, agentId, buyerAddress } = req.body as {
      transactionId?: string;
      agentId?: string;
      buyerAddress?: string;
    };

    if (!transactionId) {
      return res.status(400).json({ error: "transactionId is required" });
    }

    // Verify transaction via Mirror Node
    const status = await verifyTransactionViaMirrorNode(transactionId, HEDERA_NETWORK);
    if (status.status !== "SUCCESS") {
      return res.status(400).json({
        success: false,
        verified: false,
        status: status.status,
        message: "Transaction not confirmed as SUCCESS on Mirror Node",
      });
    }

    // Initialize config if needed
    if (!webhookConfig) {
      webhookConfig = initializeWebhookConfig();
    }

    // Optionally perform ERC-8004 reputation update
    let reputationUpdated = false;
    let feedbackTxHash: string | undefined;

    if (webhookConfig?.erc8004Config && webhookConfig.enableReputationUpdate !== false && agentId) {
      try {
        const { provider, signer, identityRegistry, reputationRegistry, validationRegistry, chainId } =
          webhookConfig.erc8004Config;
        // Lazy import to avoid loading erc-8004-js at startup
        const { ERC8004Client, EthersAdapter } = await import("../../erc-8004-js/src");
        const adapter = new EthersAdapter(provider, signer);
        const erc8004Client = new ERC8004Client({
          adapter,
          addresses: {
            identityRegistry,
            reputationRegistry,
            validationRegistry,
            chainId,
          },
        });

        // Derive a rough payment amount from positive transfers (token or hbar)
        const amountFromTransfers = (() => {
          if (!status.transfers || status.transfers.length === 0) return 0n;
          const positives = status.transfers
            .filter(t => typeof t.amount === "number" && t.amount > 0)
            .map(t => BigInt(t.amount));
          return positives.reduce((acc, v) => acc + v, 0n);
        })();

        const repResult = await updateAgentReputationAfterPayment({
          agentId: BigInt(agentId),
          paymentAmount: amountFromTransfers > 0n ? amountFromTransfers : 1n,
          buyerAddress: buyerAddress || (await signer.getAddress()),
          transactionHash: status.transactionId,
          erc8004Client,
        });

        reputationUpdated = repResult.success;
        feedbackTxHash = repResult.feedbackTxHash;
      } catch (repError) {
        console.warn("Reputation update skipped/failed:", repError);
      }
    }

    res.json({
      success: true,
      verified: true,
      transactionId: status.transactionId,
      status: status.status,
      consensusTimestamp: status.consensusTimestamp,
      reputationUpdated,
      feedbackTxHash,
    });
  } catch (error) {
    console.error("Record payment error:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to record payment",
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 NFC Payment Processor Server running on port ${PORT}`);
  console.log(`📡 Network: ${HEDERA_NETWORK}`);
  console.log(`\nEndpoints:`);
  console.log(`  POST /api/payment - Process payment from frontend`);
  console.log(`  POST /api/qr/generate - Generate payment QR code`);
  console.log(`  POST /api/qr/parse - Parse QR code data`);
  console.log(`  POST /webhook/payment - Process payment webhook (advanced)`);
  console.log(`  POST /api/payment/record - Record an already-settled payment and update reputation`);
  console.log(`  GET  /api/verify/:transactionId - Verify transaction`);
  console.log(`  GET  /health - Health check\n`);
  
  // Initialize webhook config
  webhookConfig = initializeWebhookConfig();
  if (webhookConfig) {
    console.log(`✅ Webhook handler configured`);
    if (webhookConfig.erc8004Config) {
      console.log(`✅ ERC-8004 reputation updates enabled`);
    }
  } else {
    console.log(`⚠️  Webhook handler not configured (check environment variables)`);
  }
});


