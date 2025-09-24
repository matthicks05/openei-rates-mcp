# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.2] - 2025-09-24

### Fixed
- Added missing `sourceparent` field to rate details response

## [1.1.1] - 2025-09-24

### Fixed
- Corrected filter handling in `search_utility_rates` tool
- Fixed filter logic in `list_utilities` tool

## [1.1.0] - 2025-09-24

### Added
- Initial public release of OpenEI Rates MCP server
- `search_utility_rates` tool for searching rates by location, utility, or sector
- `get_rate_details` tool for fetching detailed rate structures
- `calculate_bill` tool for estimating utility bills based on usage
- `visualize_rate_schedule` tool for ASCII visualization of rate schedules
- `list_utilities` tool for retrieving utility company lists
- Comprehensive documentation and build distribution
- In-memory caching with 1-hour TTL for performance
- Support for seasonal rate calculations and time-of-use schedules

### Changed
- N/A

### Fixed
- N/A

## [1.0.0] - Initial Development

### Added
- Initial project setup with TypeScript and MCP dependencies
- Core OpenEI API integration
- Basic MCP server implementation