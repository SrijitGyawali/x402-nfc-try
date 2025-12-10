import { Client } from "@hashgraph/sdk";
/**
 * Gets a Hedera client for the specified network.
 *
 * This is a convenience function that wraps createHederaConnectedClient
 * for consistent API usage across the codebase.
 *
 * @param network - The network identifier ("hedera-testnet" or "hedera-mainnet")
 * @returns A Hedera client instance configured for the specified network
 * @throws Error if the network is not supported
 *
 * @example
 * ```typescript
 * const client = getHederaClient("hedera-testnet");
 * const balance = await client.getAccountBalance(accountId);
 * ```
 */
export declare function getHederaClient(network: string): Client;
/**
 * Gets the Hedera mirror node REST API URL for the specified network.
 *
 * The Hedera mirror node provides REST API access to historical transaction data,
 * account information, and other blockchain data without requiring consensus node access.
 *
 * @param network - The network identifier ("hedera-testnet" or "hedera-mainnet")
 * @returns The mirror node REST API base URL for the specified network
 * @throws Error if the network is not supported
 *
 * @example
 * ```typescript
 * const mirrorUrl = getMirrorNodeUrl("hedera-testnet");
 * // Returns: "https://testnet.mirrornode.hedera.com"
 *
 * // Use with fetch API
 * const response = await fetch(`${mirrorUrl}/api/v1/accounts/${accountId}`);
 * ```
 */
export declare function getMirrorNodeUrl(network: string): string;
//# sourceMappingURL=rpc.d.ts.map