import { z } from 'zod';

// OpenEI API Response Types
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

// OpenEI API Response Types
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

// Error Types
export class OpenEIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'OpenEIError';
  }
}

export class ValidationError extends Error {
  constructor(message: string, public issues: z.ZodIssue[]) {
    super(message);
    this.name = 'ValidationError';
  }
}