import { z } from 'zod';
// Zod Schemas for Validation
export const SearchRatesSchema = z.object({
    location: z.string().optional(),
    utility_name: z.string().optional(),
    rate_type: z.enum(['residential', 'commercial', 'industrial']).optional(),
    sector: z.string().optional(),
    limit: z.number().min(1).max(500).optional().default(50),
});
export const RateDetailsSchema = z.object({
    rate_id: z.string().min(1),
    include_tariff: z.boolean().optional().default(false),
});
export const CalculateBillSchema = z.object({
    rate_id: z.string().min(1),
    usage_kwh: z.number().min(0),
    billing_month: z.number().min(1).max(12).optional(),
    demand_kw: z.number().min(0).optional(),
});
export const ListUtilitiesSchema = z.object({
    state: z.string().length(2).optional(),
    zip_code: z.string().regex(/^\d{5}$/).optional(),
    radius_miles: z.number().min(1).max(100).optional().default(25),
    sector: z.string().optional(),
});
// Error Types
export class OpenEIError extends Error {
    statusCode;
    response;
    constructor(message, statusCode, response) {
        super(message);
        this.statusCode = statusCode;
        this.response = response;
        this.name = 'OpenEIError';
    }
}
export class ValidationError extends Error {
    issues;
    constructor(message, issues) {
        super(message);
        this.issues = issues;
        this.name = 'ValidationError';
    }
}
//# sourceMappingURL=types.js.map