# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- **Build**: `npm run build` - Compiles TypeScript to JavaScript in `dist/`
- **Development**: `npm run dev` - Watch mode for active development
- **Clean**: `npm run clean` - Remove build artifacts
- **Start**: `npm run start` - Run the compiled MCP server

## Architecture Overview

This is a **Model Context Protocol (MCP) server** that provides AI assistants access to the OpenEI utility rates database. The architecture follows a single-class design pattern with all functionality centralized in the `OpenEIServer` class.

### Core Structure

**Entry Point**: `src/index.ts` - Simple bootstrap that instantiates and runs the server
**Main Server**: `src/server.ts` - Single 1100+ line class containing all MCP tool handlers
**Type Definitions**: `src/types.ts` - Zod schemas for validation and TypeScript interfaces

### OpenEI API Integration

The server communicates directly with the OpenEI API using axios, with no separate client abstraction. All API calls use:
- Base URL: `https://api.openei.org/utility_rates`
- API version 8 with detailed format
- Environment variable: `OPENEI_API_KEY` (required)
- 30-second timeouts with retry logic

### MCP Tools Implementation

The server implements 5 MCP tools as methods in `OpenEIServer`:

1. **handleSearchRates()** - Search rates with filtering and sorting
2. **handleGetRateDetails()** - Fetch detailed rate structures with time-of-use schedules
3. **handleCalculateBill()** - Calculate bills using real rate tiers and seasonal adjustments
4. **handleListUtilities()** - Extract unique utilities from rate data
5. **handleVisualizeRateSchedule()** - Generate ASCII visualizations of rate schedules

### Data Processing Patterns

**Rate Structure Parsing**: Complex logic extracts tiered pricing, fixed charges, and demand charges from OpenEI's nested data structures. Energy schedules are parsed as 12×24 arrays representing monthly/hourly rate tier indices.

**Bill Calculation**: Uses real rate tiers with seasonal logic - summer months (May-Oct) typically use higher tiers. Includes fixed charges, demand charges, and 6% tax calculation.

**Schedule Visualization**: Generates ASCII tables showing rate structures and time-of-use patterns with legend interpretation.

### Critical Implementation Details

**API Parameter Handling**: The search function uses `order_by: "startdate"` with `direction: "desc"` for proper sorting (not Django-style `-startdate`). Rate details use the `getpage` parameter with rate IDs.

**Error Handling**: Comprehensive error handling with custom `OpenEIError` and `ValidationError` classes. All tool responses include proper MCP error formatting.

**Caching**: In-memory caching with 1-hour TTL implemented for performance optimization.

## Environment Requirements

- Node.js >=18.0.0
- OpenEI API key from NREL Developer Network
- TypeScript compilation required before execution

## Key Dependencies

- `@modelcontextprotocol/sdk` - MCP protocol implementation
- `axios` - HTTP client for OpenEI API calls
- `zod` - Runtime schema validation for all inputs