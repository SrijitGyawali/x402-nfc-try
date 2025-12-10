"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.moneySchema = void 0;
const zod_1 = require("zod");
exports.moneySchema = zod_1.z
    .union([zod_1.z.string().transform(x => x.replace(/[^0-9.-]+/g, "")), zod_1.z.number()])
    .pipe(zod_1.z.coerce.number().min(0.0001).max(999999999));
//# sourceMappingURL=money.js.map