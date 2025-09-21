import { z } from 'zod';
export interface Rate {
    id: string;
    name: string;
    utility: string;
    state: string;
    sector: string;
    rate_type: string;
    effective_date: string;
    end_date?: string;
}
export interface EnergyCharge {
    tier: number;
    rate: number;
    limit?: number;
    unit: string;
}
export interface DemandCharge {
    rate: number;
    unit: string;
    period?: string;
}
export interface FixedCharge {
    rate: number;
    unit: string;
    period: string;
}
export interface TimeOfUsePeriod {
    name: string;
    hours: string;
    rate_multiplier: number;
}
export interface SeasonalPeriod {
    name: string;
    months: number[];
    rate_multiplier: number;
}
export interface RateStructure {
    type: string;
    tiers: number;
    has_time_of_use: boolean;
    has_demand_charges: boolean;
    has_seasonal_rates: boolean;
}
export interface DetailedRate extends Rate {
    rate_structure: RateStructure;
    energy_charges: EnergyCharge[];
    demand_charges?: DemandCharge[];
    fixed_charges: FixedCharge[];
    time_of_use_periods?: TimeOfUsePeriod[];
    seasonal_periods?: SeasonalPeriod[];
}
export interface BillCalculation {
    rate_id: string;
    usage_kwh: number;
    billing_month?: number;
    breakdown: {
        energy_charges: number;
        demand_charges: number;
        fixed_charges: number;
        taxes_and_fees: number;
        total: number;
    };
    rate_schedule_used: string;
}
export interface Utility {
    id: string;
    name: string;
    state: string;
    sector: string;
    service_area: string;
    website?: string;
}
export declare const SearchRatesSchema: z.ZodObject<{
    location: z.ZodOptional<z.ZodString>;
    utility_name: z.ZodOptional<z.ZodString>;
    rate_type: z.ZodOptional<z.ZodEnum<["residential", "commercial", "industrial"]>>;
    sector: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    limit: number;
    location?: string | undefined;
    utility_name?: string | undefined;
    rate_type?: "residential" | "commercial" | "industrial" | undefined;
    sector?: string | undefined;
}, {
    location?: string | undefined;
    utility_name?: string | undefined;
    rate_type?: "residential" | "commercial" | "industrial" | undefined;
    sector?: string | undefined;
    limit?: number | undefined;
}>;
export declare const RateDetailsSchema: z.ZodObject<{
    rate_id: z.ZodString;
    include_tariff: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    rate_id: string;
    include_tariff: boolean;
}, {
    rate_id: string;
    include_tariff?: boolean | undefined;
}>;
export declare const CalculateBillSchema: z.ZodObject<{
    rate_id: z.ZodString;
    usage_kwh: z.ZodNumber;
    billing_month: z.ZodOptional<z.ZodNumber>;
    demand_kw: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    rate_id: string;
    usage_kwh: number;
    billing_month?: number | undefined;
    demand_kw?: number | undefined;
}, {
    rate_id: string;
    usage_kwh: number;
    billing_month?: number | undefined;
    demand_kw?: number | undefined;
}>;
export declare const ListUtilitiesSchema: z.ZodObject<{
    state: z.ZodOptional<z.ZodString>;
    zip_code: z.ZodOptional<z.ZodString>;
    radius_miles: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    sector: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    radius_miles: number;
    sector?: string | undefined;
    state?: string | undefined;
    zip_code?: string | undefined;
}, {
    sector?: string | undefined;
    state?: string | undefined;
    zip_code?: string | undefined;
    radius_miles?: number | undefined;
}>;
export interface OpenEIResponse<T> {
    result: T;
    resultset: {
        count: number;
        offset: number;
        limit: number;
    };
    request: {
        params: Record<string, any>;
    };
    errors?: string[];
}
export interface OpenEIRate {
    label: string;
    utility: string;
    sector: string;
    description: string;
    source: string;
    version: string;
    uri: string;
    startdate: string;
    enddate?: string;
    country: string;
    state: string;
    zipcode?: string;
    approved?: boolean;
    supersedes?: string[];
    eiaid?: number;
}
export declare class OpenEIError extends Error {
    statusCode?: number | undefined;
    response?: any | undefined;
    constructor(message: string, statusCode?: number | undefined, response?: any | undefined);
}
export declare class ValidationError extends Error {
    issues: z.ZodIssue[];
    constructor(message: string, issues: z.ZodIssue[]);
}
//# sourceMappingURL=types.d.ts.map