import dotenv from "dotenv";
dotenv.config();
import { ERC8004Client, EthersAdapter } from "../src";
import { ethers } from "ethers";
import {
  TopicMessageSubmitTransaction,
  Client,
  PrivateKey,
} from "@hashgraph/sdk";

const registrationURI = `ipfs://${generateRandomCIDv0()}`;

// Contract addresses - use environment variables or default to verified testnet addresses
// Note: The verified addresses (0x4c74...) are full implementation contracts
// The newly deployed addresses (0x6141...) are proxy contracts
const IDENTITY_REGISTRY = process.env.IDENTITY_REGISTRY || "0x4c74ebd72921d537159ed2053f46c12a7d8e5923";
const REPUTATION_REGISTRY = process.env.REPUTATION_REGISTRY || "0xc565edcba77e3abeade40bfd6cf6bf583b3293e0";
const VALIDATION_REGISTRY = process.env.VALIDATION_REGISTRY || "0x18df085d85c586e9241e0cd121ca422f571c2da6";

/**
 * Generate a random CIDv0 (Qm...) for testing purposes
 * CIDv0 format: base58(0x12 + 0x20 + 32 random bytes)
 */
function generateRandomCIDv0(): string {
  // Base58 alphabet
  const BASE58_ALPHABET =
    "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

  // Create random 32 bytes
  const randomBytes = ethers.randomBytes(32);

  // Build CIDv0 structure: [0x12 (sha256), 0x20 (32 bytes), ...random bytes...]
  const cidBytes = new Uint8Array(34);
  cidBytes[0] = 0x12; // sha256
  cidBytes[1] = 0x20; // 32 bytes length
  cidBytes.set(randomBytes, 2);

  // Encode to base58
  const bytes = Array.from(cidBytes);
  let num = BigInt(
    "0x" + bytes.map((b) => b.toString(16).padStart(2, "0")).join("")
  );

  let encoded = "";
  while (num > 0n) {
    const remainder = Number(num % 58n);
    encoded = BASE58_ALPHABET[remainder] + encoded;
    num = num / 58n;
  }

  // Handle leading zeros
  for (let i = 0; i < cidBytes.length && cidBytes[i] === 0; i++) {
    encoded = "1" + encoded;
  }

  return encoded;
}

function buildAgentMetadata(registeredAgentId: bigint) {
  const numericAgentId = Number(registeredAgentId);
  if (!Number.isSafeInteger(numericAgentId)) {
    throw new Error("Agent ID exceeds JavaScript safe integer range");
  }

  return {
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: "Hello Agent",
    description:
      "Hello Agent runs on the x402 Hedera Express server and offers a paid chat endpoint that responds with friendly greetings via the /a2a route.",
    endpoints: [
      {
        name: "A2A",
        endpoint: "http://localhost:4021/a2a/.well-known/agent-card.json",
        version: "0.3.0",
      },
    ],
    registrations: [
      {
        agentId: numericAgentId,
        agentRegistry: `eip155:296:${IDENTITY_REGISTRY}`,
      },
    ],
    supportedTrust: ["reputation"],
  };
}

async function main() {
  console.log("🚀 ERC-8004 SDK Test\n");

  // Connect to Hedera
  console.log("Connecting to Hedera");
  const provider = new ethers.JsonRpcProvider(process.env.HEDERA_RPC_URL || "");
  
  // Support multiple environment variable names for private keys
  const HEDERA_TESTNET_PRIVATE_KEY_1 =
    (process.env.HEDERA_TESTNET_PRIVATE_KEY_1 || 
     process.env.HEDERA_DEPLOYER_PRIVATE_KEY || 
     "").trim();
  const HEDERA_TESTNET_PRIVATE_KEY_2 =
    (process.env.HEDERA_TESTNET_PRIVATE_KEY_2 || 
     process.env.HEDERA_DEPLOYER_PRIVATE_KEY || 
     "").trim();
  
  // Validate private keys
  if (!HEDERA_TESTNET_PRIVATE_KEY_1) {
    throw new Error(
      "Private key is required in .env file. " +
      "Please set one of: HEDERA_TESTNET_PRIVATE_KEY_1 or HEDERA_DEPLOYER_PRIVATE_KEY"
    );
  }
  
  // Ensure private key is in correct format (64 hex chars, with or without 0x)
  const normalizePrivateKey = (key: string): string => {
    // Remove all whitespace (spaces, newlines, tabs, etc.)
    const cleaned = key.replace(/\s+/g, "");
    // Remove 0x prefix if present
    let withoutPrefix = cleaned.startsWith("0x") ? cleaned.slice(2) : cleaned;
    
    // Handle common issues: if 65 chars, take first 64 (likely extra character)
    if (withoutPrefix.length === 65) {
      console.warn(
        `⚠️  Warning: Private key has 65 characters (expected 64). ` +
        `Taking first 64 characters. Please check your .env file for extra characters.`
      );
      withoutPrefix = withoutPrefix.slice(0, 64);
    }
    
    // Validate length (should be 64 hex characters = 32 bytes)
    if (withoutPrefix.length !== 64) {
      throw new Error(
        `Invalid private key length: expected 64 hex characters (32 bytes), got ${withoutPrefix.length}. ` +
        `Please check your .env file:\n` +
        `  1. Ensure the key is exactly 64 hex characters (or 66 with 0x prefix)\n` +
        `  2. Remove any trailing spaces, newlines, or extra characters\n` +
        `  3. Example format: HEDERA_TESTNET_PRIVATE_KEY_1=7d32d563dce16341cb8bfd41b957a2b37ebf102d4a20cc18cbe187b123f12e\n` +
        `     Or with prefix: HEDERA_TESTNET_PRIVATE_KEY_1=0x7d32d563dce16341cb8bfd41b957a2b37ebf102d4a20cc18cbe187b123f12e`
      );
    }
    // Validate hex format
    if (!/^[0-9a-fA-F]{64}$/.test(withoutPrefix)) {
      throw new Error(
        `Invalid private key format: must be 64 hexadecimal characters. ` +
        `Found invalid characters in key. Please ensure your .env file contains only hex characters (0-9, a-f, A-F).`
      );
    }
    return withoutPrefix;
  };
  
  const normalizedKey1 = normalizePrivateKey(HEDERA_TESTNET_PRIVATE_KEY_1);
  const agentOwner = new ethers.Wallet(normalizedKey1, provider);
  
  // For feedback test, we need a different address
  // If second key not provided, use the same address (feedback will be skipped)
  let normalizedKey2: string;
  let feedbackGiver: ethers.Wallet;
  
  if (HEDERA_TESTNET_PRIVATE_KEY_2 && HEDERA_TESTNET_PRIVATE_KEY_2.trim()) {
    normalizedKey2 = normalizePrivateKey(HEDERA_TESTNET_PRIVATE_KEY_2);
    feedbackGiver = new ethers.Wallet(normalizedKey2, provider);
  } else {
    // Use same wallet if second key not provided (feedback test will be skipped)
    feedbackGiver = agentOwner;
    normalizedKey2 = normalizedKey1;
  }

  // Hedera SDK client setup (optional - only needed for HCS topic messages)
  // Account ID is optional - can derive from private key if needed
  const hederaAccountId = process.env.HEDERA_TESTNET_ACCOUNT_1 || 
    process.env.HEDERA_ACCOUNT_ID;
  
  let client: Client | null = null;
  if (hederaAccountId) {
    try {
      client = Client.forTestnet().setOperator(
        hederaAccountId,
        PrivateKey.fromStringECDSA(normalizedKey1)
      );
    } catch (error: any) {
      console.warn(`⚠️  Warning: Could not set up Hedera SDK client: ${error.message}`);
      console.warn(`   HCS topic messages will be skipped. Account ID format: 0.0.123456`);
      client = null;
    }
  } else {
    console.warn(`⚠️  Warning: HEDERA_TESTNET_ACCOUNT_1 or HEDERA_ACCOUNT_ID not set.`);
    console.warn(`   HCS topic messages will be skipped. This is optional for basic testing.`);
  }

  // Create adapter for agent owner
  const agentAdapter = new EthersAdapter(provider, agentOwner);

  // Initialize SDK with adapter for agent owner
  const agentClient = new ERC8004Client({
    adapter: agentAdapter,
    addresses: {
      identityRegistry: IDENTITY_REGISTRY,
      reputationRegistry: REPUTATION_REGISTRY,
      validationRegistry: VALIDATION_REGISTRY,
      chainId: 296, // Hardhat chain ID
    },
  });

  const agentOwnerAddress = agentOwner.address;
  const feedbackGiverAddress = feedbackGiver.address;
  
  // Create SDK instance for feedback giver (only if different address)
  let feedbackAdapter: EthersAdapter;
  let feedbackClient: ERC8004Client;
  
  if (agentOwnerAddress.toLowerCase() !== feedbackGiverAddress.toLowerCase()) {
    feedbackAdapter = new EthersAdapter(provider, feedbackGiver);
    feedbackClient = new ERC8004Client({
      adapter: feedbackAdapter,
      addresses: {
        identityRegistry: IDENTITY_REGISTRY,
        reputationRegistry: REPUTATION_REGISTRY,
        validationRegistry: VALIDATION_REGISTRY,
        chainId: 296,
      },
    });
  } else {
    // Use agent client if same address (feedback will fail, but other tests can run)
    feedbackAdapter = agentAdapter;
    feedbackClient = agentClient;
  }
  console.log(`Agent Owner: ${agentOwnerAddress}`);
  console.log(`Feedback Giver: ${feedbackGiverAddress}`);
  
  // Check if addresses are the same
  if (agentOwnerAddress.toLowerCase() === feedbackGiverAddress.toLowerCase()) {
    console.warn(`⚠️  Warning: Agent owner and feedback giver are the same address!`);
    console.warn(`   Feedback test will fail with "Self-feedback not allowed" error.`);
    console.warn(`   Set HEDERA_TESTNET_PRIVATE_KEY_2 in .env to use a different address.\n`);
  } else {
    console.log(`✅ Using different addresses for owner and feedback giver\n`);
  }

  // Register a single agent that will be used for all tests
  console.log("Registering agent with URI and metadata...");
  let agentId: bigint;
  try {
    const result = await agentClient.identity.register();
    agentId = result.agentId;
    console.log(`✅ Registered agent ID: ${agentId}`);
    console.log(`   TX Hash: ${result.txHash}`);
    console.log(
      `   🔍 View on Etherscan: https://hashscan.io/testnet/tx/${result.txHash}`
    );
    console.log(`   Owner: ${await agentClient.identity.getOwner(agentId)}`);
    console.log(`   URI: ${await agentClient.identity.getTokenURI(agentId)}`);

    console.log(
      "   Updating agentMetadata with EIP-8004 registration schema..."
    );
    const metadataPayload = JSON.stringify(buildAgentMetadata(agentId));
    const metadataResult = await agentClient.identity.setMetadata(
      agentId,
      "agentMetadata",
      metadataPayload
    );
    console.log(`   Metadata update TX Hash: ${metadataResult.txHash}`);

    // Read back metadata
    const storedMetadata = await agentClient.identity.getMetadata(
      agentId,
      "agentMetadata"
    );
    let parsedMetadata: Record<string, unknown> | null = null;
    try {
      parsedMetadata = JSON.parse(storedMetadata);
    } catch (parseError) {
      console.warn("   Unable to parse agentMetadata JSON");
    }
    console.log(
      "   Metadata - agentMetadata:",
      parsedMetadata ?? storedMetadata
    );
    console.log();
  } catch (error: any) {
    console.error(`❌ Error: ${error.message}\n`);
    return;
  }

  // Test 1: Set metadata after registration
  console.log("Test 1: Set metadata after registration");
  try {
    const setMetadataResult = await agentClient.identity.setMetadata(
      agentId,
      "status",
      "active"
    );
    const status = await agentClient.identity.getMetadata(agentId, "status");
    console.log(`   Set metadata - status: ${status}`);
    console.log(`   TX Hash: ${setMetadataResult.txHash}`);
    console.log(
      `   🔍 View on Etherscan: https://hashscan.io/testnet/tx/${setMetadataResult.txHash}\n`
    );
  } catch (error: any) {
    console.error(`❌ Error: ${error.message}\n`);
  }

  // Test 2: Create feedbackAuth and submit feedback
  console.log("Test 2: Create feedbackAuth and submit feedback");
  
  // Skip feedback test if same address (will fail with self-feedback error)
  if (agentOwnerAddress.toLowerCase() === feedbackGiverAddress.toLowerCase()) {
    console.log(`   ⚠️  Skipping feedback test - agent owner and feedback giver are the same address.`);
    console.log(`   To test feedback, set HEDERA_TESTNET_PRIVATE_KEY_2 in .env with a different private key.\n`);
  } else {
    try {
    // Get chain ID
    const chainId = await agentClient.getChainId();

    // Get the last feedback index for the feedback giver
    const lastIndex = await agentClient.reputation.getLastIndex(
      agentId,
      feedbackGiverAddress
    );
    console.log(`   Last feedback index: ${lastIndex}`);

    // Create feedbackAuth (agent owner authorizes feedback giver)
    const feedbackAuth = agentClient.reputation.createFeedbackAuth(
      agentId,
      feedbackGiverAddress,
      lastIndex + BigInt(1), // Allow next feedback
      BigInt(Math.floor(Date.now() / 1000) + 3600), // Valid for 1 hour
      BigInt(chainId),
      agentOwnerAddress
    );
    console.log(
      `✅ FeedbackAuth created (indexLimit: ${feedbackAuth.indexLimit})`
    );

    // Agent owner signs the feedbackAuth
    const signedAuth = await agentClient.reputation.signFeedbackAuth(
      feedbackAuth
    );
    console.log(`✅ FeedbackAuth signed: ${signedAuth.slice(0, 20)}...`);

    // HCS topic message (optional - only if Hedera SDK client is available)
    let feedbackUri: string;
    if (client) {
      try {
        const topicId = process.env.HEDERA_TOPIC_ID || "0.0.7135055";
        const feedbackMessage = `{
  "agentRegistry": "eip155:296:${IDENTITY_REGISTRY}",
  "agentId": ${agentId},
  "clientAddress": "eip155:296:${feedbackGiverAddress}",
  "createdAt": "${new Date().toISOString()}",
  "feedbackAuth": "${feedbackAuth}",
  "score": 100,
}`;
        const txTopicMessageSubmit = await new TopicMessageSubmitTransaction()
          .setTopicId(topicId)
          .setMessage(feedbackMessage)
          .execute(client);

        //Request the receipt of the transaction
        const receiptTopicMessageSubmitTx = await txTopicMessageSubmit.getReceipt(
          client
        );

        feedbackUri = `hcs://${topicId}/${receiptTopicMessageSubmitTx.topicSequenceNumber}`;
        console.log(`   ✅ HCS feedback URI: ${feedbackUri}`);
      } catch (error: any) {
        console.warn(`   ⚠️  HCS topic message failed: ${error.message}`);
        console.warn(`   Using IPFS URI fallback`);
        feedbackUri = `ipfs://QmFeedbackData${Date.now()}`;
      }
    } else {
      // Fallback to IPFS URI if HCS is not available
      feedbackUri = `ipfs://QmFeedbackData${Date.now()}`;
      console.log(`   ℹ️  Using IPFS URI (HCS not configured): ${feedbackUri}`);
    }

    // Feedback giver submits feedback
    const feedbackResult = await feedbackClient.reputation.giveFeedback({
      agentId,
      score: 95,
      tag1: "excellent",
      tag2: "reliable",
      feedbackUri,
      feedbackAuth: signedAuth,
    });
    console.log(`✅ Feedback submitted!`);
    console.log(`   Score: 95 / 100`);
    console.log(`   Tags: excellent, reliable`);
    console.log(`   TX Hash: ${feedbackResult.txHash}`);
    console.log(
      `   🔍 View on Etherscan: https://hashscan.io/testnet/tx/${feedbackResult.txHash}`
    );

    // Read the feedback back
    // Note: Feedback indices are 1-based in the smart contract
    // After submitting feedback, lastIndex is incremented to 1
    const feedback = await feedbackClient.reputation.readFeedback(
      agentId,
      feedbackGiverAddress,
      lastIndex + BigInt(1) // Use the new index after submission
    );
    console.log(`✅ Feedback retrieved:`);
    console.log(`   Score: ${feedback.score} / 100`);
    console.log(`   Tag1: ${feedback.tag1}`);
    console.log(`   Tag2: ${feedback.tag2}`);

    // Get reputation summary
    const summary = await agentClient.reputation.getSummary(agentId);
    console.log(`✅ Reputation summary:`);
    console.log(`   Feedback Count: ${summary.count}`);
    console.log(`   Average Score: ${summary.averageScore} / 100\n`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}\n`);
      if (error.message.includes("Self-feedback not allowed")) {
        console.log(`   ℹ️  This error is expected when agent owner and feedback giver are the same.`);
        console.log(`   Set HEDERA_TESTNET_PRIVATE_KEY_2 to test feedback functionality.\n`);
      }
    }
  }
  
  console.log("✨ All tests completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
