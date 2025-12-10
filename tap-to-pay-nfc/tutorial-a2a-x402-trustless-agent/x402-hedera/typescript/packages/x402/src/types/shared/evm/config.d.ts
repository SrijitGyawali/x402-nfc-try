import { Address } from "viem";
import { Address as SolanaAddress } from "@solana/kit";
import { HederaAddress } from "../hedera";
export declare const config: Record<string, ChainConfig>;
export type ChainConfig = {
    usdcAddress: Address | SolanaAddress | HederaAddress;
    usdcName: string;
};
//# sourceMappingURL=config.d.ts.map