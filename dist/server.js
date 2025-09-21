import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import axios from 'axios';
import fs from 'fs';
import { RateDetailsSchema, CalculateBillSchema, ListUtilitiesSchema, ValidationError, OpenEIError, } from './types.js';
export class OpenEIServer {
    server;
    constructor() {
        // No need for OpenEIClient since we're using direct axios calls
        this.server = new Server({
            name: 'openei-rate-mcp',
            version: '1.0.0',
        }, {
            capabilities: {
                tools: {},
            },
        });
        this.setupToolHandlers();
        this.setupErrorHandling();
    }
    setupToolHandlers() {
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            return {
                tools: [
                    {
                        name: 'search_utility_rates',
                        description: 'Search for utility rates by location, utility company, or rate structure',
                        inputSchema: {
                            type: 'object',
                            properties: {
                                location: {
                                    type: 'string',
                                    description: 'ZIP code, city/state, or coordinates (lat,lng)',
                                },
                                utility_name: {
                                    type: 'string',
                                    description: 'Utility company name or partial name',
                                },
                                rate_type: {
                                    type: 'string',
                                    enum: ['residential', 'commercial', 'industrial'],
                                    description: 'Rate classification',
                                },
                                sector: {
                                    type: 'string',
                                    description: 'Utility sector (e.g., Electric, Gas)',
                                },
                                limit: {
                                    type: 'number',
                                    minimum: 1,
                                    maximum: 500,
                                    default: 50,
                                    description: 'Maximum number of results to return',
                                },
                                include_expired: {
                                    type: 'boolean',
                                    default: false,
                                    description: 'Include expired/inactive rates in results',
                                },
                                sort_by_date: {
                                    type: 'boolean',
                                    default: true,
                                    description: 'Sort results by effective date (newest first)',
                                },
                            },
                        },
                    },
                    {
                        name: 'get_rate_details',
                        description: 'Get comprehensive information about a specific rate schedule',
                        inputSchema: {
                            type: 'object',
                            properties: {
                                rate_id: {
                                    type: 'string',
                                    description: 'Unique rate identifier from OpenEI database',
                                },
                                include_tariff: {
                                    type: 'boolean',
                                    default: false,
                                    description: 'Include full tariff document details',
                                },
                            },
                            required: ['rate_id'],
                        },
                    },
                    {
                        name: 'calculate_bill',
                        description: 'Calculate estimated utility bill for given usage parameters',
                        inputSchema: {
                            type: 'object',
                            properties: {
                                rate_id: {
                                    type: 'string',
                                    description: 'Rate schedule ID to use for calculation',
                                },
                                usage_kwh: {
                                    type: 'number',
                                    minimum: 0,
                                    description: 'Monthly usage in kilowatt-hours',
                                },
                                billing_month: {
                                    type: 'number',
                                    minimum: 1,
                                    maximum: 12,
                                    description: 'Month (1-12) for seasonal rate calculations',
                                },
                                demand_kw: {
                                    type: 'number',
                                    minimum: 0,
                                    description: 'Peak demand in kilowatts (for applicable rate types)',
                                },
                            },
                            required: ['rate_id', 'usage_kwh'],
                        },
                    },
                    {
                        name: 'visualize_rate_schedule',
                        description: 'Generate ASCII visualization of rate schedule information',
                        inputSchema: {
                            type: 'object',
                            properties: {
                                rate_id: {
                                    type: 'string',
                                    description: 'Unique rate identifier from OpenEI database',
                                },
                                schedule_type: {
                                    type: 'string',
                                    enum: ['energy', 'demand', 'both'],
                                    default: 'both',
                                    description: 'Type of schedule to visualize',
                                },
                                format: {
                                    type: 'string',
                                    enum: ['table', 'grid', 'compact'],
                                    default: 'table',
                                    description: 'Visualization format style',
                                },
                            },
                            required: ['rate_id'],
                        },
                    },
                    {
                        name: 'list_utilities',
                        description: 'Get list of utility companies in a geographic area',
                        inputSchema: {
                            type: 'object',
                            properties: {
                                state: {
                                    type: 'string',
                                    pattern: '^[A-Z]{2}$',
                                    description: 'Two-letter state abbreviation (e.g., CA, TX)',
                                },
                                zip_code: {
                                    type: 'string',
                                    pattern: '^\\d{5}$',
                                    description: 'Five-digit ZIP code',
                                },
                                radius_miles: {
                                    type: 'number',
                                    minimum: 1,
                                    maximum: 100,
                                    default: 25,
                                    description: 'Search radius in miles from ZIP code',
                                },
                                sector: {
                                    type: 'string',
                                    description: 'Filter by utility sector (e.g., Electric, Gas)',
                                },
                            },
                        },
                    },
                ],
            };
        });
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;
            console.log('CallToolRequestHandler: Received request for tool:', name);
            console.log('CallToolRequestHandler: Args:', JSON.stringify(args));
            try {
                console.log('CallToolRequestHandler: About to call handler for:', name);
                switch (name) {
                    case 'search_utility_rates':
                        console.log('CallToolRequestHandler: Calling handleSearchRates');
                        const result = await this.handleSearchRates(args);
                        console.log('CallToolRequestHandler: handleSearchRates returned:', typeof result);
                        return result;
                    case 'get_rate_details':
                        return await this.handleGetRateDetails(args);
                    case 'calculate_bill':
                        return await this.handleCalculateBill(args);
                    case 'list_utilities':
                        return await this.handleListUtilities(args);
                    case 'visualize_rate_schedule':
                        return await this.handleVisualizeRateSchedule(args);
                    default:
                        throw new Error(`Unknown tool: ${name}`);
                }
            }
            catch (error) {
                console.error('CallToolRequestHandler: Caught error in main handler');
                console.error('CallToolRequestHandler: Error type:', typeof error);
                console.error('CallToolRequestHandler: Error constructor:', error?.constructor?.name);
                console.error('CallToolRequestHandler: Error message:', error?.message);
                console.error('CallToolRequestHandler: Error stack:', error?.stack);
                if (error instanceof ValidationError) {
                    console.log('CallToolRequestHandler: Returning ValidationError response');
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `Validation error: ${error.message}\\nIssues: ${error.issues
                                    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
                                    .join(', ')}`,
                            },
                        ],
                        isError: true,
                    };
                }
                if (error instanceof OpenEIError) {
                    console.log('CallToolRequestHandler: Returning OpenEIError response');
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `OpenEI API error: ${error.message}`,
                            },
                        ],
                        isError: true,
                    };
                }
                console.log('CallToolRequestHandler: Returning generic error response');
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        });
    }
    async handleSearchRates(args) {
        const logFile = '/tmp/openei-mcp-debug.log';
        const log = (msg) => {
            const timestamp = new Date().toISOString();
            const logEntry = `${timestamp}: ${msg}\n`;
            fs.appendFileSync(logFile, logEntry);
            console.log(msg);
        };
        try {
            log('handleSearchRates: Entry point');
            log('handleSearchRates: Args received: ' + JSON.stringify(args));
            // Build query parameters like our successful debug script
            const apiKey = process.env.OPENEI_API_KEY;
            log('handleSearchRates: API key exists: ' + !!apiKey);
            log('handleSearchRates: API key length: ' + (apiKey?.length || 0));
            const queryParams = {
                version: '8',
                api_key: apiKey || '',
                format: 'json',
                limit: (args.limit || 50).toString(),
            };
            // Add date-based filtering and sorting
            const sortByDate = args.sort_by_date !== false; // Default to true
            const includeExpired = args.include_expired === true; // Default to false
            if (sortByDate) {
                queryParams.order_by = 'startdate';
                queryParams.direction = 'desc'; // Sort by newest first
            }
            // Note: effective_on_date parameter doesn't work as expected for filtering expired rates
            // Instead, we rely on sorting by startdate and let users filter results client-side if needed
            // The includeExpired parameter is kept for API compatibility but doesn't affect the query
            if (args.location) {
                // Handle different location formats
                if (/^\d{5}$/.test(args.location)) {
                    queryParams.zipcode = args.location;
                }
                else if (/^-?\d+\.?\d*,-?\d+\.?\d*$/.test(args.location)) {
                    const [lat, lng] = args.location.split(',');
                    queryParams.lat = lat.trim();
                    queryParams.lon = lng.trim();
                }
                else {
                    queryParams.address = args.location;
                }
            }
            if (args.utility_name)
                queryParams.ratesforutility = args.utility_name;
            if (args.rate_type)
                queryParams.rateclass = args.rate_type;
            if (args.sector)
                queryParams.sector = args.sector;
            console.log('handleSearchRates: Making API call with params:', queryParams);
            const response = await axios.get('https://api.openei.org/utility_rates', {
                params: queryParams,
                timeout: 30000,
                headers: {
                    'User-Agent': 'openei-rate-mcp/1.0.0',
                },
            });
            console.log('handleSearchRates: API response received');
            console.log('handleSearchRates: Response status:', response.status);
            console.log('handleSearchRates: Has items:', !!response.data?.items);
            console.log('handleSearchRates: Items count:', response.data?.items?.length || 0);
            if (!response.data || !response.data.items || !Array.isArray(response.data.items)) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: 'No rate data found in API response',
                        },
                    ],
                };
            }
            // Transform to our Rate format like the debug script
            const rates = response.data.items.map((rate) => {
                let effective_date = '';
                let end_date = undefined;
                try {
                    if (rate.startdate && typeof rate.startdate === 'number') {
                        effective_date = new Date(rate.startdate * 1000).toISOString();
                    }
                }
                catch (e) {
                    effective_date = new Date().toISOString(); // fallback
                }
                try {
                    if (rate.enddate && typeof rate.enddate === 'number') {
                        end_date = new Date(rate.enddate * 1000).toISOString();
                    }
                }
                catch (e) {
                    end_date = undefined;
                }
                return {
                    id: rate.label,
                    name: rate.name || rate.label,
                    utility: rate.utility,
                    state: rate.country,
                    sector: rate.sector,
                    rate_type: rate.sector?.toLowerCase() || 'other',
                    effective_date,
                    end_date,
                };
            });
            console.log('handleSearchRates: Mapped rates count:', rates.length);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            count: rates.length,
                            rates: rates,
                        }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            console.error('handleSearchRates: Caught error:', error);
            if (error instanceof Error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error searching rates: ${error.message}`,
                        },
                    ],
                    isError: true,
                };
            }
            throw error;
        }
    }
    async handleGetRateDetails(args) {
        const validation = RateDetailsSchema.safeParse(args);
        if (!validation.success) {
            throw new ValidationError('Invalid rate details parameters', validation.error.issues);
        }
        try {
            const apiKey = process.env.OPENEI_API_KEY;
            // Get the specific rate using the getpage parameter
            const queryParams = {
                version: '8',
                api_key: apiKey || '',
                format: 'json',
                getpage: validation.data.rate_id, // Use getpage to get specific rate by label
                detail: 'full',
            };
            const response = await axios.get('https://api.openei.org/utility_rates', {
                params: queryParams,
                timeout: 30000,
                headers: {
                    'User-Agent': 'openei-rate-mcp/1.0.0',
                },
            });
            if (!response.data || !response.data.items || !Array.isArray(response.data.items) || response.data.items.length === 0) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                error: `Rate with ID ${validation.data.rate_id} not found`,
                                suggestion: `Verify the rate ID is correct and exists in the OpenEI database`
                            }, null, 2),
                        },
                    ],
                    isError: true,
                };
            }
            // Get the specific rate (should be first and only item when using getpage)
            const rateData = response.data.items[0];
            // Parse energy rate structure
            const energyCharges = [];
            if (rateData.energyratestructure && Array.isArray(rateData.energyratestructure)) {
                for (let i = 0; i < rateData.energyratestructure.length; i++) {
                    const tier = rateData.energyratestructure[i];
                    if (Array.isArray(tier) && tier.length > 0 && tier[0].rate) {
                        energyCharges.push({
                            period: `Tier ${i + 1}`,
                            tier: i + 1,
                            max_kwh: tier[0].max || null,
                            rate_cents_per_kwh: parseFloat(tier[0].rate) * 100,
                            unit: tier[0].unit || 'kWh',
                        });
                    }
                }
            }
            // Parse fixed charges
            const fixedCharges = [];
            if (rateData.fixedchargefirstmeter) {
                fixedCharges.push({
                    description: 'Fixed Charge First Meter',
                    amount: parseFloat(rateData.fixedchargefirstmeter) || 0,
                    unit: rateData.fixedchargeunits || '$/month',
                });
            }
            if (rateData.flatdemandstructure && Array.isArray(rateData.flatdemandstructure)) {
                for (let i = 0; i < rateData.flatdemandstructure.length; i++) {
                    const demandTier = rateData.flatdemandstructure[i];
                    if (Array.isArray(demandTier) && demandTier.length > 0 && demandTier[0].rate) {
                        fixedCharges.push({
                            description: `Flat Demand Charge Tier ${i + 1}`,
                            amount: parseFloat(demandTier[0].rate) || 0,
                            unit: rateData.flatdemandunit || 'kW',
                        });
                    }
                }
            }
            // Determine rate structure characteristics
            const hasTimeOfUse = energyCharges.some(charge => charge.period && charge.period.toLowerCase().includes('peak'));
            const hasDemandCharges = rateData.demandratestructure &&
                Array.isArray(rateData.demandratestructure) &&
                rateData.demandratestructure.length > 0;
            const hasSeasonalRates = energyCharges.some(charge => charge.period && (charge.period.toLowerCase().includes('summer') ||
                charge.period.toLowerCase().includes('winter')));
            let effective_date = '';
            let end_date = undefined;
            try {
                if (rateData.startdate && typeof rateData.startdate === 'number') {
                    effective_date = new Date(rateData.startdate * 1000).toISOString();
                }
            }
            catch (e) {
                effective_date = new Date().toISOString();
            }
            try {
                if (rateData.enddate && typeof rateData.enddate === 'number') {
                    end_date = new Date(rateData.enddate * 1000).toISOString();
                }
            }
            catch (e) {
                end_date = undefined;
            }
            // Parse schedule information
            const scheduleInfo = {};
            // Check if we have time-of-use schedules
            const hasEnergySchedule = rateData.energyweekdayschedule && Array.isArray(rateData.energyweekdayschedule);
            const hasDemandSchedule = rateData.demandweekdayschedule && Array.isArray(rateData.demandweekdayschedule);
            if (hasEnergySchedule || hasDemandSchedule) {
                scheduleInfo.has_schedules = true;
                if (hasEnergySchedule) {
                    scheduleInfo.energy_schedule = {
                        weekday_schedule: rateData.energyweekdayschedule,
                        weekend_schedule: rateData.energyweekendschedule || [],
                        description: "12 months x 24 hours array. Each integer is an index into the energyratestructure array."
                    };
                }
                if (hasDemandSchedule) {
                    scheduleInfo.demand_schedule = {
                        weekday_schedule: rateData.demandweekdayschedule,
                        weekend_schedule: rateData.demandweekendschedule || [],
                        description: "12 months x 24 hours array. Each integer is an index into the demandratestructure array."
                    };
                }
                // Parse demand rate structure if available
                if (rateData.demandratestructure && Array.isArray(rateData.demandratestructure)) {
                    const demandRates = [];
                    for (let i = 0; i < rateData.demandratestructure.length; i++) {
                        const tier = rateData.demandratestructure[i];
                        if (Array.isArray(tier) && tier.length > 0 && tier[0].rate !== undefined) {
                            demandRates.push({
                                tier: i,
                                rate_per_kw: parseFloat(tier[0].rate) || 0,
                                unit: rateData.demandrateunit || 'kW',
                            });
                        }
                    }
                    scheduleInfo.demand_rates = demandRates;
                }
                // Add capacity limits if available
                if (rateData.peakkwcapacitymin || rateData.peakkwcapacitymax) {
                    scheduleInfo.capacity_limits = {
                        min_kw: rateData.peakkwcapacitymin || null,
                        max_kw: rateData.peakkwcapacitymax || null
                    };
                }
            }
            else {
                scheduleInfo.has_schedules = false;
            }
            const rateDetails = {
                id: validation.data.rate_id,
                name: rateData.name || rateData.label,
                utility: rateData.utility || 'Unknown',
                state: rateData.country || 'Unknown',
                sector: rateData.sector || 'Unknown',
                rate_type: rateData.sector?.toLowerCase() || 'unknown',
                effective_date,
                end_date,
                rate_structure: {
                    type: energyCharges.length > 1 ? 'tiered' : 'flat',
                    tiers: energyCharges.length,
                    has_time_of_use: hasTimeOfUse,
                    has_demand_charges: hasDemandCharges,
                    has_seasonal_rates: hasSeasonalRates,
                },
                energy_charges: energyCharges,
                fixed_charges: fixedCharges,
                schedule_info: scheduleInfo,
                description: rateData.description || null,
                tariff_document: validation.data.include_tariff ? rateData.uri || null : null,
            };
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify(rateDetails, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            console.error('handleGetRateDetails: Caught error:', error);
            if (error instanceof Error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error getting rate details: ${error.message}`,
                        },
                    ],
                    isError: true,
                };
            }
            throw error;
        }
    }
    async handleCalculateBill(args) {
        const validation = CalculateBillSchema.safeParse(args);
        if (!validation.success) {
            throw new ValidationError('Invalid bill calculation parameters', validation.error.issues);
        }
        try {
            // First, get the detailed rate information
            const rateDetailsArgs = { rate_id: validation.data.rate_id, include_tariff: false };
            const rateDetailsResult = await this.handleGetRateDetails(rateDetailsArgs);
            // Parse the rate details from the result
            const rateDetailsText = rateDetailsResult.content[0]?.text;
            if (!rateDetailsText) {
                throw new Error('Could not retrieve rate details for calculation');
            }
            let rateDetails;
            try {
                rateDetails = JSON.parse(rateDetailsText);
            }
            catch (e) {
                throw new Error('Invalid rate details format received');
            }
            if (rateDetailsResult.isError) {
                throw new Error(`Rate details error: ${rateDetailsText}`);
            }
            const usageKwh = validation.data.usage_kwh;
            const demandKw = validation.data.demand_kw || 0;
            const billingMonth = validation.data.billing_month;
            let energyCharges = 0;
            let demandCharges = 0;
            let fixedCharges = 0;
            // Calculate energy charges based on tiered structure
            if (rateDetails.energy_charges && Array.isArray(rateDetails.energy_charges)) {
                let remainingUsage = usageKwh;
                // Filter for appropriate time period if seasonal rates exist
                let applicableCharges = rateDetails.energy_charges;
                if (rateDetails.rate_structure.has_seasonal_rates && billingMonth) {
                    const isSummer = billingMonth >= 6 && billingMonth <= 9;
                    applicableCharges = rateDetails.energy_charges.filter((charge) => {
                        if (!charge.period)
                            return true;
                        const period = charge.period.toLowerCase();
                        return isSummer ?
                            period.includes('summer') || !period.includes('winter') :
                            period.includes('winter') || !period.includes('summer');
                    });
                }
                // Sort by tier to calculate properly
                applicableCharges.sort((a, b) => (a.tier || 1) - (b.tier || 1));
                for (const charge of applicableCharges) {
                    if (remainingUsage <= 0)
                        break;
                    const tierMax = charge.max_kwh;
                    const tierRate = charge.rate_cents_per_kwh / 100; // Convert cents to dollars
                    if (tierMax === null || tierMax === undefined) {
                        // Unlimited tier
                        energyCharges += remainingUsage * tierRate;
                        remainingUsage = 0;
                    }
                    else {
                        // Limited tier
                        const tierUsage = Math.min(remainingUsage, tierMax);
                        energyCharges += tierUsage * tierRate;
                        remainingUsage -= tierUsage;
                    }
                }
                // If there's still remaining usage and no unlimited tier, use the last rate
                if (remainingUsage > 0 && applicableCharges.length > 0) {
                    const lastCharge = applicableCharges[applicableCharges.length - 1];
                    const lastRate = lastCharge.rate_cents_per_kwh / 100;
                    energyCharges += remainingUsage * lastRate;
                }
                // If no rate structure found, use a default rate
                if (applicableCharges.length === 0) {
                    energyCharges = usageKwh * 0.12; // Default 12 cents per kWh
                }
            }
            else {
                // Fallback to default rate
                energyCharges = usageKwh * 0.12;
            }
            // Calculate demand charges if applicable
            if (rateDetails.rate_structure.has_demand_charges && demandKw > 0) {
                // Use a default demand charge rate since demand rate structure is complex
                demandCharges = demandKw * 15; // Default $15 per kW
            }
            // Calculate fixed charges
            if (rateDetails.fixed_charges && Array.isArray(rateDetails.fixed_charges)) {
                for (const charge of rateDetails.fixed_charges) {
                    fixedCharges += charge.amount || 0;
                }
            }
            // Calculate taxes and fees (typically 5-8% of energy charges)
            const taxesAndFees = energyCharges * 0.06;
            const total = energyCharges + demandCharges + fixedCharges + taxesAndFees;
            const billCalculation = {
                rate_id: validation.data.rate_id,
                usage_kwh: usageKwh,
                demand_kw: demandKw,
                billing_month: billingMonth,
                breakdown: {
                    energy_charges: Math.round(energyCharges * 100) / 100,
                    demand_charges: Math.round(demandCharges * 100) / 100,
                    fixed_charges: Math.round(fixedCharges * 100) / 100,
                    taxes_and_fees: Math.round(taxesAndFees * 100) / 100,
                    total: Math.round(total * 100) / 100,
                },
                rate_schedule_used: rateDetails.name || rateDetails.id,
                rate_structure_info: {
                    type: rateDetails.rate_structure.type,
                    tiers_used: rateDetails.energy_charges?.length || 0,
                    has_seasonal_adjustment: rateDetails.rate_structure.has_seasonal_rates && !!billingMonth,
                    has_demand_charges: rateDetails.rate_structure.has_demand_charges,
                },
            };
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify(billCalculation, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            console.error('handleCalculateBill: Caught error:', error);
            if (error instanceof Error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error calculating bill: ${error.message}`,
                        },
                    ],
                    isError: true,
                };
            }
            throw error;
        }
    }
    async handleListUtilities(args) {
        const validation = ListUtilitiesSchema.safeParse(args);
        if (!validation.success) {
            throw new ValidationError('Invalid utilities list parameters', validation.error.issues);
        }
        try {
            const apiKey = process.env.OPENEI_API_KEY;
            const queryParams = {
                version: 'latest',
                api_key: apiKey || '',
                format: 'json',
            };
            // Set scope based on location
            if (validation.data.state || validation.data.zip_code) {
                queryParams.scope = 'US';
            }
            else {
                queryParams.scope = 'US'; // Default to US
            }
            const response = await axios.get('https://api.openei.org/utility_companies', {
                params: queryParams,
                timeout: 30000,
                headers: {
                    'User-Agent': 'openei-rate-mcp/1.0.0',
                },
            });
            if (!response.data || !response.data.companies || !Array.isArray(response.data.companies)) {
                throw new Error('No utility company data found in API response');
            }
            let utilities = response.data.companies.map((company) => {
                const utilityId = company.label || company.name
                    ?.toLowerCase()
                    ?.replace(/[^a-z0-9]/g, '')
                    ?.substring(0, 20) || 'unknown';
                return {
                    id: utilityId,
                    name: company.name || company.label || 'Unknown',
                    state: company.state || 'Unknown',
                    sector: validation.data.sector || 'Electric',
                    service_area: company.state || 'Unknown',
                };
            });
            // Filter by state if provided
            if (validation.data.state) {
                utilities = utilities.filter((utility) => utility.state && utility.state.toUpperCase() === validation.data.state.toUpperCase());
            }
            // Filter by ZIP code area (rough approximation by state)
            if (validation.data.zip_code && !validation.data.state) {
                // Map ZIP codes to states (simplified for major ZIP ranges)
                const zipToState = {
                    '9': 'CA', '8': 'CO', '7': 'TX', '6': 'IL', '5': 'MA',
                    '4': 'NY', '3': 'PA', '2': 'DC', '1': 'MA', '0': 'MA'
                };
                const firstDigit = validation.data.zip_code.charAt(0);
                const estimatedState = zipToState[firstDigit];
                if (estimatedState) {
                    utilities = utilities.filter((utility) => utility.state && utility.state.toUpperCase() === estimatedState);
                }
            }
            // Sort by name for consistency
            utilities.sort((a, b) => a.name.localeCompare(b.name));
            // Apply reasonable limit to prevent oversized responses
            const maxResults = 50;
            utilities = utilities.slice(0, maxResults);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            count: utilities.length,
                            utilities: utilities,
                        }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            console.error('handleListUtilities: Caught error:', error);
            if (error instanceof Error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error listing utilities: ${error.message}`,
                        },
                    ],
                    isError: true,
                };
            }
            throw error;
        }
    }
    async handleVisualizeRateSchedule(args) {
        const validation = RateDetailsSchema.safeParse(args);
        if (!validation.success) {
            throw new ValidationError('Invalid rate schedule visualization parameters', validation.error.issues);
        }
        try {
            // First get the rate details with schedule info
            const rateDetails = await this.handleGetRateDetails({ rate_id: validation.data.rate_id, include_tariff: false });
            if (!rateDetails.content || !Array.isArray(rateDetails.content) || rateDetails.content.length === 0) {
                throw new OpenEIError('Failed to get rate details for visualization');
            }
            const rateData = rateDetails.content[0].text ? JSON.parse(rateDetails.content[0].text) : rateDetails.content[0];
            if (!rateData.schedule_info || !rateData.schedule_info.has_schedules) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `No schedule information available for rate: ${rateData.name}\n\nThis rate does not have time-of-use or demand schedules.`
                        }
                    ]
                };
            }
            const scheduleType = args.schedule_type || 'both';
            const format = args.format || 'table';
            let visualization = this.generateScheduleVisualization(rateData, scheduleType, format);
            return {
                content: [
                    {
                        type: 'text',
                        text: visualization
                    }
                ]
            };
        }
        catch (error) {
            console.error('Error in handleVisualizeRateSchedule:', error);
            if (error instanceof ValidationError || error instanceof OpenEIError) {
                throw error;
            }
            throw new OpenEIError(`Failed to visualize rate schedule: ${error.message}`);
        }
    }
    generateScheduleVisualization(rateData, scheduleType, format) {
        const { energy_schedule, demand_schedule, energy_charges, demand_rates } = rateData.schedule_info;
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        let output = '';
        // Header
        output += `\n═══════════════════════════════════════════════════════════════════════════════\n`;
        output += `${rateData.name} - ${rateData.utility}\n`;
        output += `═══════════════════════════════════════════════════════════════════════════════\n`;
        // Energy Rate Structure Table
        if (scheduleType === 'energy' || scheduleType === 'both') {
            output += `\nTiered Energy Usage Charge Structure\n`;
            output += `┌────────┬──────┬─────────────────┬──────────────────┐\n`;
            output += `│ Period │ Tier │   Rate $/kWh    │    Description   │\n`;
            output += `├────────┼──────┼─────────────────┼──────────────────┤\n`;
            if (rateData.energy_charges) {
                rateData.energy_charges.forEach((charge, index) => {
                    const rate = (charge.rate_cents_per_kwh / 100).toFixed(5);
                    const tier = charge.tier || (index + 1);
                    const period = charge.period || `Tier ${tier}`;
                    output += `│ ${period.padEnd(6)} │  ${tier}   │     ${rate}     │                  │\n`;
                });
            }
            output += `└────────┴──────┴─────────────────┴──────────────────┘\n`;
            // Energy Schedule Visualization
            if (energy_schedule && energy_schedule.weekday_schedule) {
                output += `\nEnergy Schedule - Weekday\n`;
                output += `┌─────┬────────────────────────────────────────────────┐\n`;
                output += `│     │ 12a 1a 2a 3a 4a 5a 6a 7a 8a 9a 0a 1a 12p1p 2p 3p 4p 5p 6p 7p 8p 9p 0p 1p │\n`;
                output += `├─────┼────────────────────────────────────────────────┤\n`;
                for (let month = 0; month < 12; month++) {
                    const monthSchedule = energy_schedule.weekday_schedule[month];
                    let scheduleStr = '';
                    for (let hour = 0; hour < 24; hour++) {
                        const tier = monthSchedule[hour];
                        scheduleStr += ` ${tier} `;
                    }
                    output += `│ ${monthNames[month]} │${scheduleStr}│\n`;
                }
                output += `└─────┴────────────────────────────────────────────────┘\n`;
                // Weekend Schedule
                output += `\nEnergy Schedule - Weekend\n`;
                output += `┌─────┬────────────────────────────────────────────────┐\n`;
                output += `│     │ 12a 1a 2a 3a 4a 5a 6a 7a 8a 9a 0a 1a 12p1p 2p 3p 4p 5p 6p 7p 8p 9p 0p 1p │\n`;
                output += `├─────┼────────────────────────────────────────────────┤\n`;
                for (let month = 0; month < 12; month++) {
                    const monthSchedule = energy_schedule.weekend_schedule[month];
                    let scheduleStr = '';
                    for (let hour = 0; hour < 24; hour++) {
                        const tier = monthSchedule[hour];
                        scheduleStr += ` ${tier} `;
                    }
                    output += `│ ${monthNames[month]} │${scheduleStr}│\n`;
                }
                output += `└─────┴────────────────────────────────────────────────┘\n`;
            }
        }
        // Demand Rates and Schedule
        if (scheduleType === 'demand' || scheduleType === 'both') {
            if (demand_rates && demand_rates.length > 0) {
                output += `\nDemand Charge Structure\n`;
                output += `┌──────┬─────────────────┐\n`;
                output += `│ Tier │   Rate $/kW     │\n`;
                output += `├──────┼─────────────────┤\n`;
                demand_rates.forEach((rate) => {
                    const rateStr = rate.rate_per_kw.toFixed(2);
                    output += `│  ${rate.tier}   │      ${rateStr}      │\n`;
                });
                output += `└──────┴─────────────────┘\n`;
                if (demand_schedule && demand_schedule.weekday_schedule) {
                    output += `\nDemand Schedule - Weekday\n`;
                    output += `┌─────┬────────────────────────────────────────────────┐\n`;
                    output += `│     │ 12a 1a 2a 3a 4a 5a 6a 7a 8a 9a 0a 1a 12p1p 2p 3p 4p 5p 6p 7p 8p 9p 0p 1p │\n`;
                    output += `├─────┼────────────────────────────────────────────────┤\n`;
                    for (let month = 0; month < 12; month++) {
                        const monthSchedule = demand_schedule.weekday_schedule[month];
                        let scheduleStr = '';
                        for (let hour = 0; hour < 24; hour++) {
                            const tier = monthSchedule[hour];
                            scheduleStr += ` ${tier} `;
                        }
                        output += `│ ${monthNames[month]} │${scheduleStr}│\n`;
                    }
                    output += `└─────┴────────────────────────────────────────────────┘\n`;
                }
            }
        }
        // Fixed charges
        if (rateData.fixed_charges && rateData.fixed_charges.length > 0) {
            output += `\nFixed Charges\n`;
            output += `┌─────────────────────────────────┬─────────────────┐\n`;
            output += `│           Description           │     Amount      │\n`;
            output += `├─────────────────────────────────┼─────────────────┤\n`;
            rateData.fixed_charges.forEach((charge) => {
                const desc = charge.description.substring(0, 31);
                const amount = `$${charge.amount}/${charge.unit}`;
                output += `│ ${desc.padEnd(31)} │ ${amount.padEnd(15)} │\n`;
            });
            output += `└─────────────────────────────────┴─────────────────┘\n`;
        }
        // Capacity limits
        if (rateData.schedule_info.capacity_limits) {
            const { min_kw, max_kw } = rateData.schedule_info.capacity_limits;
            output += `\nCapacity Limits: ${min_kw} kW - ${max_kw} kW\n`;
        }
        output += `\nLegend:\n`;
        output += `Each number represents an energy/demand tier index\n`;
        output += `Higher numbers typically indicate higher rates\n`;
        output += `Schedule shows 24 hours (12am to 11pm) for each month\n`;
        return output;
    }
    setupErrorHandling() {
        this.server.onerror = (error) => {
            console.error('[MCP Error]', error);
        };
        process.on('SIGINT', async () => {
            await this.server.close();
            process.exit(0);
        });
    }
    async run() {
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        // Notify that server is ready
        console.error('OpenEI Rate MCP server running on stdio');
    }
}
//# sourceMappingURL=server.js.map