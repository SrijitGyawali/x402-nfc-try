"use strict";
/**
 * ERC-8004 Trustless Agents SDK
 *
 * A TypeScript SDK for interacting with ERC-8004 compliant implementations.
 * Makes zero assumptions beyond what the spec says.
 * All "MAY" fields are optional, not mandatory.
 *
 * Uses adapter pattern to support any blockchain library.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createIPFSClient = exports.IPFSClient = exports.ipfsUriToBytes32 = exports.cidToBytes32 = exports.ValidationClient = exports.ReputationClient = exports.IdentityClient = exports.ERC8004Client = void 0;
var ERC8004Client_1 = require("./ERC8004Client");
Object.defineProperty(exports, "ERC8004Client", { enumerable: true, get: function () { return ERC8004Client_1.ERC8004Client; } });
var IdentityClient_1 = require("./IdentityClient");
Object.defineProperty(exports, "IdentityClient", { enumerable: true, get: function () { return IdentityClient_1.IdentityClient; } });
var ReputationClient_1 = require("./ReputationClient");
Object.defineProperty(exports, "ReputationClient", { enumerable: true, get: function () { return ReputationClient_1.ReputationClient; } });
var ValidationClient_1 = require("./ValidationClient");
Object.defineProperty(exports, "ValidationClient", { enumerable: true, get: function () { return ValidationClient_1.ValidationClient; } });
__exportStar(require("./adapters"), exports);
__exportStar(require("./types"), exports);
var ipfs_1 = require("./utils/ipfs");
Object.defineProperty(exports, "cidToBytes32", { enumerable: true, get: function () { return ipfs_1.cidToBytes32; } });
Object.defineProperty(exports, "ipfsUriToBytes32", { enumerable: true, get: function () { return ipfs_1.ipfsUriToBytes32; } });
Object.defineProperty(exports, "IPFSClient", { enumerable: true, get: function () { return ipfs_1.IPFSClient; } });
Object.defineProperty(exports, "createIPFSClient", { enumerable: true, get: function () { return ipfs_1.createIPFSClient; } });
//# sourceMappingURL=index.js.map