# Worldwide Agentic Web MVP Profile 0.3 & MCP / A2A Specification Compliance Matrix

**Project:** `OpportunityNode` — Open Agentic Hackathon, Research & Student Career Opportunity Radar  
**Challenge:** The Open Agentic Web Challenge (Cognizant AI Lab × MIT Media Lab NANDA × Mozilla.ai × AWS)  
**Target Profile:** Worldwide Agentic Web Minimum Viable Specification `MVP Profile 0.3` (18 Nov 2026) + Model Context Protocol `2025-06-18` + A2A Agent Card `0.3.0`

---

## 1. Tenet One — Common Multi-Agent Representation (Spec §2)

| Spec Requirement | OpportunityNode Artifact / Implementation | Verification Proof |
| :--- | :--- | :--- |
| **Canonical Neuro SAN HOCON & Resolved JSON (§2, §2.1)** | Authored in `public/opportunity_node.hocon` and compiled via official `build_network.mjs` to `public/opportunity_node.network.json` with zero server-only includes or `${...}` env substitutions. | `npm run check:network` exits `0` (`0` errors, `0` warnings). |
| **Multi-Agent Topology (§6 Check 1)** | 2-agent portable network: `opportunity_concierge` (front agent owning reads, shortlist writes, CRUSE UI, and partner handoffs) + `sprint_commitment_desk` (specialist owning the `irreversible` commitment action). | `tests/wwaw_runtime.test.mjs` verifies front agent resolution, reachability, and `< 16,000`-char prompt+tool call budget. |
| **Grounded Tool & Action Schemas (§2.1, §2.2)** | Zero `demo_mode`; all facts come strictly from `website_*` actions (`get_radar_state`, `search_opportunities`, `check_eligibility`, `plan_parallel_schedule`, `verify_opportunity_freshness`, `save_shortlist`, `lock_sprint_commitment`). | `build_network.mjs --check` & `tests/wwaw_runtime.test.mjs`. |
| **Deny-by-Default Private Context `sly_data` (§2.1, §5)** | `OpportunityNode`'s `lock_sprint_commitment` writes `private_commitment_token` to `sly_data`, and `StudentCalendarPeer`'s `get_calendar_state` + `hold_calendar_block` write `visa_document_ref`, `exact_cumulative_gpa`, `private_calendar_notes`, and `sealed_calendar_hold_secret` via `slyData.writes`. Both front agents set `allow.to_downstream.sly_data: false` so peer networks never receive private context, and `ActionRegistry`/`runner.js` strip `sly_data` before the LLM sees tool receipts. | Tested in `tests/wwaw_runtime.test.mjs` (`6/6`: verifies LLM messages, trace payloads, `localStorage`, and cross-frame bridge receipts contain `0` secret bytes). |

---

## 2. Tenet Two — Browser Execution & Cross-Site Composition (Spec §3)

| Spec Requirement | OpportunityNode Artifact / Implementation | Verification Proof |
| :--- | :--- | :--- |
| **Unmodified Browser Runtime (§3)** | Official `agentic-web-spec/skills/agentify-website/runtime/` embedded unchanged at `public/runtime/` and mounted via `public/site.js` (`#agent-app`). | Verified via `build_network.mjs`, `wwaw_runtime.test.mjs`, and headless Playwright (`#agent-app.ns-composed-app`). |
| **Minimum Public Bundle Files (§3.3)** | Publishes `agent-manifest.json`, `opportunity_node.network.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy.json`, and `.well-known/nsdeploy-agent.json`. | All 6 files served with `Access-Control-Allow-Origin: *` in both FastAPI (`server.py`) and static `_headers`. |
| **Cross-Origin Action Bridge (§3.2, `linking.md`)** | Publishes `bridge/action-bridge.html`, `bridge/agent-manifest.json`, and `bridge/bridge-actions.js` sharing 5 public read-only actions with `callerOrigins: ["*"]` and zero framing restrictions (`no X-Frame-Options`). | Verified by official `check_partner.mjs http://127.0.0.1:18201/opportunity_node` and `:18202/opportunity_node` (`exit=0`). |
| **Closed Peer Policy, Companion `StudentCalendarPeer` & Consent Cards (§3.2, §5, `OAW-H2`)** | Publishes HTTPS peer network URLs (`https://canadaofbin-netizen.github.io/opportunity-node/peer/student_calendar_peer` ↔ `.../opportunity_node`) and dynamically adapts co-hosted URLs + `runtimeAllowedPeers` via `adaptCoHostedPeer()` for any GitHub Pages repo slug or static subpath. Synchronizes coarse `{weeklyFreeHours, heldBlocks, version}` into `bridge/action-bridge.html` via same-origin `localStorage` while sealing `visa_document_ref`, `exact_cumulative_gpa`, and `private_calendar_notes` strictly inside in-memory `sly_data` behind 140-char visitor Consent Cards. | Verified with `build_network.mjs --check` (`0` errors, `0` warnings, `0` localhost notices), `check_partner.mjs` (`exit=0`), and live `engine.resolveRemote()` + cross-frame bridge sync in `tests/wwaw_runtime.test.mjs` (`6/6`) + headless Playwright. |
| **User-Owned Irreversible Writes & Optimistic Concurrency (§3.1, §5)** | `lock_sprint_commitment` (`effect: "irreversible"`) requires human confirmation via `AssistantMount.review` (`<dialog class="assistant-review">`) and validates `expectedVersion` against `App.page.version`, refusing stale mutations cleanly with `{ok: false, reason}`. | Tested in `tests/wwaw_runtime.test.mjs`. |
| **Worker CSP Isolation (§3.3, §5)** | `/runtime/sandbox-worker.js` served with `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`. | Verified in `tests/test_backend_and_mcp.py::test_wwaw_mvp_03_static_bundle_headers` and `public/_headers`. |

---

## 3. Tenet Three — Pluggable Inference & Mozilla Otari Integration (Spec §4)

| Spec Requirement | OpportunityNode Artifact / Implementation | Verification Proof |
| :--- | :--- | :--- |
| **Mozilla Otari Default Router & OAuth PKCE (§4)** | `agent-manifest.json` configures `llm_router.base_url` & `byok_router` to `https://api.otari.ai/api/v1` with default model `alibaba/qwen3.8-flash` and one-click **Connect with Otari** (`runtime/otari-connect.js`). | Verified in `agent-manifest.json` and `opportunity_node.hocon`. |
| **EU Region HTTP 421 Prevention & `max_tokens` Guard** | `backend/otari_adapter.py` and `src/clientEngine.ts` automatically route EU-region Otari keys to `https://eu.api.otari.ai/api/v1`, normalize `/v1` → `/api/v1`, and inject `max_tokens: 4096` to prevent full-window output reservation HTTP 400 errors. | Verified in `test_mozilla_otari_gateway_adapter_and_tool_loop` and `clientEngine.test.ts`. |
| **Zero-Key Deterministic Workbench** | All 4 tabs of OpportunityNode (Radar, MCP Handshake Playground, Eligibility & Parallel Sprint Planner, and Otari 30s Connect) work 100% deterministically with zero API key required. | Verified in headless Playwright on both `:18201` and `:18202`. |

---

## 4. Extended Open Agentic Web Interoperability (`MCP` + `A2A` + `llms.txt` + `/ask`)

| Surface | Endpoint | Capabilities & Provenance |
| :--- | :--- | :--- |
| **Open Agentic Web & NANDA Manifest** | `GET /.well-known/agent.json` | Declares tools, JSON Schemas, `auth=none` (`public_read: true`), rate limits, NANDA `AgentFacts`, and canonical SHA-256 dataset digest (`ab9636408fc33071...`). |
| **A2A Agent Card** | `GET /.well-known/agent-card.json` | A2A v0.3 protocol card listing transports (`MCP-Streamable-HTTP`, `WWAW-NeuroSAN-Browser-Network`, `Agentic-Ask-GET`) and 4 structured skills. |
| **LLM Documentation & Full Corpus** | `GET /llms.txt` & `GET /llms-full.txt` | Concise agent manual + complete 45-opportunity verified Markdown corpus. |
| **Dynamic Agentic Ask** | `GET /ask?ask=<q>&goal=<goal>` | Natural-language query endpoint returning Markdown synthesis + SHA-256 cited JSON records (`application/json` & `text/markdown` content negotiation). |
| **Streamable HTTP / JSON-RPC 2.0 MCP Server** | `POST /mcp` & `GET /mcp` | Full MCP `2025-06-18` server (`initialize`, `tools/list`, `tools/call`, `resources/*`, `prompts/*`, batch & SSE framing) + 100% Static GitHub Pages client-side fallback engine. |
