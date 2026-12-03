# NOVA PULSE Launch Intelligence — Trello + Custom Remote MCP Server + Dust Agent

> **Time & Scope Note:** Built in roughly 3.5–4 hours as a focused prototype demonstrating a custom TypeScript Remote MCP Server (`StreamableHTTPServerTransport`), constant-time Bearer token authentication, live Render deployment, a multi-team B2B product launch scenario, and end-to-end read plus approval-gated write/verification workflows in Dust.

**Quick links:** [Dust agent instructions](docs/dust-agent-instructions.md) · [Evidence screenshots](docs/evidences/) · Live health check: `https://trello-dust-mcp.onrender.com/health`

---

## 1. Use Case & Value Provided

* **Scenario:** Fictional B2B MarTech company **NovaTech** is preparing to launch **NOVA PULSE** (an AI-powered campaign intelligence platform) on **22 February 2027**, led by Marketing Director **Emma Laurent** across Product, Creative, Analytics, Legal & Compliance, Sales Enablement, and Customer Success (with executive visibility for leadership/CMO).
* **Problem Solved:** Launch progress, due dates, blockers, and cross-functional dependencies live across Trello cards, descriptions, and checklists, making it slow for a launch leader to separate verified facts from assumptions or spot downstream risks early.
* **Who Benefits:**
  * **Launch Leads & PMMs (Emma Laurent):** On-demand, evidence-backed executive readiness briefings without manual status chasing.
  * **Cross-Functional Workstream Owners (Product, Creative, Analytics, Legal, Sales, CS):** Clear visibility into explicit dependencies, missing delivery owners, and upstream blockers affecting their deliverables.
  * **Executive Leadership:** High-signal risk escalation ahead of a fixed launch date.
* **Why an Agentic System:** Rather than manual board reviews, static exports, or passive Q&A, the Dust agent runs a closed-loop workflow:
  1. **Dynamic multi-hop investigation:** Resolves the target board (`list_boards`), retrieves cards (`get_board_cards`), and selectively inspects deep card details (`get_card_details`) on blocked, overdue, or critical-path items.
  2. **Epistemic discipline & governance:** Separates recorded Trello facts from inferred risks and recommendations, flags missing ownership rather than guessing, and requires a preview plus explicit human approval before modifying Trello.
  3. **Closed-loop execution & verification:** Applies approved writes (`update_card` / `create_card`) and reads back the card (`get_card_details`) to verify integrity.
* **Before vs. After:**
  * *Before:* Manual board scanning, fragmented cross-workstream follow-ups, and higher risk of missing silent blockers like overdue analytics tracking or unverified legal claims.
  * *After:* On-demand launch-readiness briefings grounded in card evidence, explicit risk and dependency callouts, and approval-gated card updates with read-back verification.

---

## 2. How the Solution Works

Stack: **Dust agent** → (HTTPS + Bearer token, `POST /mcp`) → **custom MCP server** (Node.js, TypeScript, Express, Zod, hosted on Render) → (HTTPS + Trello API key and token) → **Trello REST API** at `https://api.trello.com/1`.

The sequence below shows one full run: a readiness question, a previewed change, the approval gate, the write, and the read-back.

```mermaid
sequenceDiagram
    autonumber
    actor Emma as Emma Laurent (Launch Owner)
    participant Agent as Dust agent
    participant MCP as MCP server (Render)
    participant Trello as Trello REST API

    Emma->>Agent: Are we on track for 22 Feb?
    Agent->>MCP: list_boards, get_board_cards (Bearer token)
    MCP->>Trello: GET boards and cards
    Trello-->>MCP: Live card data
    MCP-->>Agent: Cards as JSON
    Agent->>MCP: get_card_details (blocked and overdue cards)
    MCP-->>Agent: Card details
    Note over Agent,MCP: Facts, inference and recommendations kept separate
    Agent-->>Emma: Cited briefing and a preview of the exact change
    Note over Emma,Agent: Preview shows card name, ID and new text
    Emma->>Agent: Confirms the previewed change
    Agent->>MCP: get_card_details (read current description)
    MCP-->>Agent: Existing description
    Note over Emma,Agent: Approval gate: Dust requires approval for update_card
    Emma->>Agent: Approves the tool call
    Agent->>MCP: update_card (existing text plus appended recovery plan)
    MCP->>Trello: PUT /cards/{id}
    Trello-->>MCP: Updated card
    Agent->>MCP: get_card_details (read-back)
    MCP-->>Agent: Card after update
    Agent-->>Emma: Verified: text appended, due date and list unchanged
```

* **Trello REST Client (`src/trello.ts`):** Authenticates to `https://api.trello.com/1` using `TRELLO_API_KEY` and `TRELLO_TOKEN` and implements `listBoards`, `getBoardCards`, `getCardDetails`, `createCard`, and `updateCard`. `getBoardCards` applies field filtering so responses stay small, instead of returning Trello's full default card payload.
* **Custom Remote MCP Server (`src/index.ts` & `src/tools.ts`):** Exposes five Zod-validated MCP tools (`list_boards`, `get_board_cards`, `create_card`, `get_card_details`, `update_card`) over stateless `StreamableHTTPServerTransport` at `POST /mcp`, protected by constant-time Bearer token authentication (`MCP_BEARER_TOKEN` + `crypto.timingSafeEqual`) alongside a public `GET /health` check, deployed on Render (`https://trello-dust-mcp.onrender.com`).
* **Dust Agent (`NOVAPULSE_LaunchIntelligence`):** Connects to the Render-hosted MCP server and follows structured instructions (see [`docs/dust-agent-instructions.md`](docs/dust-agent-instructions.md)) to separate Trello facts from inferences and recommendations, surface ownership and dependency gaps, and require preview plus explicit user confirmation before executing writes. `update_card` is also set to require approval in Dust's tool settings, so the write is gated twice: by the agent's instructions and by the platform.

### Repository layout

```text
src/index.ts   Express app, Bearer auth, /health, stateless /mcp endpoint
src/tools.ts   The five MCP tools and their Zod schemas
src/trello.ts  Trello REST client
docs/          Agent instructions and evidence screenshots
```

---

## 3. Running Locally

```bash
npm install
cp .env.example .env
# Populate TRELLO_API_KEY, TRELLO_TOKEN, and MCP_BEARER_TOKEN
npm start
curl -i http://localhost:3000/health
```

**Live endpoint note:** the Render deployment runs on a free tier, so the first request after a period of inactivity can take up to a minute while the server wakes up. Open `/health` once before testing.

---

## 4. Customer Deployment Considerations

* **Secrets & Transport:** Store `TRELLO_API_KEY`, `TRELLO_TOKEN`, and `MCP_BEARER_TOKEN` in managed secret stores or platform environment variables (never in source control) over HTTPS.
* **Least Privilege & Scope:** Use a dedicated Trello service account or token scoped only to relevant launch boards and workspaces—or OAuth 2.1 / per-user token delegation—rather than broad personal credentials.
* **Production Hardening & Scale:** Move from a single-tenant prototype to production by adding structured audit logging, Trello rate-limit and retry handling (`429` exponential backoff), request timeouts, stricter field and schema guardrails, per-customer credential isolation and token rotation, horizontal autoscaling (the stateless transport already allows this), and health or error monitoring.

---

## 5. Production Next Steps (Not Built)

* **Server-side safe append:** Replace the agent-side "read, then append" pattern with a dedicated `append_card_description` tool that reads the current text, appends, and rejects the write if the card changed since the preview.
* **Event-Driven Proactive Escalation:** Today, the workflow is pull-based (on-demand executive briefings initiated in Dust). In production, a thin webhook listener verifying Trello's `X-Trello-Webhook` HMAC-SHA1 signature could trigger the `NOVAPULSE_LaunchIntelligence` agent via Dust's API whenever a critical-path card receives a `Blocked` label or passes its due date—reusing this same custom MCP server to evaluate downstream launch impact and post an approval-gated recovery brief to Slack.

---

## 6. How It Was Tested

Testing was done through live runs against a demo board, not an automated test suite. Evidence is in [`docs/evidence/`](docs/evidence/).

* **Health & Transport Verification:** Verified `GET /health` locally and on Render (`HTTP/2 200`, `{"status":"ok","service":"trello-dust-mcp"}`) and confirmed `POST /mcp` rejects missing or invalid Bearer tokens (`401`).
* **Server in isolation:** Exercised the read tools (`get_board_cards`, `get_card_details`) through the MCP Inspector before connecting Dust, to separate server problems from agent problems.
* **Read & Launch-Readiness Synthesis:** Connected Dust to the Render MCP endpoint and queried the *NovaTech Product Launch — Q1 2027* board (`list_boards`, `get_board_cards`, `get_card_details`) to generate executive readiness briefings and risk assessments.
* **Human-in-the-Loop Safety & Controlled Write Verification:**
  * Caught an ID mismatch (`6b0f23f3779ea82ac9c9d1c5` vs. `6b0f23fa779ea82ac9c9d4e5`) during preview review and canceled before executing an unintended write.
  * Executed an approved description append on **“Resolve analytics tracking gaps”** (`6b0f23fa779ea82ac9c9d4e5`) via `update_card` (`PASS`) and verified via `get_card_details` (`PASS`) that the recovery plan was appended and that the existing description, due date (`30 November 2026`), `dueComplete: false` and list were unchanged.
  * Labels, checklist and members were not modified because `update_card` only sends `name`, `description` and `listId`. `get_card_details` does not return those fields, so they are not verified by the read-back.

---

## 7. Main Assumptions, Tradeoffs & Limitations

* **Time-Boxed Prototype Scope:** Built with fictional NovaTech launch data and personal or trial accounts; stakeholder names in card descriptions represent functional role context rather than assigned Trello members. Some demo card content was drafted with Trello AI; the integration itself does not depend on it.
* **Intentional Simplicity Tradeoffs:**
  * Used stateless `StreamableHTTPServerTransport` (`sessionIdGenerator: undefined`) to avoid session state management overhead in a prototype, trading off server-initiated SSE notifications (`GET /mcp` returns `405`).
  * Kept the MCP tool surface focused on five core read/write operations (`list_boards`, `get_board_cards`, `create_card`, `get_card_details`, `update_card`), excluding checklists, due dates, labels, or member mutations from the write schema to limit blast radius. There is no delete tool.
  * Because Trello's `PUT /1/cards/{id}` overwrites `desc`, non-destructive appends currently rely on agent instructions (`get_card_details` first) rather than a dedicated server-side `append_card_description` tool or optimistic concurrency check. This was learned the hard way: two demo cards were overwritten during early testing, which is why the final workflow previews, asks for approval, appends and reads back.
* **Known limitations:**
  * One shared Trello credential for the whole server, so actions are not attributed to individual users.
  * `get_card_details` returns a fixed subset of fields (`id`, `name`, `desc`, `due`, `dueComplete`, `idList`, `url`).
  * No request timeouts, retries or `429` handling in the Trello client.
  * The approval gate is enforced by Dust (tool approval) and the agent instructions, not by server code.

---

## 8. Why This Approach Over Reasonable Alternatives

* **Custom TypeScript MCP Server vs. Official Trello MCP / Zapier or n8n:** Building a custom MCP server provides explicit control over the tool contract, Bearer auth boundary, and preview-first workflow while fulfilling the assignment's coding requirement directly rather than relying on off-the-shelf MCP or configuration-only automation. No automation platform is used; the value comes from the agent reasoning over live board data and from guarded writes.
* **Live MCP Retrieval vs. Bulk Sync/Ingestion:** Querying Trello on demand via MCP ensures responses reflect current card state and supports controlled bidirectional writes without maintaining a separate synced store or ingestion pipeline for a focused operational workflow.
