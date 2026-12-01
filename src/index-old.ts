
import { McpServer } from
  "@modelcontextprotocol/sdk/server/mcp.js";

import { StdioServerTransport } from
  "@modelcontextprotocol/sdk/server/stdio.js";

import { registerTools } from "./tools.js";

async function main() {

  const server = new McpServer({
    name: "trello-integration",
    version: "1.0.0"
  });

  // Register all Trello tools
  registerTools(server);

  const transport = new StdioServerTransport();

  await server.connect(transport);

  console.error("Trello MCP server is running!");
}

main().catch((error) => {
  console.error("MCP server startup failed:", error);
  process.exit(1);
});