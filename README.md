# NOVA PULSE Launch Intelligence — Trello + Custom Remote MCP Server + Dust Agent

## 1. Use Case & Value Provided
- **Scenario:** Fictional B2B MarTech company **NovaTech** is preparing to launch **NOVA PULSE** (an AI-powered campaign intelligence platform) on **22 February 2027**, led by Marketing Director **Emma Laurent** across Product, Creative, Analytics, Legal, Sales Enablement, and Customer Success.
- **Problem Solved:** Launch progress, blockers, due dates, and cross-functional dependencies live across Trello cards, descriptions, and checklists, making it time-consuming for a launch leader to separate verified facts from assumptions or spot downstream risks early.
- **Why an Agentic System:** Instead of manual board reviews or static snapshots, a Dust agent queries live board and card state via MCP, traces explicit vs. inferred dependencies, flags ownership gaps, and previews bounded updates for explicit human approval before modifying Trello.
- **Before vs. After:**
  - *Before:* Manual board scanning and fragmented cross-workstream follow-ups to assess readiness and blockers.
  - *After:* On-demand launch-readiness briefings grounded in card evidence, explicit risk/dependency callouts, and approval-gated card updates with read-back verification.

## 2. How the Solution Works
- **Trello REST Client (`src/trello.ts`):** Authenticates to `https://api.trello.com/1` using `TRELLO_API_KEY` and `TRELLO_TOKEN` and implements `listBoards`, `getBoardCards`, `getCardDetails`, `createCard`, and `updateCard`.
- **Custom Remote MCP Server (`src/index.ts` & `src/tools.ts`):** Exposes five Zod-validated MCP tools (`list_boards`, `get_board_cards`, `create_card`, `get_card_details`, `update_card`) over stateless `StreamableHTTPServerTransport` at `POST /mcp`, protected by constant-time Bearer token authentication (`MCP_BEARER_TOKEN` + `crypto.timingSafeEqual`) alongside a public `GET /health` check, deployed on Render (`https://trello-dust-mcp.onrender.com`).
- **Dust Agent (`NOVAPULSE_LaunchIntelligence`):** Connects to the Render-hosted MCP server and follows structured instructions to separate Trello facts from inferences/recommendations, surface ownership and dependency gaps, and require preview + explicit user confirmation before executing writes.

## 3. Customer Deployment Considerations
- **Secrets & Transport:** Store `TRELLO_API_KEY`, `TRELLO_TOKEN`, and `MCP_BEARER_TOKEN` in managed secret stores/environment variables (never in source control) over HTTPS.
- **Least Privilege & Scope:** Use a dedicated Trello service account/token scoped only to the relevant boards/workspaces rather than broad personal credentials.
- **Production Hardening & Scale:** Move from a single-tenant prototype to production by adding structured audit logging, Trello rate-limit/retry handling, stricter field/schema guardrails, per-customer credential isolation and token rotation, and health/error monitoring.

## 4. How It Was Tested
- **Health & Transport Verification:** Verified `GET /health` locally and on Render (`HTTP/2 200`, `{"status":"ok","service":"trello-dust-mcp"}`) and confirmed `POST /mcp` rejects missing/invalid Bearer tokens (`401`).
- **Read & Launch-Readiness Synthesis:** Connected Dust to the Render MCP endpoint and queried the *NovaTech Product Launch — Q1 2027* board (`list_boards`, `get_board_cards`, `get_card_details`) to generate executive readiness briefings and risk assessments.
- **Human-in-the-Loop Safety & Controlled Write Verification:**
  - Caught a list-vs-card ID mismatch (`6b0f23f3779ea82ac9c9d1c5` vs. `6b0f23fa779ea82ac9c9d4e5`) during preview review and canceled before executing an unintended write.
  - Executed an approved description append on **“Resolve analytics tracking gaps”** (`6b0f23fa779ea82ac9c9d4e5`) via `update_card` (`PASS`) and verified via `get_card_details` (`PASS`) that the recovery plan was appended while existing description text and protected fields (due date `30 November 2026`, `dueComplete: false`, checklist `0/5`, labels, list, and unassigned members) remained unchanged.

## 5. Main Assumptions, Tradeoffs & Limitations
- **Time-Boxed Prototype Scope:** Built with fictional NovaTech launch data and personal/trial accounts; stakeholder names in card descriptions represent functional role context rather than assigned Trello members.
- **Intentional Simplicity Tradeoffs:**
  - Used stateless `StreamableHTTPServerTransport` (`sessionIdGenerator: undefined`) to avoid session state management overhead in a prototype, trading off server-initiated SSE notifications (`GET /mcp` returns `405`).
  - Kept the MCP tool surface focused on five core read/write operations (`list_boards`, `get_board_cards`, `create_card`, `get_card_details`, `update_card`), deliberately excluding checklists, due dates, labels, or member mutations from the write schema to limit blast radius.
  - Because Trello's `PUT /1/cards/{id}` overwrites `desc`, non-destructive appends rely on agent instructions (`get_card_details` first) rather than a dedicated server-side `append_card_description` tool.

## 6. Why This Approach Over Reasonable Alternatives
- **Custom TypeScript MCP Server vs. Official Trello MCP / Zapier or n8n:** Building a custom MCP server provides explicit control over the tool contract, Bearer auth boundary, and preview-first workflow while fulfilling the assignment's coding requirement directly rather than relying on off-the-shelf MCP or configuration-only automation.
- **Live MCP Retrieval vs. Bulk Sync/Ingestion:** Querying Trello on demand via MCP ensures responses reflect current card state without maintaining a separate synced store or ingestion pipeline for a focused operational workflow.
