# OpenEI Utility Rates MCP Interface Specification

## Overview

This document specifies the implementation requirements for a Model Context Protocol (MCP) server that provides access to the OpenEI utility rates database through standardized tools.

## Purpose

The OpenEI Utility Rates MCP interface enables AI assistants and other MCP clients to:
- Search for utility rates by location and criteria
- Retrieve detailed rate schedule information
- Calculate estimated utility bills
- List utilities in geographic areas

## Core MCP Tools

### 1. `search_utility_rates`

**Purpose**: Search for utility rates by location, utility company, or rate structure

**Parameters**:
- `location` (string, optional): ZIP code, city/state, or coordinates (lat,lng)
- `utility_name` (string, optional): Utility company name or partial name
- `rate_type` (string, optional): Rate classification - "residential", "commercial", "industrial"
- `sector` (string, optional): Utility sector - "Electric", "Gas", etc.
- `limit` (number, optional): Maximum number of results to return (default: 50, max: 500)
- `include_expired` (boolean, optional): Include expired/inactive rates in results (default: false)
- `sort_by_date` (boolean, optional): Sort results by effective date, newest first (default: true)

**Returns**: Array of rate objects with basic information (ID, name, utility, location)

### 2. `get_rate_details`

**Purpose**: Get comprehensive information about a specific rate schedule

**Parameters**:
- `rate_id` (string, required): Unique rate identifier from OpenEI database
- `include_tariff` (boolean, optional): Include full tariff document details (default: false)

**Returns**: Detailed rate object including rate structure, tiers, time-of-use periods, and charges

### 3. `calculate_bill`

**Purpose**: Calculate estimated utility bill for given usage parameters

**Parameters**:
- `rate_id` (string, required): Rate schedule ID to use for calculation
- `usage_kwh` (number, required): Monthly usage in kilowatt-hours
- `billing_month` (number, optional): Month (1-12) for seasonal rate calculations
- `demand_kw` (number, optional): Peak demand in kilowatts (for applicable rate types)

**Returns**: Bill calculation breakdown including energy charges, demand charges, taxes, and total

### 4. `list_utilities`

**Purpose**: Get list of utility companies in a geographic area

**Parameters**:
- `state` (string, optional): Two-letter state abbreviation (e.g., "CA", "TX")
- `zip_code` (string, optional): Five-digit ZIP code
- `radius_miles` (number, optional): Search radius in miles from ZIP code (default: 25)
- `sector` (string, optional): Filter by utility sector - "Electric", "Gas", etc.

**Returns**: Array of utility objects with company information and service areas

### 5. `visualize_rate_schedule`

**Purpose**: Generate ASCII visualization of rate schedule information including time-of-use schedules

**Parameters**:
- `rate_id` (string, required): Unique rate identifier from OpenEI database
- `schedule_type` (string, optional): Type of schedule to visualize - "energy", "demand", or "both" (default: "both")
- `format` (string, optional): Visualization format style - "table", "grid", or "compact" (default: "table")

**Returns**: ASCII art visualization showing:
- Energy rate structure with tier pricing
- 12-month × 24-hour energy schedules (weekday/weekend)
- Demand charge structure and schedules
- Fixed charges breakdown
- Capacity limits
- Legend for interpreting schedule numbers

## Authentication & Configuration

### Required Environment Variables
- `OPENEI_API_KEY`: API key for OpenEI services (obtain from https://developer.nrel.gov/signup/)

### API Configuration
- **Base URL**: `https://api.openei.org/`
- **Rate Limiting**: Respect OpenEI API rate limits (typically 1000 requests/hour)
- **Timeout**: 30 seconds for API requests
- **Retry Logic**: Exponential backoff for failed requests

## Technical Implementation Requirements

### Project Structure
```
openai-rate-mcp/
├── package.json              # Node.js package configuration
├── tsconfig.json             # TypeScript configuration
├── src/
│   ├── index.ts             # MCP server entry point and tool registration
│   ├── server.ts            # MCP server implementation
│   ├── tools/               # Individual tool implementations
│   │   ├── search-rates.ts
│   │   ├── rate-details.ts
│   │   ├── calculate-bill.ts
│   │   └── list-utilities.ts
│   ├── openei-client.ts     # OpenEI API client wrapper
│   ├── types.ts             # TypeScript type definitions
│   └── utils.ts             # Common utilities and helpers
├── README.md                # Usage and setup instructions
└── SPEC.md                  # This specification document
```

### Key Dependencies
- `@modelcontextprotocol/sdk` - Official MCP SDK for TypeScript
- `axios` - HTTP client for API requests
- `zod` - Runtime schema validation
- `typescript` - Type safety and compilation
- `@types/node` - Node.js type definitions

### Data Types

#### Rate Object
```typescript
interface Rate {
  id: string;
  name: string;
  utility: string;
  state: string;
  sector: string;
  rate_type: string;
  effective_date: string;
  end_date?: string;
}
```

#### Detailed Rate Object
```typescript
interface DetailedRate extends Rate {
  rate_structure: RateStructure;
  energy_charges: EnergyCharge[];
  demand_charges?: DemandCharge[];
  fixed_charges: FixedCharge[];
  time_of_use_periods?: TimeOfUsePeriod[];
  seasonal_periods?: SeasonalPeriod[];
}
```

#### Bill Calculation Result
```typescript
interface BillCalculation {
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
```

### Error Handling Requirements

1. **API Rate Limiting**: Implement exponential backoff when rate limits are exceeded
2. **Parameter Validation**: Use Zod schemas to validate all input parameters
3. **Network Errors**: Graceful handling of network timeouts and connection issues
4. **Invalid Data**: Clear error messages for invalid rate IDs or malformed requests
5. **Authentication**: Proper error handling for missing or invalid API keys

### Performance Considerations

- **Caching**: Implement in-memory caching for rate details (TTL: 1 hour)
- **Batch Requests**: Where possible, batch multiple API calls
- **Response Size**: Limit large responses and provide pagination
- **Connection Pooling**: Reuse HTTP connections for efficiency

### Security Requirements

- Never log or expose API keys in error messages
- Validate and sanitize all user inputs
- Use HTTPS for all API communications
- Implement request timeouts to prevent hanging connections

## Usage Examples

### Searching for Rates
```typescript
// Find residential electric rates in California
await searchUtilityRates({
  location: "94102", // San Francisco ZIP
  rate_type: "residential",
  sector: "Electric"
});
```

### Getting Rate Details
```typescript
// Get detailed information about a specific rate
await getRateDetails({
  rate_id: "5b75dadf5457a39c7e8b4567",
  include_tariff: true
});
```

### Calculating Bills
```typescript
// Calculate bill for 1000 kWh usage
await calculateBill({
  rate_id: "5b75dadf5457a39c7e8b4567",
  usage_kwh: 1000,
  billing_month: 7 // July
});
```

## Implementation Phases

### Phase 1: Core Infrastructure
- Set up TypeScript project structure
- Implement OpenEI API client
- Create basic MCP server framework

### Phase 2: Basic Tools
- Implement `search_utility_rates`
- Implement `get_rate_details`
- Add error handling and validation

### Phase 3: Advanced Features
- Implement `calculate_bill` tool
- Implement `list_utilities` tool
- Add caching and performance optimizations

### Phase 4: Testing & Documentation
- Comprehensive unit tests
- Integration tests with OpenEI API
- Complete README and usage examples

## Future Enhancements

- Support for time-series rate analysis
- Historical rate comparison tools
- Integration with usage data APIs
- Support for solar net metering calculations
- Demand response program information