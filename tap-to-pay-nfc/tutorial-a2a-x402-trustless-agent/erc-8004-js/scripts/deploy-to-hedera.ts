/**
 * Deployment script for ERC-8004 contracts on Hedera
 * 
 * This script deploys the three core ERC-8004 contracts:
 * - IdentityRegistry
 * - ReputationRegistry  
 * - ValidationRegistry
 * 
 * Prerequisites:
 * 1. Contract bytecode files in ./contracts/bytecode/
 * 2. Environment variables set in .env file
 * 
 * Usage:
 *   ts-node scripts/deploy-to-hedera.ts
 */

import dotenv from "dotenv";
dotenv.config();
import { ethers } from "ethers";
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { writeFile } from "fs/promises";

// Get __dirname for CommonJS (ts-node uses CommonJS by default)
// In CommonJS, __dirname is automatically available
// @ts-ignore - __dirname is a global in CommonJS
const scriptDir = typeof __dirname !== "undefined" ? __dirname : process.cwd();

// Hedera network configuration
const HEDERA_TESTNET_RPC = process.env.HEDERA_RPC_URL || "https://testnet.hashio.io/api";
const HEDERA_MAINNET_RPC = "https://mainnet.hashio.io/api";

// Chain IDs
const HEDERA_TESTNET_CHAIN_ID = 296;
const HEDERA_MAINNET_CHAIN_ID = 295;

interface DeploymentConfig {
  network: "testnet" | "mainnet";
  privateKey: string;
  identityRegistryBytecode?: string;
  reputationRegistryBytecode?: string;
  validationRegistryBytecode?: string;
  identityRegistryConstructorArgs?: any[];
  reputationRegistryConstructorArgs?: any[];
  validationRegistryConstructorArgs?: any[];
}

interface DeploymentResult {
  identityRegistry: string;
  reputationRegistry: string;
  validationRegistry: string;
  chainId: number;
  network: string;
}

/**
 * Load bytecode from file
 */
function loadBytecode(filename: string): string {
  const bytecodePath = join(scriptDir, "../contracts/bytecode", filename);
  if (!existsSync(bytecodePath)) {
    throw new Error(
      `Bytecode file not found: ${bytecodePath}\n` +
      `Please compile your contracts and place bytecode files in ./contracts/bytecode/`
    );
  }
  const bytecode = readFileSync(bytecodePath, "utf-8").trim();
  if (!bytecode || bytecode === "0x") {
    throw new Error(`Invalid bytecode in ${bytecodePath}`);
  }
  return bytecode;
}

/**
 * Deploy a contract
 */
async function deployContract(
  signer: ethers.Wallet,
  bytecode: string,
  abi: any[],
  constructorArgs: any[] = []
): Promise<{ address: string; txHash: string }> {
  const factory = new ethers.ContractFactory(abi, bytecode, signer);
  console.log(`  Deploying contract...`);
  const contract = await factory.deploy(...constructorArgs);
  const txHash = contract.deploymentTransaction()?.hash || "";
  console.log(`  Transaction hash: ${txHash}`);
  console.log(`  Waiting for confirmation...`);
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log(`  ✅ Contract deployed at: ${address}`);
  return { address, txHash };
}

/**
 * Main deployment function
 */
async function deployERC8004Contracts(
  config: DeploymentConfig
): Promise<DeploymentResult> {
  const { network, privateKey } = config;
  const rpcUrl = network === "testnet" ? HEDERA_TESTNET_RPC : HEDERA_MAINNET_RPC;
  const chainId = network === "testnet" ? HEDERA_TESTNET_CHAIN_ID : HEDERA_MAINNET_CHAIN_ID;

  console.log(`\n🚀 Deploying ERC-8004 contracts to Hedera ${network.toUpperCase()}\n`);
  console.log(`RPC URL: ${rpcUrl}`);
  console.log(`Chain ID: ${chainId}\n`);

  // Setup provider and signer
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const signer = new ethers.Wallet(privateKey, provider);
  const deployerAddress = await signer.getAddress();
  console.log(`Deployer address: ${deployerAddress}`);

  // Check balance
  const balance = await provider.getBalance(deployerAddress);
  console.log(`Deployer balance: ${ethers.formatEther(balance)} HBAR\n`);

  if (balance === 0n) {
    throw new Error("Insufficient balance. Please fund your account with HBAR.");
  }

  // Load ABIs
  const identityABI = JSON.parse(
    readFileSync(join(scriptDir, "../src/abis/IdentityRegistry.json"), "utf-8")
  );
  const reputationABI = JSON.parse(
    readFileSync(join(scriptDir, "../src/abis/ReputationRegistry.json"), "utf-8")
  );
  const validationABI = JSON.parse(
    readFileSync(join(scriptDir, "../src/abis/ValidationRegistry.json"), "utf-8")
  );

  const results: Partial<DeploymentResult> = {
    chainId,
    network,
  };

  // Deploy IdentityRegistry
  console.log("\n📝 Step 1: Deploying IdentityRegistry...");
  let identityRegistryAddress: string;

  if (config.identityRegistryBytecode) {
    const result = await deployContract(
      signer,
      config.identityRegistryBytecode,
      identityABI,
      config.identityRegistryConstructorArgs || []
    );
    identityRegistryAddress = result.address;
  } else {
    // Try to load from file
    try {
      const bytecode = loadBytecode("IdentityRegistry.bin");
      const result = await deployContract(
        signer,
        bytecode,
        identityABI,
        config.identityRegistryConstructorArgs || []
      );
      identityRegistryAddress = result.address;
    } catch (error: any) {
      throw new Error(
        `Failed to deploy IdentityRegistry: ${error.message}\n` +
        `Please provide bytecode via config or place it in ./contracts/bytecode/IdentityRegistry.bin`
      );
    }
  }
  results.identityRegistry = identityRegistryAddress;

  // Deploy ReputationRegistry (may need IdentityRegistry address)
  console.log("\n⭐ Step 2: Deploying ReputationRegistry...");
  let reputationRegistryAddress: string;

  if (config.reputationRegistryBytecode) {
    const constructorArgs = config.reputationRegistryConstructorArgs || [identityRegistryAddress];
    const result = await deployContract(
      signer,
      config.reputationRegistryBytecode,
      reputationABI,
      constructorArgs
    );
    reputationRegistryAddress = result.address;
  } else {
    try {
      const bytecode = loadBytecode("ReputationRegistry.bin");
      // ReputationRegistry typically needs IdentityRegistry address as constructor arg
      const constructorArgs = config.reputationRegistryConstructorArgs || [identityRegistryAddress];
      const result = await deployContract(
        signer,
        bytecode,
        reputationABI,
        constructorArgs
      );
      reputationRegistryAddress = result.address;
    } catch (error: any) {
      throw new Error(
        `Failed to deploy ReputationRegistry: ${error.message}\n` +
        `Please provide bytecode via config or place it in ./contracts/bytecode/ReputationRegistry.bin`
      );
    }
  }
  results.reputationRegistry = reputationRegistryAddress;

  // Deploy ValidationRegistry (may need IdentityRegistry address)
  console.log("\n🔍 Step 3: Deploying ValidationRegistry...");
  let validationRegistryAddress: string;

  if (config.validationRegistryBytecode) {
    const constructorArgs = config.validationRegistryConstructorArgs || [identityRegistryAddress];
    const result = await deployContract(
      signer,
      config.validationRegistryBytecode,
      validationABI,
      constructorArgs
    );
    validationRegistryAddress = result.address;
  } else {
    try {
      const bytecode = loadBytecode("ValidationRegistry.bin");
      // ValidationRegistry typically needs IdentityRegistry address as constructor arg
      const constructorArgs = config.validationRegistryConstructorArgs || [identityRegistryAddress];
      const result = await deployContract(
        signer,
        bytecode,
        validationABI,
        constructorArgs
      );
      validationRegistryAddress = result.address;
    } catch (error: any) {
      throw new Error(
        `Failed to deploy ValidationRegistry: ${error.message}\n` +
        `Please provide bytecode via config or place it in ./contracts/bytecode/ValidationRegistry.bin`
      );
    }
  }
  results.validationRegistry = validationRegistryAddress;

  return results as DeploymentResult;
}

/**
 * Main execution
 */
async function main() {
  const network = (process.env.HEDERA_NETWORK || "testnet") as "testnet" | "mainnet";
  const privateKey = process.env.HEDERA_DEPLOYER_PRIVATE_KEY || process.env.HEDERA_TESTNET_PRIVATE_KEY_1 || "";

  if (!privateKey) {
    throw new Error(
      "Private key not found. Please set HEDERA_DEPLOYER_PRIVATE_KEY or HEDERA_TESTNET_PRIVATE_KEY_1 in .env"
    );
  }

  // Optional: Load bytecode from environment or files
  const config: DeploymentConfig = {
    network,
    privateKey,
    // You can also provide bytecode directly here if needed
    // identityRegistryBytecode: process.env.IDENTITY_REGISTRY_BYTECODE,
    // reputationRegistryBytecode: process.env.REPUTATION_REGISTRY_BYTECODE,
    // validationRegistryBytecode: process.env.VALIDATION_REGISTRY_BYTECODE,
  };

  try {
    const result = await deployERC8004Contracts(config);

    console.log("\n" + "=".repeat(60));
    console.log("✅ Deployment Complete!");
    console.log("=".repeat(60));
    console.log("\nContract Addresses:");
    console.log(`  IdentityRegistry:  ${result.identityRegistry}`);
    console.log(`  ReputationRegistry: ${result.reputationRegistry}`);
    console.log(`  ValidationRegistry: ${result.validationRegistry}`);
    console.log(`\nNetwork: ${result.network}`);
    console.log(`Chain ID: ${result.chainId}`);
    console.log("\n" + "=".repeat(60));
    console.log("\n📋 Save these addresses to your .env file:");
    console.log(`IDENTITY_REGISTRY=${result.identityRegistry}`);
    console.log(`REPUTATION_REGISTRY=${result.reputationRegistry}`);
    console.log(`VALIDATION_REGISTRY=${result.validationRegistry}`);
    console.log("\n" + "=".repeat(60));

    // Save to file
    const outputPath = join(scriptDir, "../deployment-addresses.json");
    await writeFile(
      outputPath,
      JSON.stringify(result, null, 2),
      "utf-8"
    );
    console.log(`\n💾 Deployment addresses saved to: ${outputPath}`);
  } catch (error: any) {
    console.error("\n❌ Deployment failed:");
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

export { deployERC8004Contracts, type DeploymentConfig, type DeploymentResult };

