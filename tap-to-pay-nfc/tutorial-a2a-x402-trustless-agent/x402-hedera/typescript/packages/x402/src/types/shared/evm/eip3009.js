"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizationPrimaryType = exports.authorizationTypes = void 0;
exports.authorizationTypes = {
    TransferWithAuthorization: [
        { name: "from", type: "address" },
        { name: "to", type: "address" },
        { name: "value", type: "uint256" },
        { name: "validAfter", type: "uint256" },
        { name: "validBefore", type: "uint256" },
        { name: "nonce", type: "bytes32" },
    ],
};
exports.authorizationPrimaryType = "TransferWithAuthorization";
//# sourceMappingURL=eip3009.js.map