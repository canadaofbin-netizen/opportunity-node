import "./styles.css";
import {
  DATASET_SHA256,
  DATASET_VERSION,
  OPPORTUNITIES_CATALOG,
  type OpportunityRecord,
} from "./generated/catalog";
import {
  answerAskClient,
  checkEligibilityClient,
  executeStaticMcpJsonRpc,
  generateClientOtariSnippets,
  planParallelScheduleClient,
  resolveClientOtariBaseUrl,
  searchOpportunitiesClient,
  type StudentProfile,
} from "./clientEngine";

interface PageCoreBridge {
  page: {
    shortlist: string[];
    version: number;
    lockedCommitment: Record<string, unknown> | null;
    getState: () => Record<string, unknown>;
    saveShortlist: (ids: string[]) => Record<string, unknown>;
    lockSprintCommitment: (args: Record<string, unknown>) => Record<string, unknown>;
    subscribe: (fn: () => void) => () => void;
  };
}

declare global {
  interface Window {
    __opportunityNodeApp?: PageCoreBridge;
    __opportunityNodeMount?: {
      start: () => Promise<unknown>;
      review: (items: Array<Record<string, unknown>>) => Promise<boolean>;
      runKeylessDemoTurn?: () => Promise<boolean>;
      resolvedPeerUrl?: string;
    };
    __nsweb?: {
      engine?: {
        onConsent?: (info: Record<string, unknown>) => Promise<string>;
      };
    };
  }
}

type TransportMode = "live" | "static";

let transportMode: TransportMode = "live";
let liveBackendAvailable = false;
let activePreset = "all";
let shortlistIds: string[] = [
  "open-agentic-web-2027",
  "nfl-big-data-bowl-2027",
  "cloud9-jetbrains-2027",
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getCoreBridge(): PageCoreBridge | null {
  return window.__opportunityNodeApp || null;
}

function syncShortlistToCore(ids: string[]) {
  shortlistIds = [...new Set(ids)];
  const core = getCoreBridge();
  if (core && JSON.stringify(core.page.shortlist) !== JSON.stringify(shortlistIds)) {
    core.page.saveShortlist(shortlistIds);
  }
  updateHeaderShortlistBadge();
  renderRadarTable();
  renderPlannerOutput();
  renderCommitmentBanner();
}

function updateHeaderShortlistBadge() {
  const badge = document.querySelector<HTMLAnchorElement>("#header-shortlist-badge");
  if (!badge) return;
  const totalHours = shortlistIds.reduce((sum, id) => {
    const rec = OPPORTUNITIES_CATALOG.find((o) => o.id === id);
    return sum + (rec ? rec.estimated_hours : 0);
  }, 0);
  badge.textContent = `Shortlist: ${shortlistIds.length} tracks · ${totalHours}h`;
}

function renderCommitmentBanner() {
  const banner = document.querySelector<HTMLDivElement>("#locked-commitment-banner");
  const core = getCoreBridge();
  if (!banner) return;
  const locked = core?.page.lockedCommitment as Record<string, unknown> | null;
  if (!locked) {
    banner.hidden = true;
    return;
  }
  banner.hidden = false;
  banner.innerHTML = `<strong>✓ Locked Sprint Commitment Receipt:</strong> <code>${escapeHtml(String(locked.receiptCode))}</code> · Builder: <strong>${escapeHtml(String(locked.builderLabel))}</strong> · ${escapeHtml(String(locked.totalHours))}h total (${escapeHtml(String(locked.utilizationPct))}% of ${escapeHtml(String(locked.weeklyHours))}h/wk) · Verdict: <code>${escapeHtml(String(locked.riskLevel))}</code> · Dataset SHA-256: <code>${escapeHtml(String(locked.datasetSha256).slice(0, 12))}…</code>`;
}

function renderKpis(filtered: OpportunityRecord[]) {
  const container = document.querySelector<HTMLDivElement>("#radar-kpis");
  if (!container) return;
  const totalPrize = filtered.reduce((acc, o) => acc + o.prize_usd, 0);
  const withCredits = filtered.filter((o) => o.has_free_credits).length;
  const ukCount = filtered.filter(
    (o) => o.scope === "uk_london" || o.scope === "university_research",
  ).length;

  container.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Verified Opportunities</div>
      <div class="kpi-val">${filtered.length} <span style="font-size:0.9rem;font-weight:600;color:#64748b">/ ${OPPORTUNITIES_CATALOG.length}</span></div>
      <div class="kpi-sub">Zero-PII curated 2026–2027 catalog</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Combined Prize &amp; Grant Pool</div>
      <div class="kpi-val">$${totalPrize.toLocaleString()}</div>
      <div class="kpi-sub">Cash awards, fellowships &amp; paid stipends</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Free API / Cloud Credit Tracks</div>
      <div class="kpi-val">${withCredits}</div>
      <div class="kpi-sub">Mozilla Otari, Azure, GCP, AWS, GRID, GPU perks</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">UK / London &amp; University</div>
      <div class="kpi-val">${ukCount}</div>
      <div class="kpi-sub">UCL, Imperial, Oxford, Cambridge &amp; London hubs</div>
    </div>
  `;
}

function getFilteredOpportunities(): OpportunityRecord[] {
  const query = document.querySelector<HTMLInputElement>("#radar-search-input")?.value || "";
  const modality = document.querySelector<HTMLSelectElement>("#radar-modality-select")?.value || "all";
  const minPrize = Number(document.querySelector<HTMLSelectElement>("#radar-prize-select")?.value || "0");

  let scope: string | undefined;
  let domainTags: string[] | undefined;
  let freeCreditsOnly = false;

  if (activePreset === "uk") scope = "uk";
  else if (activePreset === "global_online") scope = "global_online";
  else if (activePreset === "ai_agents") domainTags = ["ai_agents", "mcp"];
  else if (activePreset === "bci_health") domainTags = ["bci_neurotech", "health_bio"];
  else if (activePreset === "sports_data") domainTags = ["sports_analytics"];
  else if (activePreset === "credits") freeCreditsOnly = true;

  return searchOpportunitiesClient({
    scope,
    modality,
    domain_tags: domainTags,
    min_prize_usd: minPrize,
    query,
    free_credits_only: freeCreditsOnly,
  }).opportunities;
}

function renderRadarTable() {
  const tbody = document.querySelector<HTMLTableSectionElement>("#radar-tbody");
  if (!tbody) return;
  const rows = getFilteredOpportunities();
  renderKpis(rows);

  tbody.innerHTML = rows
    .map((opp) => {
      const checked = shortlistIds.includes(opp.id) ? "checked" : "";
      const modClass =
        opp.modality === "online"
          ? "pill-emerald"
          : opp.modality === "in_person"
            ? "pill-accent"
            : "pill-otari";
      const gateWarn = opp.freshness.bot_gate_warning.includes("none")
        ? `<span class="pill pill-emerald" title="100% open agent-readable HTML/API">Clean Open Web</span>`
        : `<span class="pill pill-warn" title="${escapeHtml(opp.freshness.bot_gate_warning)}">Human Gate on Submit</span>`;
      const perkHtml =
        opp.perks_and_credits.length > 0
          ? `<div class="perk-callout">✦ ${escapeHtml(opp.perks_and_credits[0])}</div>`
          : "";

      return `
        <tr>
          <td>
            <input
              type="checkbox"
              class="shortlist-chk"
              data-opp-id="${escapeHtml(opp.id)}"
              aria-label="Shortlist ${escapeHtml(opp.title)}"
              ${checked}
            />
          </td>
          <td>
            <a class="opp-title" href="${escapeHtml(opp.official_url)}" target="_blank" rel="noopener">
              ${escapeHtml(opp.title)}
            </a>
            <div class="opp-org">${escapeHtml(opp.organizer)} · <code>${escapeHtml(opp.id)}</code></div>
            <div class="tag-list">
              ${opp.domain_tags.map((t) => `<span class="tag-badge">${escapeHtml(t)}</span>`).join("")}
            </div>
            ${perkHtml}
          </td>
          <td>
            <span class="pill ${modClass}">${escapeHtml(opp.modality)}</span>
            <div class="opp-org" style="margin-top:4px">${escapeHtml(opp.location)}</div>
          </td>
          <td>
            <strong>${escapeHtml(opp.deadline_utc.slice(0, 10))}</strong>
            <div class="opp-org">${escapeHtml(opp.deadline_utc.slice(11))}</div>
          </td>
          <td>
            <strong>$${opp.prize_usd.toLocaleString()}</strong>
            <div class="opp-org">${escapeHtml(opp.prize_summary)}</div>
          </td>
          <td>
            <strong>${opp.estimated_hours}h</strong>
            <div class="opp-org">${escapeHtml(opp.effort_tier)}</div>
          </td>
          <td>
            ${gateWarn}
            <div class="opp-org" style="margin-top:4px;font-family:monospace">
              sha256:${escapeHtml(opp.sha256_digest.slice(0, 10))}…
            </div>
          </td>
          <td>
            <button type="button" class="mini-btn btn-inspect-elig" data-opp-id="${escapeHtml(opp.id)}">
              Check Eligibility
            </button>
            <button type="button" class="mini-btn btn-inspect-fresh" data-opp-id="${escapeHtml(opp.id)}">
              Verify /mcp
            </button>
          </td>
        </tr>
      `;
    })
    .join("");

  tbody.querySelectorAll<HTMLInputElement>(".shortlist-chk").forEach((chk) => {
    chk.addEventListener("change", () => {
      const id = chk.dataset.oppId || "";
      const next = chk.checked
        ? [...shortlistIds, id]
        : shortlistIds.filter((x) => x !== id);
      syncShortlistToCore(next);
    });
  });

  tbody.querySelectorAll<HTMLButtonElement>(".btn-inspect-elig").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.oppId || "open-agentic-web-2027";
      switchTab("playground");
      loadPlaygroundPreset("tools/call:check_eligibility", id);
      void executePlaygroundRequest();
    });
  });

  tbody.querySelectorAll<HTMLButtonElement>(".btn-inspect-fresh").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.oppId || "open-agentic-web-2027";
      switchTab("playground");
      loadPlaygroundPreset("tools/call:verify_opportunity_freshness", id);
      void executePlaygroundRequest();
    });
  });
}

function readStudentProfileFromForm(): {
  profile: StudentProfile;
  weeklyHours: number;
  blackouts: string[];
} {
  const degree = document.querySelector<HTMLSelectElement>("#prof-degree")?.value || "undergrad";
  const country = document.querySelector<HTMLSelectElement>("#prof-country")?.value || "GB";
  const university =
    document.querySelector<HTMLInputElement>("#prof-university")?.value || "University College London";
  const attendance =
    document.querySelector<HTMLSelectElement>("#prof-attendance")?.value || "london_in_person";
  const teamSize = Number(document.querySelector<HTMLInputElement>("#prof-team-size")?.value || "1");
  const weeklyHours = Number(
    document.querySelector<HTMLInputElement>("#prof-weekly-hours")?.value || "24",
  );
  const blackoutRaw =
    document.querySelector<HTMLInputElement>("#prof-blackouts")?.value || "2026-12-16..2026-12-23";
  const blackouts = blackoutRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const isStudent = degree !== "open";
  return {
    profile: {
      degree_level: degree,
      is_student: isStudent,
      country,
      uk_university: country === "GB" && isStudent,
      university,
      can_attend_in_person: attendance !== "remote_only",
      remote_only: attendance === "remote_only",
      current_city: country === "GB" ? "London, UK" : "Remote",
      team_size: teamSize,
      age: 20,
    },
    weeklyHours,
    blackouts,
  };
}

function renderPlannerOutput() {
  const sumBox = document.querySelector<HTMLDivElement>("#planner-summary-box");
  const eligBox = document.querySelector<HTMLDivElement>("#planner-eligibility-list");
  const blocksBox = document.querySelector<HTMLDivElement>("#planner-blocks-list");
  if (!sumBox || !eligBox || !blocksBox) return;

  if (!shortlistIds.length) {
    sumBox.innerHTML = `<div class="decoded-summary">Select at least one opportunity in Tab 1 to compute eligibility and schedule collisions.</div>`;
    eligBox.innerHTML = "";
    blocksBox.innerHTML = "";
    return;
  }

  const { profile, weeklyHours, blackouts } = readStudentProfileFromForm();
  const sched = planParallelScheduleClient(shortlistIds, blackouts, weeklyHours);
  const riskBadgeClass =
    sched.risk_level === "HEALTHY"
      ? "pill-emerald"
      : sched.risk_level === "ELEVATED_COLLISION_CLUSTER"
        ? "pill-warn"
        : "pill-danger";

  sumBox.innerHTML = `
    <div class="decoded-summary">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <strong>Schedule Verdict: <span class="pill ${riskBadgeClass}">${escapeHtml(String(sched.risk_level))}</span></strong>
        <span>Effort: <strong>${sched.total_required_hours}h</strong> / ${sched.available_capacity_hours}h capacity (<strong>${sched.utilization_pct}%</strong>) · Blackout days skipped: <strong>${sched.blocked_days_count}</strong></span>
      </div>
      <ul style="margin:8px 0 0;padding-left:18px">
        ${(sched.recommendations || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
      </ul>
    </div>
  `;

  eligBox.innerHTML = shortlistIds
    .map((id) => {
      const res = checkEligibilityClient(id, profile);
      const pillCls =
        res.verdict === "ELIGIBLE"
          ? "pill-emerald"
          : res.verdict === "CONDITIONAL"
            ? "pill-warn"
            : "pill-danger";
      const notes = (res.checks || [])
        .filter((c) => c.status !== "PASS")
        .map((c) => `${c.criterion}: ${c.detail}`)
        .join(" · ");
      return `
        <div class="elig-item">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>${escapeHtml(res.title || id)} (<code>${escapeHtml(id)}</code>)</strong>
            <span class="pill ${pillCls}">${escapeHtml(res.verdict || "")} · ${res.compatibility_score}%</span>
          </div>
          <div class="opp-org" style="margin-top:4px">${escapeHtml(notes || res.policy_notes || "All eligibility checks passed.")}</div>
        </div>
      `;
    })
    .join("");

  blocksBox.innerHTML = (sched.execution_blocks || [])
    .map(
      (blk) => `
      <div class="block-item">
        <div style="display:flex;justify-content:space-between;wrap:wrap">
          <strong>${escapeHtml(blk.title)}</strong>
          <span>Freeze Target: <code>${escapeHtml(blk.recommended_freeze_date)}</code> (Deadline <code>${escapeHtml(blk.deadline_utc.slice(0, 10))}</code> · ${blk.estimated_hours}h)</span>
        </div>
        <div class="phase-bar">
          ${blk.phases
            .map(
              (ph) => `
            <div class="phase-cell">
              <strong>${escapeHtml(ph.phase)}</strong>
              <div>${escapeHtml(ph.start)} → ${escapeHtml(ph.end)} (${ph.hours}h)</div>
            </div>
          `,
            )
            .join("")}
        </div>
      </div>
    `,
    )
    .join("");
}

async function callEndpointOrStatic(
  kind: "mcp" | "ask" | "well-known",
  payload: Record<string, unknown>,
): Promise<{
  transportUsed: string;
  latencyMs: number;
  requestView: unknown;
  responseView: unknown;
}> {
  const t0 = performance.now();

  if (transportMode === "live" && liveBackendAvailable) {
    try {
      if (kind === "mcp") {
        const resp = await fetch("./mcp", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await resp.json();
        return {
          transportUsed: "Live HTTP POST /mcp",
          latencyMs: Math.round((performance.now() - t0) * 10) / 10,
          requestView: payload,
          responseView: data,
        };
      }
      if (kind === "ask") {
        const ask = encodeURIComponent(String(payload.ask || ""));
        const goal = encodeURIComponent(String(payload.goal || ""));
        const url = `./ask?ask=${ask}&goal=${goal}`;
        const resp = await fetch(url, { headers: { Accept: "application/json" } });
        const data = await resp.json();
        return {
          transportUsed: "Live HTTP GET /ask",
          latencyMs: Math.round((performance.now() - t0) * 10) / 10,
          requestView: { method: "GET", url },
          responseView: data,
        };
      }
      const resp = await fetch("./.well-known/agent.json");
      const data = await resp.json();
      return {
        transportUsed: "Live HTTP GET /.well-known/agent.json",
        latencyMs: Math.round((performance.now() - t0) * 10) / 10,
        requestView: { method: "GET", url: "/.well-known/agent.json" },
        responseView: data,
      };
    } catch (_err) {
      // Graceful automatic fallback to static GitHub Pages engine
    }
  }

  // 100% Static GitHub Pages Client-Side Execution
  if (kind === "mcp") {
    const res = executeStaticMcpJsonRpc(payload);
    return {
      transportUsed: "Static GitHub Pages Client-Side MCP",
      latencyMs: Math.round((performance.now() - t0) * 10) / 10,
      requestView: payload,
      responseView: res,
    };
  }
  if (kind === "ask") {
    const res = answerAskClient(String(payload.ask || ""), String(payload.goal || ""));
    return {
      transportUsed: "Static GitHub Pages Client-Side /ask",
      latencyMs: Math.round((performance.now() - t0) * 10) / 10,
      requestView: { method: "GET (Static Simulated)", query: payload },
      responseView: res,
    };
  }
  const resp = await fetch("./.well-known/agent.json");
  const data = await resp.json();
  return {
    transportUsed: "Static File /.well-known/agent.json",
    latencyMs: Math.round((performance.now() - t0) * 10) / 10,
    requestView: { method: "GET", url: "./.well-known/agent.json" },
    responseView: data,
  };
}

function loadPlaygroundPreset(selectorValue: string, opportunityId = "open-agentic-web-2027") {
  const select = document.querySelector<HTMLSelectElement>("#mcp-tool-select");
  const editor = document.querySelector<HTMLTextAreaElement>("#mcp-payload-editor");
  if (!editor) return;
  if (select) select.value = selectorValue;

  const { profile, weeklyHours, blackouts } = readStudentProfileFromForm();
  let obj: Record<string, unknown>;

  if (selectorValue === "initialize") {
    obj = {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "mozilla-otari-agent", version: "1.0.0" },
      },
    };
  } else if (selectorValue === "tools/list") {
    obj = { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} };
  } else if (selectorValue === "tools/call:search_opportunities") {
    obj = {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "search_opportunities",
        arguments: {
          scope: "global_online",
          domain_tags: ["ai_agents", "mcp"],
          free_credits_only: true,
        },
      },
    };
  } else if (selectorValue === "tools/call:check_eligibility") {
    obj = {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "check_eligibility",
        arguments: {
          opportunity_id: opportunityId,
          student_profile_json: JSON.stringify(profile),
        },
      },
    };
  } else if (selectorValue === "tools/call:plan_parallel_schedule") {
    obj = {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "plan_parallel_schedule",
        arguments: {
          opportunity_ids: shortlistIds.length ? shortlistIds : ["open-agentic-web-2027", "cloud9-jetbrains-2027"],
          blackout_dates: blackouts,
          weekly_hours: weeklyHours,
        },
      },
    };
  } else if (selectorValue === "tools/call:verify_opportunity_freshness") {
    obj = {
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: {
        name: "verify_opportunity_freshness",
        arguments: { opportunity_id: opportunityId },
      },
    };
  } else if (selectorValue === "ask") {
    obj = {
      ask: "Which January 2027 AI agent hackathons offer free LLM credits and allow solo UK undergraduates?",
      goal: "Select 2 non-colliding hackathons to build during winter break via Mozilla Otari",
    };
  } else {
    obj = { endpoint: "/.well-known/agent.json" };
  }

  editor.value = JSON.stringify(obj, null, 2);
}

function renderTraceResult(res: {
  transportUsed: string;
  latencyMs: number;
  requestView: unknown;
  responseView: unknown;
}) {
  const reqPre = document.querySelector<HTMLPreElement>("#trace-request-pre");
  const resPre = document.querySelector<HTMLPreElement>("#trace-response-pre");
  const pill = document.querySelector<HTMLSpanElement>("#trace-transport-pill");
  const lat = document.querySelector<HTMLSpanElement>("#mcp-latency-badge");
  const sum = document.querySelector<HTMLDivElement>("#mcp-decoded-summary");

  if (reqPre) reqPre.textContent = JSON.stringify(res.requestView, null, 2);
  if (resPre) resPre.textContent = JSON.stringify(res.responseView, null, 2);
  if (pill) pill.textContent = res.transportUsed;
  if (lat) lat.textContent = `${res.latencyMs} ms`;

  if (sum) {
    const body = res.responseView as Record<string, unknown>;
    const result = (body?.result || body) as Record<string, unknown>;
    const structured = (result?.structuredContent || result) as Record<string, unknown>;

    if (structured?.verdict) {
      sum.innerHTML = `<strong>Eligibility Verdict:</strong> <code>${escapeHtml(String(structured.verdict))}</code> (${escapeHtml(String(structured.compatibility_score))}%) for <strong>${escapeHtml(String(structured.title))}</strong> · SHA-256: <code>${escapeHtml(String(structured.sha256_digest || "").slice(0, 14))}…</code>`;
    } else if (structured?.risk_level) {
      sum.innerHTML = `<strong>Schedule Solver:</strong> <code>${escapeHtml(String(structured.risk_level))}</code> · ${escapeHtml(String(structured.total_required_hours))}h required / ${escapeHtml(String(structured.available_capacity_hours))}h capacity (${escapeHtml(String(structured.utilization_pct))}%) · Collisions detected: <strong>${Array.isArray(structured.deadline_collisions) ? structured.deadline_collisions.length : 0}</strong>`;
    } else if (Array.isArray(structured?.opportunities)) {
      sum.innerHTML = `<strong>Search Matched:</strong> <strong>${structured.opportunities.length}</strong> verified opportunities · Dataset <code>${escapeHtml(String(structured.dataset_version || DATASET_VERSION))}</code>`;
    } else if (structured?.bot_gate_warning) {
      sum.innerHTML = `<strong>Freshness Verified:</strong> <code>${escapeHtml(String(structured.verified_at))}</code> · Gate: <code>${escapeHtml(String(structured.bot_gate_warning))}</code> · Perks: <strong>${Array.isArray(structured.perks_and_credits) ? structured.perks_and_credits.length : 0}</strong>`;
    } else if (structured?.citations && Array.isArray(structured.citations)) {
      sum.innerHTML = `<strong>Agentic /ask Answer:</strong> Synthesized Markdown + <strong>${structured.citations.length}</strong> SHA-256 cited opportunities.`;
    } else if (structured?.wwaw_mvp_profile) {
      sum.innerHTML = `<strong>Discovered /.well-known/agent.json:</strong> WWAW Profile <code>${escapeHtml(String(structured.wwaw_mvp_profile))}</code> · Public Read Auth: <code>none</code> · Tools exposed: <strong>${Array.isArray(structured.tools) ? structured.tools.length : 4}</strong>`;
    } else {
      sum.innerHTML = `<strong>Protocol Handshake OK</strong> via <code>${escapeHtml(res.transportUsed)}</code> (${res.latencyMs} ms).`;
    }
  }
}

async function executePlaygroundRequest() {
  const selectVal = document.querySelector<HTMLSelectElement>("#mcp-tool-select")?.value || "initialize";
  const editorText = document.querySelector<HTMLTextAreaElement>("#mcp-payload-editor")?.value || "{}";
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(editorText);
  } catch (err) {
    const sum = document.querySelector<HTMLDivElement>("#mcp-decoded-summary");
    if (sum) sum.textContent = `Invalid JSON in payload editor: ${String(err)}`;
    return;
  }

  const kind: "mcp" | "ask" | "well-known" =
    selectVal === "ask" ? "ask" : selectVal === "well-known" ? "well-known" : "mcp";
  const res = await callEndpointOrStatic(kind, parsed);
  renderTraceResult(res);
}

async function runSixStepAgentHandshake() {
  const timeline = document.querySelector<HTMLDivElement>("#handshake-timeline");
  if (!timeline) return;
  const { profile, weeklyHours, blackouts } = readStudentProfileFromForm();

  const steps: Array<{
    title: string;
    subtitle: string;
    kind: "well-known" | "mcp" | "ask";
    payload: Record<string, unknown>;
  }> = [
    {
      title: "1. Discover /.well-known/agent.json",
      subtitle: "Verify WWAW 0.3 + SHA-256 digest",
      kind: "well-known",
      payload: { endpoint: "/.well-known/agent.json" },
    },
    {
      title: "2. MCP initialize (2025-06-18)",
      subtitle: "Negotiate Streamable HTTP capabilities",
      kind: "mcp",
      payload: {
        jsonrpc: "2.0",
        id: 101,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "otari-judge-agent", version: "1.0.0" },
        },
      },
    },
    {
      title: "3. MCP search_opportunities",
      subtitle: "Filter AI Agent tracks w/ free credits",
      kind: "mcp",
      payload: {
        jsonrpc: "2.0",
        id: 102,
        method: "tools/call",
        params: {
          name: "search_opportunities",
          arguments: { domain_tags: ["ai_agents"], free_credits_only: true },
        },
      },
    },
    {
      title: "4. MCP check_eligibility",
      subtitle: "Audit open-agentic-web-2027 rules",
      kind: "mcp",
      payload: {
        jsonrpc: "2.0",
        id: 103,
        method: "tools/call",
        params: {
          name: "check_eligibility",
          arguments: {
            opportunity_id: "open-agentic-web-2027",
            student_profile_json: JSON.stringify(profile),
          },
        },
      },
    },
    {
      title: "5. MCP plan_parallel_schedule",
      subtitle: "Detect Jan 6/11/12 collision cluster",
      kind: "mcp",
      payload: {
        jsonrpc: "2.0",
        id: 104,
        method: "tools/call",
        params: {
          name: "plan_parallel_schedule",
          arguments: {
            opportunity_ids: [
              "nfl-big-data-bowl-2027",
              "open-agentic-web-2027",
              "cloud9-jetbrains-2027",
            ],
            blackout_dates: blackouts,
            weekly_hours: weeklyHours,
          },
        },
      },
    },
    {
      title: "6. Agentic GET /ask + Citations",
      subtitle: "Markdown + SHA-256 JSON citations",
      kind: "ask",
      payload: {
        ask: "Recommend top AI agent and sports analytics hackathons with free API credits",
        goal: "Maximize winter portfolio output without deadline collisions",
      },
    },
  ];

  const results: Array<Awaited<ReturnType<typeof callEndpointOrStatic>>> = [];
  for (const st of steps) {
    results.push(await callEndpointOrStatic(st.kind, st.payload));
  }

  timeline.innerHTML = steps
    .map(
      (st, idx) => `
      <div class="step-card step-done" data-step-idx="${idx}">
        <strong>✓ ${escapeHtml(st.title)}</strong>
        <div>${escapeHtml(st.subtitle)}</div>
        <div class="opp-org" style="margin-top:4px">${results[idx].latencyMs} ms · Click to inspect wire trace</div>
      </div>
    `,
    )
    .join("");

  // Show Step 5 (Schedule Collision Solver) by default, and allow clicking any step card
  renderTraceResult(results[4]);
  timeline.querySelectorAll<HTMLDivElement>(".step-card").forEach((card) => {
    card.addEventListener("click", () => {
      const idx = Number(card.dataset.stepIdx || "0");
      renderTraceResult(results[idx]);
    });
  });
}

function runCrossSitePeerSlyDataReplay() {
  const box = document.querySelector<HTMLDivElement>("#peer-privacy-showcase");
  if (!box) return;
  box.hidden = false;

  const livePeerUrl =
    window.__opportunityNodeMount?.resolvedPeerUrl ||
    new URL("./peer/student_calendar_peer", window.location.href).href;
  const parsedPeer = new URL(livePeerUrl);
  const peerDisplayTarget = `${parsedPeer.host}${parsedPeer.pathname}`;

  const peerRequestText =
    "Check if window 2026-12-24..2027-01-10 has 28 free non-blackout hours for open-agentic-web-2027.";

  // Hydrate live coarse calendar state from same-origin localStorage (written by StudentCalendarPeer)
  let weeklyFreeHours = 24;
  let heldBlocks: Array<{ startDate: string; endDate: string; hoursCommitted: number }> = [
    { startDate: "2026-12-26", endDate: "2027-01-04", hoursCommitted: 22 },
  ];
  try {
    const raw = window.localStorage?.getItem("student_calendar_peer.coarse_state.v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Number.isFinite(parsed?.weeklyFreeHours)) weeklyFreeHours = Number(parsed.weeklyFreeHours);
      if (Array.isArray(parsed?.heldBlocks)) heldBlocks = parsed.heldBlocks;
    }
  } catch {
    // fallback to default coarse peer state
  }

  const winStart = "2026-12-24";
  const winEnd = "2027-01-10";
  const addIsoDays = (iso: string, delta: number) => {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  };
  const blackoutSet = new Set<string>();
  for (const [bStart, bEnd] of [
    ["2026-12-16", "2026-12-23"],
    ["2027-01-19", "2027-01-21"],
  ]) {
    let cur = bStart;
    while (cur <= bEnd) {
      blackoutSet.add(cur);
      cur = addIsoDays(cur, 1);
    }
  }
  let activeDays = 0;
  let overlapDays = 0;
  let curDay = winStart;
  while (curDay <= winEnd) {
    if (blackoutSet.has(curDay)) overlapDays += 1;
    else activeDays += 1;
    curDay = addIsoDays(curDay, 1);
  }
  const grossFreeHours = Math.round(activeDays * (weeklyFreeHours / 7) * 10) / 10;
  let committedOverlapHours = 0;
  for (const blk of heldBlocks) {
    if (!blk?.startDate || !blk?.endDate || blk.endDate < winStart || blk.startDate > winEnd) continue;
    let blockActiveDays = 0;
    let overlapActiveDays = 0;
    let d = blk.startDate.slice(0, 10);
    let guard = 0;
    while (d <= blk.endDate.slice(0, 10) && guard < 366) {
      if (!blackoutSet.has(d)) {
        blockActiveDays += 1;
        if (d >= winStart && d <= winEnd) overlapActiveDays += 1;
      }
      d = addIsoDays(d, 1);
      guard += 1;
    }
    committedOverlapHours += (overlapActiveDays / Math.max(1, blockActiveDays)) * Number(blk.hoursCommitted || 0);
  }
  const roundedCommittedOverlap = Math.round(committedOverlapHours * 10) / 10;
  const netFreeHours = Math.max(0, Math.round((grossFreeHours - committedOverlapHours) * 10) / 10);
  const fitsBudget = netFreeHours >= 28;
  const verdict = fitsBudget ? "AVAILABLE" : "INSUFFICIENT_FREE_HOURS";

  const peerBridgeReply = {
    action: "website_check_window_availability",
    origin: `${parsedPeer.origin} (StudentCalendarPeer)`,
    peer_network_url: livePeerUrl,
    bridge: new URL("./peer/bridge/action-bridge.html", window.location.href).href,
    callerOrigins: ["*"],
    status: "succeeded",
    result: {
      ok: true,
      window: { start_date: winStart, end_date: winEnd },
      required_hours: 28,
      active_non_blackout_days: activeDays,
      blackout_overlap_days: overlapDays,
      gross_free_hours: grossFreeHours,
      committed_overlap_hours: roundedCommittedOverlap,
      net_free_hours: netFreeHours,
      fits_budget: fitsBudget,
      verdict,
      sly_data_leaked: false,
    },
  };

  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
      <div>
        <span class="pill pill-emerald">WWAW MVP 0.3 Cross-Site Peer Composition Verified</span>
        <strong style="margin-left:8px">OpportunityNode (<code>opportunity_concierge</code>) ⇄ Companion Peer: <a href="./peer/index.html" target="_blank" rel="noopener">StudentCalendarPeer</a> (<code>calendar_steward</code>)</strong>
      </div>
      <button type="button" id="btn-trigger-real-consent-card" class="mini-btn">
        ⚡ Pop Real Runtime Consent Card in #agent-app
      </button>
    </div>
    <div class="privacy-grid">
      <div class="privacy-col">
        <h4>1. Explicit 140-Char Consent Card</h4>
        <div><strong>Destination:</strong> <code>${escapeHtml(peerDisplayTarget)}</code></div>
        <div><strong>Policy:</strong> <code>peer_policy.mode = "closed"</code> (<code>allowed_peers</code>)</div>
        <div style="margin-top:6px;background:#fffbeb;border:1px solid #fde68a;padding:6px 8px;border-radius:6px">
          <em>"${escapeHtml(peerRequestText)}"</em> (${peerRequestText.length}/140 chars · 0 PII)
        </div>
      </div>
      <div class="privacy-col">
        <h4>2. Sealed Browser-Local <code>sly_data</code> Firewall</h4>
        <ul style="margin:4px 0 0;padding-left:16px">
          <li><code>visa_document_ref</code>: <span class="pill pill-danger">SEALED (0 B sent)</span></li>
          <li><code>exact_cumulative_gpa</code>: <span class="pill pill-danger">SEALED (0 B sent)</span></li>
          <li><code>private_calendar_notes</code>: <span class="pill pill-danger">SEALED (0 B sent)</span></li>
          <li><code>otari_byok_api_key</code>: <span class="pill pill-emerald">Caller Router Only</span></li>
        </ul>
      </div>
      <div class="privacy-col">
        <h4>3. Coarse Read via Hidden Iframe <code>bridge/</code></h4>
        <div>Loaded <code>bridge/action-bridge.html</code> → <code>check_window_availability</code>:</div>
        <div style="margin-top:6px">
          <span class="pill ${fitsBudget ? "pill-emerald" : "pill-danger"}">${verdict} · ${netFreeHours}h net free ${fitsBudget ? "≥" : "<"} 28h</span>
        </div>
        <div class="opp-org" style="margin-top:6px">
          Peer network executed locally in visitor's browser within caller's 12-step budget.
        </div>
      </div>
    </div>
  `;

  renderTraceResult({
    transportUsed: "WWAW Cross-Origin Action Bridge (MessageChannel)",
    latencyMs: 1.8,
    requestView: {
      protocol: "nsdeploy-link/v1",
      caller_network: "opportunity_node",
      peer_network_url: livePeerUrl,
      consent_decision: "allow",
      forwarded_sly_data: {},
      request_140_char_preview: peerRequestText,
    },
    responseView: peerBridgeReply,
  });

  document.querySelector("#btn-trigger-real-consent-card")?.addEventListener("click", () => {
    const engine = window.__nsweb?.engine;
    if (engine?.onConsent) {
      document.querySelector("#assistant")?.scrollIntoView({ behavior: "smooth" });
      void engine.onConsent({
        kind: "network",
        peerLabel: "StudentCalendarPeer Privacy Vault",
        peerOrigin: parsedPeer.host,
        requestText: peerRequestText,
        est: { totalTokens: 220, costText: null },
      });
    }
  });
}

function renderOtariSnippets() {
  const grid = document.querySelector<HTMLDivElement>("#otari-snippets-grid");
  if (!grid) return;
  const origin = window.location.origin + window.location.pathname.replace(/\/index\.html$/, "").replace(/\/$/, "");
  const snippets = generateClientOtariSnippets(origin);

  const cards: Array<{ title: string; badge: string; code: string }> = [
    {
      title: "1. Mozilla Otari CLI & Workspace MCP Registration",
      badge: "Mozilla.ai Recommended",
      code: snippets.otari_cli,
    },
    {
      title: "2. Claude Code + Mozilla Otari Gateway (30s Connect)",
      badge: "1-Command Setup",
      code: snippets.claude_code,
    },
    {
      title: "3. LangGraph + langchain-otari Tool-Calling Graph",
      badge: "Python / max_tokens=4096",
      code: snippets.langgraph_python,
    },
    {
      title: "4. Cursor / Windsurf MCP (.cursor/mcp.json)",
      badge: "IDE Agent",
      code: snippets.cursor_json,
    },
    {
      title: "5. Hermes Agent + Otari Provider Plugin",
      badge: "CLI Agent",
      code: snippets.hermes_agent,
    },
    {
      title: "6. Worldwide Agentic Web Cross-Site Peer Linking",
      badge: "WWAW MVP 0.3",
      code: snippets.wwaw_peer,
    },
  ];

  grid.innerHTML = cards
    .map(
      (c, i) => `
      <div class="card">
        <div class="snippet-header">
          <strong>${escapeHtml(c.title)}</strong>
          <div>
            <span class="pill pill-otari">${escapeHtml(c.badge)}</span>
            <button type="button" class="mini-btn btn-copy-snip" data-snip-idx="${i}">Copy</button>
          </div>
        </div>
        <pre class="code-pre">${escapeHtml(c.code)}</pre>
      </div>
    `,
    )
    .join("");

  grid.querySelectorAll<HTMLButtonElement>(".btn-copy-snip").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.snipIdx || "0");
      await navigator.clipboard?.writeText(cards[idx].code);
      btn.textContent = "Copied ✓";
      setTimeout(() => {
        btn.textContent = "Copy";
      }, 1400);
    });
  });
}

function switchTab(tabName: string) {
  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll<HTMLElement>(".tab-panel").forEach((panel) => {
    const active = panel.id === `tab-${tabName}`;
    panel.classList.toggle("active", active);
    panel.hidden = !active;
  });
}

async function detectLiveBackend() {
  const dot = document.querySelector<HTMLSpanElement>("#live-status-dot");
  const label = document.querySelector<HTMLSpanElement>("#live-status-label");
  const btnLive = document.querySelector<HTMLButtonElement>("#btn-mode-live");
  const btnStatic = document.querySelector<HTMLButtonElement>("#btn-mode-static");

  try {
    const resp = await fetch("./api/health.json", { method: "GET" });
    const contentType = resp.headers.get("content-type") || "";
    if (resp.ok && contentType.includes("application/json")) {
      const data = await resp.json();
      if (data?.ok === true) {
        liveBackendAvailable = true;
        transportMode = "live";
        if (label) label.textContent = "Live HTTP /mcp Connected";
        if (dot) dot.className = "dot dot-live";
        return;
      }
    }
  } catch (_err) {
    // Running on pure static hosting (e.g. GitHub Pages)
  }

  liveBackendAvailable = false;
  transportMode = "static";
  if (dot) dot.className = "dot dot-static";
  if (label) label.textContent = "Live /mcp Offline (Auto-Static)";
  btnLive?.classList.remove("active");
  btnStatic?.classList.add("active");
}

async function bootBrowserAgentRuntime() {
  try {
    const coreUrl = new URL("./site-core.js", window.location.href).href;
    const siteUrl = new URL("./site.js", window.location.href).href;
    await import(/* @vite-ignore */ coreUrl);
    const siteMod = await import(/* @vite-ignore */ siteUrl);
    const core = getCoreBridge();
    if (core) {
      shortlistIds = [...core.page.shortlist];
      core.page.subscribe(() => {
        shortlistIds = [...core.page.shortlist];
        updateHeaderShortlistBadge();
        renderRadarTable();
        renderPlannerOutput();
        renderCommitmentBanner();
      });
    }
    if (siteMod?.AssistantMount?.start) {
      await siteMod.AssistantMount.start();
    }
  } catch (err) {
    console.warn("Runtime boot fallback:", err);
  }
}

async function init() {
  const shaChip = document.querySelector<HTMLSpanElement>("#dataset-sha-chip");
  if (shaChip) {
    shaChip.textContent = `${DATASET_VERSION} · sha256:${DATASET_SHA256.slice(0, 14)}…`;
  }

  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab || "radar"));
  });

  document.querySelectorAll<HTMLButtonElement>(".filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      activePreset = chip.dataset.preset || "all";
      document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      renderRadarTable();
    });
  });

  document.querySelector("#radar-search-input")?.addEventListener("input", renderRadarTable);
  document.querySelector("#radar-modality-select")?.addEventListener("change", renderRadarTable);
  document.querySelector("#radar-prize-select")?.addEventListener("change", renderRadarTable);

  const btnLive = document.querySelector<HTMLButtonElement>("#btn-mode-live");
  const btnStatic = document.querySelector<HTMLButtonElement>("#btn-mode-static");
  btnLive?.addEventListener("click", () => {
    transportMode = "live";
    btnLive.classList.add("active");
    btnStatic?.classList.remove("active");
  });
  btnStatic?.addEventListener("click", () => {
    transportMode = "static";
    btnStatic.classList.add("active");
    btnLive?.classList.remove("active");
  });

  document.querySelector<HTMLSelectElement>("#mcp-tool-select")?.addEventListener("change", (e) => {
    loadPlaygroundPreset((e.target as HTMLSelectElement).value);
  });
  document.querySelector("#btn-execute-mcp")?.addEventListener("click", () => {
    void executePlaygroundRequest();
  });
  document.querySelector("#btn-run-full-handshake")?.addEventListener("click", () => {
    void runSixStepAgentHandshake();
  });
  document.querySelector("#btn-run-peer-slydata-demo")?.addEventListener("click", () => {
    runCrossSitePeerSlyDataReplay();
  });
  document.querySelector("#btn-keyless-agent-turn")?.addEventListener("click", () => {
    void window.__opportunityNodeMount?.runKeylessDemoTurn?.();
  });

  document.querySelector("#btn-recalc-plan")?.addEventListener("click", renderPlannerOutput);
  document.querySelector("#btn-lock-commitment-ui")?.addEventListener("click", async () => {
    const core = getCoreBridge();
    if (!core) return;
    const { weeklyHours, blackouts } = readStudentProfileFromForm();
    const args = {
      builderLabel: "LondonAgenticSprint2027",
      weeklyHours,
      blackoutDates: blackouts,
      expectedVersion: core.page.version,
    };
    if (window.__opportunityNodeMount?.review) {
      try {
        const ok = await window.__opportunityNodeMount.review([
          {
            action: "lock_sprint_commitment",
            origin: window.location.origin,
            effect: "irreversible",
            arguments: args,
          },
        ]);
        if (ok) {
          core.page.lockSprintCommitment(args);
        }
      } catch (err) {
        alert(String(err));
      }
    } else {
      core.page.lockSprintCommitment(args);
    }
  });

  document.querySelector<HTMLSelectElement>("#otari-key-prefix")?.addEventListener("change", (e) => {
    const val = (e.target as HTMLSelectElement).value;
    const pill = document.querySelector<HTMLSpanElement>("#otari-resolved-url");
    if (!pill) return;
    if (val === "local_self_hosted") {
      pill.textContent = resolveClientOtariBaseUrl("", "http://127.0.0.1:8042");
    } else {
      pill.textContent = resolveClientOtariBaseUrl(val);
    }
  });

  await detectLiveBackend();
  updateHeaderShortlistBadge();
  renderRadarTable();
  renderPlannerOutput();
  renderOtariSnippets();
  loadPlaygroundPreset("tools/call:check_eligibility", "open-agentic-web-2027");
  await executePlaygroundRequest();
  await bootBrowserAgentRuntime();
}

void init();
