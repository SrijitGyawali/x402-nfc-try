import { z } from "zod";
export declare const NetworkSchema: any;
export type Network = z.infer<typeof NetworkSchema>;
export declare const SupportedEVMNetworks: Network[];
export declare const EvmNetworkToChainId: Map<z.infer<any>, number>;
export declare const SupportedSVMNetworks: Network[];
export declare const SvmNetworkToChainId: Map<z.infer<any>, number>;
export declare const SupportedHederaNetworks: Network[];
export declare const HederaNetworkToChainId: Map<z.infer<any>, number>;
export type NetworkFamily = "evm" | "svm" | "hedera";
export declare function getNetworkFamily(network: Network): NetworkFamily;
export declare const ChainIdToNetwork: Record<number, Network>;
//# sourceMappingURL=network.d.ts.map