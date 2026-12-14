# OpportunityNode — Open Agentic Hackathon, Research & Student Career Opportunity Radar

> **Track A-1: The Open Agentic Web Challenge** (Cognizant AI Lab × MIT Media Lab NANDA × Mozilla.ai × AWS)
>
> **WWAW MVP Profile 0.3 · Streamable HTTP MCP `2025-06-18` (`/mcp`) · A2A Agent Card (`/.well-known/agent-card.json`) · Mozilla Otari Gateway & OAuth PKCE Ready · 100% Static GitHub Pages + Live FastAPI Dual Deployment**

- **Live 24/7 Dual-Mode Agentic Website (GitHub Pages):** https://canadaofbin-netizen.github.io/opportunity-node/
- **Live Companion Peer Agent Node (`StudentCalendarPeer`):** https://canadaofbin-netizen.github.io/opportunity-node/peer/index.html
- **Live Published WWAW `agent-manifest.json` & `/llms.txt`:** https://canadaofbin-netizen.github.io/opportunity-node/agent-manifest.json · https://canadaofbin-netizen.github.io/opportunity-node/llms.txt
- **Public GitHub Repository:** https://github.com/canadaofbin-netizen/opportunity-node

`OpportunityNode` is an open, zero-PII agentic web hub where **both human students** (via a sleek Dual-Mode Web UI) and **autonomous personal AI assistants** (Mozilla Otari, Claude Code, Cursor, Hermes, Codex, LangGraph, NANDA/A2A agents, and peer Open Agentic Websites) can discover, query, eligibility-check, freshness-audit, shortlist, and schedule-match **45 verified 2026–2027 hackathons, university build workshops, AI fellowships, and research grants** across **London/UK & Global Online**.

---

## 1. Why OpportunityNode Matters for the Open Agentic Web

Today, student hackathons, research microgrants, university build sprints, and open-source fellowships are fragmented across dozens of closed portals (Devpost, Kaggle, Luma, university intranets, fellowship sites). Human students miss life-changing opportunities or accidentally register for three overlapping deadlines in the same 72-hour window, while personal AI agents hit anti-bot walls, SPA JavaScript traps, or unstructured prose with no machine-verifiable eligibility rules.

**OpportunityNode turns opportunity discovery and sprint planning into a first-class citizen of the Open Agentic Web:**
1. **Browser-Native Multi-Agent Execution (Worldwide Agentic Web MVP Profile 0.3):** Publishes `agent-manifest.json`, `opportunity_node.network.json` (compiled from `opportunity_node.hocon` via `build_network.mjs`), `links.json`, and `bridge/action-bridge.html` + `bridge/bridge-actions.js` (`callerOrigins: ["*"]`), running a 2-agent Neuro SAN network (`opportunity_concierge` + `sprint_commitment_desk`) 100% in the visitor's browser on their own **Mozilla Otari** or OpenRouter key — zero publisher LLM hosting cost and zero server custody of visitor keys.
2. **Streamable HTTP / JSON-RPC 2.0 MCP Server (`/mcp`) + Static GitHub Pages Parity:** Exposes 4 deterministic, schema-validated MCP tools (`search_opportunities`, `check_eligibility`, `plan_parallel_schedule`, `verify_opportunity_freshness`) over HTTP JSON-RPC 2.0 & SSE, paired with an identical **Client-Side GitHub Pages MCP Engine** so the live demo URL works 24/7 on static hosting even with zero backend server running.
3. **Natural-Language Agentic Query (`/ask`) & `/llms.txt`:** Supports `GET /ask?ask=<question>&goal=<agent_goal>` returning structured Markdown answers backed by SHA-256 JSON citations, alongside `/llms.txt`, `/llms-full.txt`, `/.well-known/agent.json`, and `/.well-known/agent-card.json`.
4. **Privacy-First & Anti-Gate Safety:** Student eligibility profiles stay local; private commitment verification tokens stay strictly inside deny-by-default `sly_data` (never reaching LLM prompts or peer sites); irreversible commitments require an explicit browser confirmation dialog with `expectedVersion` optimistic concurrency protection; and bot-gated external portals carry explicit `fail_closed_human_handoff_only` advisories.

---

## 2. Quickstart (Run Locally in 30 Seconds)

### Prerequisites
- **Node.js 22+** (tested on `v22.23.3`)
- **Python 3.11+** with `fastapi`, `uvicorn`, `pydantic`, `httpx`, `pytest`

### Build & Run Full Live Stack (`FastAPI /mcp` + Built Dual-Mode UI)
```bash
cd app
npm install
npm run generate          # Regenerate static JSON/TS/llms.txt artifacts from canonical Python dataset
npm run build:network     # Compile opportunity_node.hocon -> opportunity_node.network.json + bridge/
npm run build             # TypeScript check + Vite production build -> dist/

# Serve full Dual-Mode UI + Live /mcp + /ask + /.well-known/* on port 18201
PYTHONPATH=. python3 -m uvicorn backend.server:app --host 127.0.0.1 --port 18201
```
Open `http://127.0.0.1:18201/`.

### Serve 100% Static GitHub Pages Bundle (Zero Python Backend Needed)
```bash
# Serve dist/ with exact Open Agentic Web CORS & sandbox-worker CSP headers
node ../agentic-web-spec/skills/agentify-website/scripts/serve_site.mjs dist --host 127.0.0.1 --port 18202
```
Open `http://127.0.0.1:18202/` — the UI automatically switches to **Static GitHub Pages Mode**, running the MCP JSON-RPC 2.0 simulator, eligibility engine, collision solver, and in-browser Neuro SAN runtime 100% client-side!

---

## 3. Connect Your Agent in 30 Seconds (Mozilla Otari / Claude Code / Cursor / LangGraph)

### In-Browser (`#agent-app`) with Mozilla Otari OAuth PKCE
1. Scroll to **Ask OpportunityNode In-Browser Multi-Agent Network** at the bottom of the page.
2. Expand **⚙ AI model settings** and click **Connect with Otari** (OAuth PKCE — zero app registration required; your site origin acts as client ID with visitor-controlled spending cap), or paste an `otk_...` key (EU-region keys automatically route to `https://eu.api.otari.ai/api/v1` to avoid HTTP 421). Default model: `alibaba/qwen3.8-flash`.
3. After testing on `localhost` / `127.0.0.1`, select **Delete setup** under Advanced settings and close the tab so the loopback cookie is cleared.

### Claude Code + Mozilla Otari CLI
```bash
brew install mozilla-ai/tap/otari
otari setup
claude mcp add --scope user --transport http opportunity-node http://127.0.0.1:18201/mcp
otari claude
```

### Mozilla Otari Workspace MCP Control Plane
In `https://otari.ai/dashboard` → **Workspace** → **MCP servers** → **Add MCP server**:
- **Name:** `opportunity-node`
- **URL:** `https://<your-deployed-host>/mcp`
- **Sign-in mode:** `Shared account` (leave token blank — public read is `auth: none`)
- **Availability:** `Every request` (ensure workspace API key includes the `mcp:execute` scope)

---

## 4. Linked Open Agentic Websites & Companion `StudentCalendarPeer` Node

`OpportunityNode` ships with a full companion second-origin Open Agentic Website (`peer_calendar_node/` — **`StudentCalendarPeer Privacy Vault`**, also co-bundled at `./peer/index.html` for 24/7 static GitHub Pages demoing!) and links to three peer agent networks after showing an explicit visitor **Consent Card** (displaying the partner label, host, and first 140 characters of the request; **Always allow** covers that host only until the tab reloads):
- **StudentCalendarPeer Privacy Vault** (`https://canadaofbin-netizen.github.io/opportunity-node/peer/student_calendar_peer` · dynamically adapted to any host/repo slug via `AssistantMount.adaptCoHostedPeer()` at `./peer/index.html`): Companion academic calendar & `sly_data` privacy vault sharing ONLY coarse `check_window_availability(start_date, end_date, required_hours)` (with live same-origin `localStorage` synchronization into `bridge/action-bridge.html` and exact active-day overlap proration) and anonymous degree/country tier while sealing `visa_document_ref`, `exact_cumulative_gpa`, and `private_calendar_notes` in runtime-enforced, deny-by-default browser-local `sly_data`. Verified via `check_partner.mjs` (`exit=0`), `wwaw_runtime.test.mjs` (`6/6`), and live `engine.resolveRemote()`.
- **Agent Atlas** (`https://agent-atlas-phi.vercel.app/agent_atlas`): Open Agentic Web directory and spec conformance checker.
- **Spare Hours** (`https://spare-hours-agent.vercel.app/spare_hours`): Weekly free-hours effort calculator.

Requests sent to peer networks never include names, emails, phone numbers, or `sly_data` (`to_downstream.sly_data: false`), and partner networks execute in the visitor's browser on the caller's active router and step budget.

Conversely, **any external Open Agentic Website can call `OpportunityNode`** (`https://<host>/opportunity_node`): `bridge/bridge-actions.js` shares 5 public read-only actions (`get_radar_state`, `search_opportunities`, `check_eligibility`, `plan_parallel_schedule`, `verify_opportunity_freshness`) with `callerOrigins: ["*"]`.

---

## 5. Automated Verification Suite

```bash
cd app
PYTHONPATH=. pytest -v tests/test_backend_and_mcp.py   # 11/11 FastAPI, MCP JSON-RPC, /ask, Otari tests
npx vitest run                                         # 6/6 Static GitHub Pages TypeScript MCP & solver tests
npm run test:wwaw                                      # 6/6 Neuro SAN runtime, sly_data firewall, localStorage action-bridge & resolveRemote tests
npm run check:network                                  # Official Cognizant build_network.mjs --check validator
```

---

## 6. Repository File Layout (`app/`)

```text
app/
  backend/
    dataset.py                 # 45 verified, zero-PII 2026-2027 opportunities + SHA-256 digests
    engine.py                  # Search, eligibility, collision solver, freshness, /ask, .well-known builders
    mcp_server.py              # Streamable HTTP / JSON-RPC 2.0 MCP 2025-06-18 server
    otari_adapter.py           # Mozilla Otari US/EU gateway client, max_tokens guard & MCP snippets
    server.py                  # FastAPI server + WWAW MVP 0.3 CORS & sandbox-worker CSP middleware
  public/
    .well-known/               # agent.json, agent-card.json, nsdeploy.json, nsdeploy-agent.json
    api/opportunities.json     # Static JSON catalog for GitHub Pages
    bridge/                    # action-bridge.html, agent-manifest.json, bridge-actions.js
    runtime/                   # Official Worldwide Agentic Web browser runtime (unmodified)
    agent-manifest.json        # WWAW MVP 0.3 site manifest (Otari default router)
    opportunity_node.hocon     # 2-agent Neuro SAN network source of truth
    opportunity_node.network.json # Resolved portable agent network JSON
    links.json                 # Peer-network link bindings
    llms.txt & llms-full.txt   # Agentic documentation & full 45-record markdown corpus
    site-core.js               # Pure JS shared state & deterministic rule engine
    site-actions.js            # Local website_* actions (read, write, irreversible + sly_data)
    site.js & chat-follow.js   # Browser runtime mount, consent focus & confirmation dialog
    _headers & .nojekyll       # Static hosting CORS, CSP & GitHub Pages dotfile support
  src/
    clientEngine.ts            # TypeScript client-side MCP JSON-RPC 2.0 & Otari engine
    clientEngine.test.ts       # Vitest test suite
    main.ts & styles.css       # Dual-Mode Human + Agent Web UI
  scripts/
    generate_static_artifacts.py # Synchronizes Python dataset -> public/ & src/generated/
  tests/
    test_backend_and_mcp.py    # Pytest suite
    wwaw_runtime.test.mjs      # Node 22 Open Agentic Web runtime & bridge suite
```
