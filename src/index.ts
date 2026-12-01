
import "dotenv/config";

import express from "express";
import { McpServer } from
  "@modelcontextprotocol/sdk/server/mcp.js";

import { StreamableHTTPServerTransport } from
  "@modelcontextprotocol/sdk/server/streamableHttp.js";

import { registerTools } from "./tools.js";
import { timingSafeEqual } from "node:crypto";

const app = express();

app.use(express.json({ limit: "1mb" }));

// Environment configuration
const PORT = Number(process.env.PORT || 3000);
const MCP_BEARER_TOKEN = process.env.MCP_BEARER_TOKEN;

if (!MCP_BEARER_TOKEN) {
  throw new Error("Missing MCP_BEARER_TOKEN in environment");
}

// Authentication middleware
function authenticate(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.setHeader("WWW-Authenticate", "Bearer");
    res.status(401).json({
      error: "Missing bearer token"
    });
    return;
  }

  const suppliedToken = authorization.slice(7);

  const supplied = Buffer.from(suppliedToken);
  const expected = Buffer.from(MCP_BEARER_TOKEN);

  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    res.status(401).json({
      error: "Invalid bearer token"
    });
    return;
  }

  next();
}

// Public health check
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "trello-dust-mcp"
  });
});

// MCP Streamable HTTP endpoint
app.post("/mcp", authenticate, async (req, res) => {
  const server = new McpServer({
    name: "trello-dust-mcp",
    version: "1.0.0"
  });

  // Register your existing five Trello tools
  registerTools(server);

  // Stateless transport: no session IDs
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });

  res.on("close", () => {
    void transport.close();
  });

  try {
    await server.connect(transport);

    await transport.handleRequest(
      req,
      res,
      req.body
    );
  } catch (error) {
    console.error("MCP request failed:", error);

    if (!res.headersSent) {
      res.status(500).json({
        error: "Internal MCP server error"
      });
    }
  }
});

// This implementation does not expose GET-based
// server-initiated notification streams.
app.get("/mcp", authenticate, (_req, res) => {
  res.status(405).json({
    error: "GET is not supported by this stateless server"
  });
});

app.delete("/mcp", authenticate, (_req, res) => {
  res.status(405).json({
    error: "Session deletion is not supported"
  });
});

// Start HTTP server
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `Trello MCP HTTP server listening on port ${PORT}`
  );
  console.log(`MCP endpoint: http://localhost:${PORT}/mcp`);
});
