/**
 * Extract bytecode from existing deployed ERC-8004 contracts
 * 
 * This script queries the Hedera blockchain to get the bytecode
 * from already deployed contracts, which can then be used to
 * deploy new instances.
 * 
 * Usage:
 *   ts-node scripts/extract-bytecode-from-deployment.ts
 */

import dotenv from "dotenv";
dotenv.config();
import { ethers } from "ethers";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";

// Get __dirname for CommonJS (ts-node uses CommonJS by default)
// In CommonJS, __dirname is automatically available
// @ts-ignore - __dirname is a global in CommonJS
const scriptDir = typeof __dirname !== "undefined" ? __dirname : process.cwd();

// Existing testnet contract addresses
const TESTNET_ADDRESSES = {
  identityRegistry: "0x4c74ebd72921d537159ed2053f46c12a7d8e5923",
  reputationRegistry: "0xc565edcba77e3abeade40bfd6cf6bf583b3293e0",
  validationRegistry: "0x18df085d85c586e9241e0cd121ca422f571c2da6",
};

/**
 * Get contract bytecode from blockchain
 */
async function getContractBytecode(
  provider: ethers.Provider,
  contractAddress: string
): Promise<string> {
  console.log(`  Fetching bytecode from ${contractAddress}...`);
  const code = await provider.getCode(contractAddress);
  
  if (!code || code === "0x") {
    throw new Error(`No bytecode found at address ${contractAddress}. Contract may not be deployed.`);
  }
  
  return code;
}

/**
 * Extract bytecode from all contracts and save to files
 */
async function extractBytecode(
  rpcUrl: string,
  addresses: {
    identityRegistry: string;
    reputationRegistry: string;
    validationRegistry: string;
  }
): Promise<void> {
  console.log("\n🔍 Extracting bytecode from deployed contracts\n");
  console.log(`RPC URL: ${rpcUrl}\n`);

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  
  // Check connection
  try {
    const blockNumber = await provider.getBlockNumber();
    console.log(`✅ Connected to network (Block: ${blockNumber})\n`);
  } catch (error: any) {
    throw new Error(`Failed to connect to RPC: ${error.message}`);
  }

  const bytecodeDir = join(scriptDir, "../contracts/bytecode");
  
  // Create directory if it doesn't exist
  try {
    await mkdir(bytecodeDir, { recursive: true });
  } catch (error) {
    // Directory might already exist, that's fine
  }

  const results: Record<string, string> = {};

  // Extract IdentityRegistry bytecode
  console.log("📝 Step 1: Extracting IdentityRegistry bytecode...");
  try {
    const bytecode = await getContractBytecode(provider, addresses.identityRegistry);
    const filePath = join(bytecodeDir, "IdentityRegistry.bin");
    await writeFile(filePath, bytecode, "utf-8");
    results.identityRegistry = bytecode;
    console.log(`  ✅ Saved to: ${filePath}`);
    console.log(`  📊 Bytecode length: ${bytecode.length} characters\n`);
  } catch (error: any) {
    console.error(`  ❌ Error: ${error.message}\n`);
    throw error;
  }

  // Extract ReputationRegistry bytecode
  console.log("⭐ Step 2: Extracting ReputationRegistry bytecode...");
  try {
    const bytecode = await getContractBytecode(provider, addresses.reputationRegistry);
    const filePath = join(bytecodeDir, "ReputationRegistry.bin");
    await writeFile(filePath, bytecode, "utf-8");
    results.reputationRegistry = bytecode;
    console.log(`  ✅ Saved to: ${filePath}`);
    console.log(`  📊 Bytecode length: ${bytecode.length} characters\n`);
  } catch (error: any) {
    console.error(`  ❌ Error: ${error.message}\n`);
    throw error;
  }

  // Extract ValidationRegistry bytecode
  console.log("🔍 Step 3: Extracting ValidationRegistry bytecode...");
  try {
    const bytecode = await getContractBytecode(provider, addresses.validationRegistry);
    const filePath = join(bytecodeDir, "ValidationRegistry.bin");
    await writeFile(filePath, bytecode, "utf-8");
    results.validationRegistry = bytecode;
    console.log(`  ✅ Saved to: ${filePath}`);
    console.log(`  📊 Bytecode length: ${bytecode.length} characters\n`);
  } catch (error: any) {
    console.error(`  ❌ Error: ${error.message}\n`);
    throw error;
  }

  console.log("=".repeat(60));
  console.log("✅ Bytecode extraction complete!");
  console.log("=".repeat(60));
  console.log("\n📁 Files saved to: contracts/bytecode/");
  console.log("   - IdentityRegistry.bin");
  console.log("   - ReputationRegistry.bin");
  console.log("   - ValidationRegistry.bin");
  console.log("\n💡 You can now deploy these contracts using:");
  console.log("   npm run deploy:hedera:testnet");
  console.log("\n" + "=".repeat(60));
}

/**
 * Main execution
 */
async function main() {
  const network = (process.env.HEDERA_NETWORK || "testnet") as "testnet" | "mainnet";
  const rpcUrl = process.env.HEDERA_RPC_URL || 
    (network === "testnet" 
      ? "https://testnet.hashio.io/api" 
      : "https://mainnet.hashio.io/api");

  // Use testnet addresses by default, or allow custom addresses
  const addresses = {
    identityRegistry: process.env.IDENTITY_REGISTRY || TESTNET_ADDRESSES.identityRegistry,
    reputationRegistry: process.env.REPUTATION_REGISTRY || TESTNET_ADDRESSES.reputationRegistry,
    validationRegistry: process.env.VALIDATION_REGISTRY || TESTNET_ADDRESSES.validationRegistry,
  };

  console.log("Contract addresses to extract:");
  console.log(`  IdentityRegistry:  ${addresses.identityRegistry}`);
  console.log(`  ReputationRegistry: ${addresses.reputationRegistry}`);
  console.log(`  ValidationRegistry: ${addresses.validationRegistry}`);

  try {
    await extractBytecode(rpcUrl, addresses);
  } catch (error: any) {
    console.error("\n❌ Extraction failed:");
    console.error(error.message);
    if (error.stack) {
      console.error("\nStack trace:");
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Run if executed directly
// @ts-ignore - require.main is available in CommonJS
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export { extractBytecode, getContractBytecode };

