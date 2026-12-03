# NOVA PULSE Launch Intelligence — Trello + Custom Remote MCP Server + Dust Agent

> **Time & Scope Note:** Built in roughly 3.5–4 hours as a focused prototype demonstrating a custom TypeScript Remote MCP Server (`StreamableHTTPServerTransport`), constant-time Bearer token authentication, live Render deployment, a multi-team B2B product launch scenario, and end-to-end read plus approval-gated write/verification workflows in Dust.

---

## 1. Use Case & Value Provided

* **Scenario:** Fictional B2B MarTech company **NovaTech** is preparing to launch **NOVA PULSE** (an AI-powered campaign intelligence platform) on **22 February 2027**, led by Marketing Director **Emma Laurent** across Product, Creative, Analytics, Legal & Compliance, Sales Enablement, and Customer Success (with executive visibility for leadership/CMO).
* **Problem Solved:** Launch progress, due dates, blockers, and cross-functional dependencies live across Trello cards, descriptions, and checklists, making it slow for a launch leader to separate verified facts from assumptions or spot downstream risks early.
* **Who Benefits:**
  * **Launch Leads & PMMs (Emma Laurent):** On-demand, evidence-backed executive readiness briefings without manual status chasing.
  * **Cross-Functional Workstream Owners (Product, Creative, Analytics, Legal, Sales, CS):** Clear visibility into explicit dependencies, missing delivery owners, and upstream blockers affecting their deliverables.
  * **Executive Leadership:** High-signal risk escalation and confidence scoring ahead of a fixed launch date.
* **Why an Agentic System:** Rather than manual board reviews, static exports, or passive Q&A, the Dust agent runs a closed-loop workflow:
  1. **Dynamic multi-hop investigation:** Resolves the target board (`list_boards`), retrieves cards (`get_board_cards`), and selectively inspects deep card details (`get_card_details`) on blocked, overdue, or critical-path items.
  2. **Epistemic discipline & governance:** Separates recorded Trello facts from inferred risks and recommendations, flags missing ownership rather than guessing, and requires a preview plus explicit human approval before modifying Trello.
  3. **Closed-loop execution & verification:** Applies approved writes (`update_card` / `create_card`) and reads back the card (`get_card_details`) to verify integrity.
* **Before vs. After:**
  * *Before:* Manual board scanning, fragmented cross-workstream follow-ups, and higher risk of missing silent blockers like overdue analytics tracking or unverified legal claims.
  * *After:* On-demand launch-readiness briefings grounded in card evidence, explicit risk and dependency callouts, and approval-gated card updates with read-back verification.

---

## 2. How the Solution Works

```text
Dust Agent (NOVAPULSE_LaunchIntelligence)
        │  HTTPS + Bearer Token (POST /mcp)
        ▼
Custom Remote MCP Server (Node.js + TypeScript + Express + Zod on Render)
        │  HTTPS + API Key & Token
        ▼
Trello REST API ([https://api.trello.com/1](https://api.trello.com/1)) 
```
---

## 3. Production Next Step

* **Production Next Step — Event-Driven Proactive Escalation (Not Built):** Today, the workflow is pull-based (on-demand executive briefings in Dust). In production, a thin webhook listener verifying Trello's `X-Trello-Webhook` HMAC-SHA1 signature could trigger the `NOVAPULSE_LaunchIntelligence` agent via Dust's API whenever a critical-path card receives a `Blocked` label or passes its due date—reusing this same MCP server to evaluate downstream launch impact and post an approval-gated recovery brief to Slack.
