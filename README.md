# NOVA PULSE — Trello + Custom Remote MCP Server + Dust Agent

## 1. Use Case & Value Provided
- **Scenario:** Fictional **NovaTech** is preparing to launch **NOVA PULSE** (an AI campaign intelligence platform) with a target launch date of **22 February 2027**, coordinated across Marketing, Product, Creative, Analytics, Legal, Sales, and Customer Success under Marketing Director **Emma Laurent** (with executive visibility for leadership/CMO)[cite: 5].
- **Problem Solved:** Launch readiness, cross-functional dependencies, and risks are spread across Trello cards, checklists, due dates, and descriptions, making it slow for a leader to separate recorded facts from assumptions or spot downstream bottlenecks early[cite: 5].
- **Why an Agentic System:** Rather than manually scanning boards or copying static records, a Dust agent can query live board/card context via MCP, surface overdue items and dependency chains, distinguish verified facts from inferences, and propose controlled updates before any write happens[cite: 5].
- **Before vs. After:**
  - *Before:* Manual board checks and fragmented status chasing across workstreams[cite: 5].
  - *After:* On-demand launch-readiness synthesis, explicit risk/blocker callouts, and safe update previews grounded in board evidence[cite: 5].

## 2. How the Solution Works
- **Trello Client (`src/trello.ts`):** Wraps Trello REST API v1 (`https://api.trello.com/1`) using `TRELLO_API_KEY` and `TRELLO_TOKEN` to support `listBoards`, `getBoardCards`, `getCardDetails`, `createCard`, and `updateCard`.
- **MCP Tool Definitions (`src/tools.ts`):** Registers five MCP tools via `@modelcontextprotocol/sdk` and `zod`: `list_boards`, `get_board_cards`, `create_card`, `get_card_details`, and `update_card`.
- **Remote HTTP Server (`src/index.ts`):** Exposes a stateless `StreamableHTTPServerTransport` on `POST /mcp` (with a `GET /health` check and constant-time Bearer token authentication via `MCP_BEARER_TOKEN` and `crypto.timingSafeEqual`), hosted on Render and connected to Dust[cite: 5].
- **Dust Agent:** Uses structured instructions to analyze launch readiness, separate facts from inferences, and preview proposed card changes (such as recovery plans on the analytics card)[cite: 5].

## 3. Customer Deployment Model
- **Secrets & Transport:** Store `TRELLO_API_KEY`, `TRELLO_TOKEN`, and `MCP_BEARER_TOKEN` in platform secret managers/environment variables (never in Git), over HTTPS.
- **Least Privilege & Scope:** Provision a dedicated Trello account/token scoped strictly to target boards/workspaces rather than broad personal admin credentials[cite: 5].
- **Scaling & Operations:** For customer production deployments, add structured logging/audit trails, rate-limit handling and retries, strict input/field validation, per-tenant isolation/credential rotation, and health/error alerting[cite: 5].

## 4. How It Was Tested
- **Endpoint & Auth Checks:** Verified `/health` and tested `POST /mcp` Bearer token enforcement (missing/invalid tokens rejected with `401`).
- **Dust ↔ MCP Retrieval:** Connected the Render deployment to Dust and tested retrieval across the *NovaTech Product Launch — Q1 2027* board and cards[cite: 5].
- **Agent Reasoning & Action Preview:** Tested launch-readiness and status prompts and reviewed controlled card-update proposals (including analytics card `6b0f23f3779ea82ac9c9d1c5`) without unintended writes[cite: 5].

## 5. Assumptions, Tradeoffs & Limitations
- **Prototype Scope:** Built as a time-boxed prototype using fictional NovaTech launch data and personal/trial accounts; role owners in card descriptions are not treated as assigned Trello members[cite: 5].
- **Known Technical Limitations:** Stateless transport omits session management, `updateCard` in `src/trello.ts` needs proper `{ method: "PUT" }` and query/body parameter wiring for live writes, and end-to-end write + `get_card_details` read-back verification remains a follow-up rather than a proven flow[cite: 5].

## 6. Why This Approach Over Reasonable Alternatives
- **Custom TypeScript MCP Server vs. Official Trello MCP / Zapier or n8n:** Building a custom MCP server gives full control over the exposed tool contract, Bearer auth boundary, and workflow-specific behavior—meeting the coding requirement directly rather than relying on off-the-shelf MCP or no-code/automation tools[cite: 5].
- **Live MCP Tool Retrieval vs. Bulk Sync/Ingestion:** Fetching board and card state through MCP tools avoids maintaining a separate sync pipeline for a small prototype while keeping answers tied to current card fields.
