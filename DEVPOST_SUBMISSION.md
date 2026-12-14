# Devpost Submission Package — `OpportunityNode`

**Hackathon:** The Open Agentic Web Challenge (Cognizant AI Lab × MIT Media Lab NANDA × Mozilla.ai × AWS)  
**Tagline (<= 140 chars):** Open Agentic Web & MCP radar where students and AI agents discover, eligibility-check, and parallel-schedule 45+ verified hackathons & grants.
- **Live 24/7 Agentic Website (`Try it out`):** https://canadaofbin-netizen.github.io/opportunity-node/
- **Live Companion Peer Node (`StudentCalendarPeer`):** https://canadaofbin-netizen.github.io/opportunity-node/peer/index.html
- **Live Published `agent-manifest.json` & `/.well-known/agent.json`:** https://canadaofbin-netizen.github.io/opportunity-node/agent-manifest.json · https://canadaofbin-netizen.github.io/opportunity-node/.well-known/agent.json
- **Public GitHub Repository:** https://github.com/canadaofbin-netizen/opportunity-node
- **Built With:** `open-agentic-web`, `neuro-san`, `hocon`, `mozilla-otari`, `mcp`, `a2a`, `typescript`, `vite`, `python`, `fastapi`, `pydantic`, `github-pages`

---

## 1. Project Story

### Inspiration
Every term, ambitious university students face an ironic bottleneck: hundreds of thousands of dollars in AI hackathons, undergraduate research placements, open-source fellowships, and free LLM/GPU credits exist across London, the UK, and Global Online — yet discovering whether you actually qualify and fitting them around exams or travel without catastrophic 72-hour deadline collisions requires hours of manual tab-juggling. Meanwhile, personal AI agents trying to help students hit JavaScript SPA walls, login gates, and ambiguous eligibility prose.

When Cognizant AI Lab, MIT Media Lab NANDA, Mozilla.ai, and AWS launched **The Open Agentic Web Challenge**, we saw the exact architectural missing link: what if an opportunity radar wasn't just a webpage for human eyes, and wasn't just a backend API, but a **true dual-mode Open Agentic Website** that executes portable multi-agent graphs in the visitor's browser, links across origins with consent cards, and speaks MCP, A2A, and `/llms.txt` natively?

### What It Does
**`OpportunityNode`** is a public, zero-PII Open Agentic Web hub curating **45 verified 2026–2027 global, UK/London, and university opportunities** ($1.9M+ combined prize & grant pool):
1. **Human + Agent Dual-Mode Radar:** Filter across UK/London (`IC Hack 27`, `HackLondon`, `Harvard HSIL London Hub`, `UCL MedTech`, `Alan Turing Institute`, `Wellcome`), Global Online (`Open Agentic Web`, `NFL Big Data Bowl`, `Cloud9 × JetBrains`, `PICO Space`, `GSoC`, `LFX`), BCI/Neurotech (`BR41N.IO`, `NeuroTechX`, `Allen Institute`), and **Free API/Cloud Credit** tracks.
2. **Live Agent Handshake & MCP Playground:** Judges can click one button in the browser to watch an external agent discover `/.well-known/agent.json`, negotiate MCP `2025-06-18`, run deterministic student eligibility checks, solve 72-hour deadline collisions (`plan_parallel_schedule`), and inspect the raw JSON-RPC 2.0 wire trace side-by-side.
3. **In-Browser Neuro SAN Multi-Agent Network (`WWAW MVP Profile 0.3`):** Runs `opportunity_concierge` + `sprint_commitment_desk` directly in the browser tab using **Mozilla Otari** (`Connect with Otari` OAuth PKCE or BYOK `alibaba/qwen3.8-flash`), enforces deny-by-default `sly_data` isolation, gates irreversible commitments behind a confirmation dialog with `expectedVersion` optimistic concurrency, and calls peer Open Agentic Websites (**Agent Atlas** & **Spare Hours**) only after an explicit visitor **Consent Card**.
4. **24/7 Serverless GitHub Pages + Live FastAPI `/mcp` Hybrid:** Works 24/7 as a pure static site on GitHub Pages (client-side MCP JSON-RPC engine + static `.well-known/agent.json`, `/llms.txt`, `/agent-manifest.json`, `/bridge/action-bridge.html`) AND runs a live FastAPI Streamable HTTP `/mcp` + `/ask` backend over HTTPS.

---

## 2. System Architecture

```mermaid
flowchart LR
    subgraph VisitorBrowser["Visitor Browser (Zero Host LLM Cost)"]
        UI["Dual-Mode Radar, Planner & MCP Playground"]
        RT["WWAW MVP 0.3 Runtime (#agent-app)"]
        Core["Shared Deterministic Core (site-core.js)"]
        Bridge["Cross-Origin Action Bridge (bridge-actions.js)"]
        UI <--> Core
        RT <-->|"website_* tools + sly_data guard"| Core
        Bridge -->|"5 public reads (callerOrigins: *)"| Core
    end

    subgraph PluggableInference["Visitor-Selected LLM Router"]
        Otari["Mozilla Otari Gateway (US / EU + OAuth PKCE)"]
        OR["OpenRouter / BYOK OpenAI-Compatible"]
    end

    subgraph ExternalAgents["External Autonomous Agents & Peers"]
        Peers["Peer Agent Sites (Agent Atlas, Spare Hours)"]
        CodingAgents["Claude Code / Cursor / Hermes / LangGraph"]
    end

    subgraph PublicEndpoints["Live FastAPI & Static GitHub Pages Surface"]
        WK["/.well-known/agent.json & agent-card.json"]
        LLMS["/llms.txt, /llms-full.txt & GET /ask"]
        MCP["Streamable HTTP / JSON-RPC 2.0 POST /mcp"]
    end

    RT -->|"BYOK / PKCE"| Otari
    RT -.->|"Optional"| OR
    RT <-->|"140-char Consent Card"| Peers
    Peers -->|"Hidden iframe read"| Bridge
    CodingAgents -->|"Discover"| WK
    CodingAgents -->|"Query + Citations"| LLMS
    CodingAgents <-->|"tools/call"| MCP
```

---

## 3. Mozilla Otari + MCP 30-Second Judge Testing Guide

### Option A — Zero-Key Instant Verification (0 Seconds)
1. Open the OpportunityNode public URL.
2. Click **Tab 2: Live Agent Handshake & MCP Playground** → click **▶ Simulate 6-Step Autonomous Agent Handshake**.
3. Click any of the 6 completed step cards to inspect the exact `/.well-known/agent.json`, `MCP initialize`, `check_eligibility`, `plan_parallel_schedule` collision cluster alert, and `/ask` SHA-256 JSON citations. Toggle between **Live HTTP `/mcp`** and **⚡ Static GitHub Pages Mode** in the top bar!

### Option B — Browser Multi-Agent Chat via Mozilla Otari (15 Seconds)
1. Scroll to **Ask OpportunityNode In-Browser Multi-Agent Network** (`#agent-app`).
2. Expand **⚙ AI model settings** and click **Connect with Otari** (completes PKCE OAuth with `otari.ai` using the page origin as client ID and a visitor-chosen spending cap), or paste an `otk_...` key (`alibaba/qwen3.8-flash` auto-fills; EU-region keys auto-select `https://eu.api.otari.ai/api/v1`).
3. Try:
   - *"Which online AI agent hackathons in January 2027 offer free LLM or cloud credits?"*
   - *"Lock my sprint commitment under builder label DavosBuilder27 at 24 hours per week."* (Triggers delegation to `sprint_commitment_desk` + human confirmation dialog + private `sly_data` token!)
   - *"Can you ask Spare Hours whether a 28-hour hackathon fits 12 free hours per week?"* (Triggers the 140-character outbound **Consent Card**!)

### Option C — Connect Claude Code or Mozilla Otari Workspace via `/mcp` (30 Seconds)
```bash
claude mcp add --scope user --transport http opportunity-node http://127.0.0.1:18201/mcp
otari claude
```
Or test directly with `curl`:
```bash
curl -s http://127.0.0.1:18201/mcp -H "Content-Type: application/json" -d '{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "plan_parallel_schedule",
    "arguments": {
      "opportunity_ids": ["nfl-big-data-bowl-2027", "open-agentic-web-2027", "cloud9-jetbrains-2027"],
      "blackout_dates": ["2026-12-16..2026-12-23"],
      "weekly_hours": 28
    }
  }
}' | jq .
```

---

## 4. 2-Minute Demo Video Script

- **0:00 – 0:20 | The Problem & Vision:**
  - *Visual:* Split screen showing 12 chaotic hackathon tabs vs `OpportunityNode`'s clean dark-navy & electric-blue observatory header (`WWAW MVP 0.3`, `MCP 2025-06-18`, `Mozilla Otari Ready`).
  - *Narration:* "Students and indie builders lose hundreds of thousands of dollars in hackathons, fellowships, and API credits because discovery is fragmented across closed portals—and personal AI agents hit SPA walls and deadline collisions. Meet OpportunityNode: a dual-mode Open Agentic Website built for both human students and autonomous agents."
- **0:20 – 0:45 | Human Radar + Deterministic Eligibility & Collision Solver:**
  - *Visual:* Click filter chips (`🇬🇧 UK & London`, `🧠 BCI & Health`, `🎁 Free API Credits`), shortlist 3 January tracks, switch to **Tab 3 (Eligibility & Parallel Sprint Planner)**, show `ELIGIBLE (100%)` vs `CONDITIONAL` cohort warning and the `ELEVATED_COLLISION_CLUSTER` 3-phase staggered timeline avoiding a winter blackout window.
  - *Narration:* "Every one of the 45 verified 2026–2027 records carries SHA-256 provenance, bot-gate advisories, and deterministic eligibility rules evaluated locally in your browser with zero PII leakage."
- **0:45 – 1:15 | Live External Agent Handshake & MCP JSON-RPC Trace:**
  - *Visual:* Open **Tab 2 (Live Agent Handshake & MCP Playground)**, click **▶ Simulate 6-Step Autonomous Agent Handshake**, inspect the side-by-side raw JSON-RPC 2.0 request/response for `plan_parallel_schedule` and `GET /ask`, then toggle **⚡ Static GitHub Pages Mode**.
  - *Narration:* "Any MCP, NANDA, or A2A agent discovers `/.well-known/agent.json` and `/llms.txt` with zero auth, calls our Streamable HTTP `/mcp` tools, or runs against our serverless GitHub Pages static engine 24/7."
- **1:15 – 1:45 | In-Browser Neuro SAN Multi-Agent Network + Mozilla Otari + Peer Consent:**
  - *Visual:* Open **Tab 4 (Mozilla Otari & 30s Connect)** showing one-command `otari claude` & `langchain-otari` snippets, then scroll to `#agent-app`, show **Connect with Otari**, trigger the **Consent Card** to peer site `Spare Hours`, and confirm the **Lock Sprint Commitment** dialog showing the `Private to you` `sly_data` token.
  - *Narration:* "Powered by the Worldwide Agentic Web MVP 0.3 browser runtime and Mozilla Otari, our two-agent Neuro SAN graph runs 100% on the visitor's key, enforces deny-by-default `sly_data`, requires human confirmation before irreversible writes, and composes across peer agent websites after explicit consent."
- **1:45 – 2:00 | Closing:**
  - *Visual:* Terminal showing `pytest` (11/11), `vitest` (6/6), `node --test` (4/4), `build_network.mjs --check`, and `check_partner.mjs` all green.
  - *Narration:* "Open standards, user-owned inference, cryptographic provenance, and real student utility. This is OpportunityNode on the Open Agentic Web."
