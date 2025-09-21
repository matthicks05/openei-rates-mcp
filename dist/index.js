#!/usr/bin/env node
import { OpenEIServer } from './server.js';
async function main() {
    try {
        const server = new OpenEIServer();
        await server.run();
    }
    catch (error) {
        console.error('Failed to start OpenEI MCP server:', error);
        process.exit(1);
    }
}
main().catch((error) => {
    console.error('Unhandled error:', error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map