/**
 * Client-side Open Agentic Web, MCP JSON-RPC 2.0, /ask, and Mozilla Otari Engine.
 * Powers 100% serverless GitHub Pages deployments AND provides side-by-side trace parity
 * with the live FastAPI /mcp server.
 */

import {
  DATASET_SHA256,
  DATASET_VERSION,
  MCP_TOOLS_SCHEMA,
  OPPORTUNITIES_CATALOG,
  type OpportunityRecord,
} from "./generated/catalog";

export interface StudentProfile {
  degree_level: string;
  is_student: boolean;
  country: string;
  uk_university: boolean;
  university: string;
  can_attend_in_person: boolean;
  remote_only: boolean;
  current_city: string;
  team_size: number;
  age: number;
  hardware?: string[];
}

export interface SearchFilterParams {
  scope?: string;
  modality?: string;
  domain_tags?: string[];
  deadline_before?: string;
  min_prize_usd?: number;
  query?: string;
  free_credits_only?: boolean;
}

export interface EligibilityCheckItem {
  criterion: string;
  status: "PASS" | "WARN" | "FAIL";
  detail: string;
}

export interface EligibilityResult {
  ok: boolean;
  error?: string;
  opportunity_id?: string;
  title?: string;
  deadline_utc?: string;
  verdict?: "ELIGIBLE" | "CONDITIONAL" | "INELIGIBLE";
  compatibility_score?: number;
  checks?: EligibilityCheckItem[];
  policy_notes?: string;
  remediation_steps?: string[];
  sha256_digest?: string;
}

export interface ScheduleCollision {
  severity: "HIGH" | "MEDIUM";
  opportunity_a: string;
  opportunity_b: string;
  gap_hours: number;
  advisory: string;
}

export interface ExecutionBlock {
  opportunity_id: string;
  title: string;
  deadline_utc: string;
  estimated_hours: number;
  recommended_freeze_date: string;
  phases: Array<{ phase: string; start: string; end: string; hours: number }>;
}

export interface ParallelScheduleResult {
  ok: boolean;
  error?: string;
  feasible?: boolean;
  risk_level?: string;
  weekly_hours_budget?: number;
  active_non_blackout_days?: number;
  blocked_days_count?: number;
  total_required_hours?: number;
  available_capacity_hours?: number;
  utilization_pct?: number;
  deadline_collisions?: ScheduleCollision[];
  blackout_conflicts?: Array<{
    opportunity_id: string;
    title: string;
    event_date: string;
    severity: string;
    reason: string;
  }>;
  execution_blocks?: ExecutionBlock[];
  recommendations?: string[];
}

function parseIsoMs(iso: string): number {
  const s = iso.trim();
  return new Date(s.includes("T") ? s : `${s}T23:59:59Z`).getTime();
}

function toDay(iso: string): string {
  return iso.trim().slice(0, 10);
}

function shiftDay(isoDay: string, deltaDays: number): string {
  const d = new Date(`${isoDay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function searchOpportunitiesClient(params: SearchFilterParams = {}) {
  const scope = (params.scope || "").trim().toLowerCase();
  const modality = (params.modality || "").trim().toLowerCase();
  const tags = (params.domain_tags || []).map((t) => t.trim().toLowerCase()).filter(Boolean);
  const cutoff = params.deadline_before ? parseIsoMs(params.deadline_before) : null;
  const minPrize = params.min_prize_usd ?? 0;
  const freeOnly = Boolean(params.free_credits_only);
  const tokens = (params.query || "")
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length >= 2);

  const matched = OPPORTUNITIES_CATALOG.filter((item) => {
    if (scope && scope !== "all" && scope !== "any") {
      if (scope === "uk") {
        if (item.scope !== "uk_london" && item.scope !== "university_research") return false;
      } else if (item.scope.toLowerCase() !== scope) {
        return false;
      }
    }
    if (modality && modality !== "all" && modality !== "any") {
      if (item.modality.toLowerCase() !== modality) return false;
    }
    if (tags.length > 0) {
      const itemTags = item.domain_tags.map((t) => t.toLowerCase());
      if (!tags.some((tag) => itemTags.some((it) => it === tag || it.includes(tag)))) {
        return false;
      }
    }
    if (cutoff !== null && !Number.isNaN(cutoff)) {
      if (parseIsoMs(item.deadline_utc) > cutoff) return false;
    }
    if (item.prize_usd < minPrize) return false;
    if (freeOnly && !item.has_free_credits) return false;
    if (tokens.length > 0) {
      const hay = [
        item.id,
        item.title,
        item.organizer,
        item.location,
        item.summary,
        item.category,
        ...item.domain_tags,
        ...item.perks_and_credits,
      ]
        .join(" ")
        .toLowerCase();
      if (!tokens.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  matched.sort((a, b) => {
    const diff = parseIsoMs(a.deadline_utc) - parseIsoMs(b.deadline_utc);
    return diff !== 0 ? diff : b.prize_usd - a.prize_usd;
  });

  return {
    ok: true,
    count: matched.length,
    total_matching: matched.length,
    dataset_version: DATASET_VERSION,
    dataset_sha256: DATASET_SHA256,
    opportunities: matched,
  };
}

export function checkEligibilityClient(
  opportunityId: string,
  profileInput: string | Partial<StudentProfile>,
): EligibilityResult {
  const opp = OPPORTUNITIES_CATALOG.find((o) => o.id === opportunityId);
  if (!opp) {
    return { ok: false, error: `Unknown opportunity_id '${opportunityId}'.` };
  }

  let profile: Partial<StudentProfile> = {};
  if (typeof profileInput === "string") {
    try {
      profile = profileInput.trim() ? JSON.parse(profileInput) : {};
    } catch (e) {
      return { ok: false, error: `Invalid JSON in student_profile_json: ${String(e)}` };
    }
  } else {
    profile = profileInput || {};
  }

  const rules = opp.eligibility;
  const degree = (profile.degree_level || "undergrad").toLowerCase();
  const isStudent =
    profile.is_student !== undefined
      ? Boolean(profile.is_student)
      : ["high_school", "undergrad", "masters", "phd"].includes(degree);
  const country = (profile.country || "GB").toUpperCase();
  const ukUniv =
    profile.uk_university !== undefined ? Boolean(profile.uk_university) : country === "GB" && isStudent;
  const university = (profile.university || "").trim();
  const canInPerson = profile.can_attend_in_person !== undefined ? Boolean(profile.can_attend_in_person) : true;
  const remoteOnly = Boolean(profile.remote_only);
  const city = (profile.current_city || "London, UK").trim();
  const teamSize = Number(profile.team_size ?? 1);
  const age = Number(profile.age ?? 20);

  const checks: EligibilityCheckItem[] = [];
  let fails = 0;
  let warns = 0;

  if (age < rules.age_min) {
    fails += 1;
    checks.push({ criterion: "minimum_age", status: "FAIL", detail: `Age (${age}) < required ${rules.age_min}.` });
  } else {
    checks.push({ criterion: "minimum_age", status: "PASS", detail: `Age (${age}) >= ${rules.age_min}.` });
  }

  if (rules.student_only && !isStudent) {
    fails += 1;
    checks.push({ criterion: "student_status", status: "FAIL", detail: "Strictly restricted to enrolled students." });
  } else if (!rules.degree_levels.includes("open") && !rules.degree_levels.includes(degree)) {
    fails += 1;
    checks.push({
      criterion: "degree_level",
      status: "FAIL",
      detail: `Degree '${degree}' outside allowed [${rules.degree_levels.join(", ")}].`,
    });
  } else {
    checks.push({
      criterion: "degree_level",
      status: "PASS",
      detail: `Degree '${degree}' permitted (${rules.degree_levels.join(", ")}).`,
    });
  }

  if (!rules.countries_allowed.includes("GLOBAL") && !rules.countries_allowed.includes(country)) {
    fails += 1;
    checks.push({
      criterion: "country_residency",
      status: "FAIL",
      detail: `Country '${country}' outside [${rules.countries_allowed.join(", ")}].`,
    });
  } else {
    checks.push({ criterion: "country_residency", status: "PASS", detail: `Country '${country}' permitted.` });
  }

  if (rules.uk_university_only && !ukUniv) {
    fails += 1;
    checks.push({
      criterion: "uk_university_enrollment",
      status: "FAIL",
      detail: "Requires active enrollment at an accredited UK university.",
    });
  } else if (rules.specific_institution) {
    if (university && rules.specific_institution.toLowerCase().includes(university.toLowerCase())) {
      checks.push({
        criterion: "institution_match",
        status: "PASS",
        detail: `Institution '${university}' matches '${rules.specific_institution}'.`,
      });
    } else if (rules.specific_institution.toLowerCase().includes("check required")) {
      warns += 1;
      checks.push({
        criterion: "institution_match",
        status: "WARN",
        detail: `Conditional cohort note: '${rules.specific_institution}'. Verify cross-university slot.`,
      });
    } else {
      fails += 1;
      checks.push({
        criterion: "institution_match",
        status: "FAIL",
        detail: `Restricted to '${rules.specific_institution}'.`,
      });
    }
  }

  if (opp.modality === "in_person" || rules.requires_in_person_city) {
    const reqCity = rules.requires_in_person_city || opp.location;
    if (remoteOnly || !canInPerson) {
      fails += 1;
      checks.push({
        criterion: "modality_attendance",
        status: "FAIL",
        detail: `Requires in-person attendance in ${reqCity}, but profile is remote-only.`,
      });
    } else if (
      rules.requires_in_person_city &&
      !city.toLowerCase().includes(rules.requires_in_person_city.split(",")[0].trim().toLowerCase())
    ) {
      warns += 1;
      checks.push({
        criterion: "modality_attendance",
        status: "WARN",
        detail: `In-person attendance in ${rules.requires_in_person_city}; plan travel/visa from ${city}.`,
      });
    } else {
      checks.push({
        criterion: "modality_attendance",
        status: "PASS",
        detail: `In-person attendance in ${reqCity} matches profile.`,
      });
    }
  } else {
    checks.push({
      criterion: "modality_attendance",
      status: "PASS",
      detail: `Modality '${opp.modality}' supports remote participation.`,
    });
  }

  if (teamSize < rules.team_size_min) {
    warns += 1;
    checks.push({
      criterion: "team_size",
      status: "WARN",
      detail: `Team size (${teamSize}) below minimum (${rules.team_size_min}); recruit ${rules.team_size_min - teamSize} collaborator(s).`,
    });
  } else if (teamSize > rules.team_size_max) {
    fails += 1;
    checks.push({
      criterion: "team_size",
      status: "FAIL",
      detail: `Team size (${teamSize}) exceeds maximum (${rules.team_size_max}).`,
    });
  } else {
    checks.push({
      criterion: "team_size",
      status: "PASS",
      detail: `Team size (${teamSize}) within [${rules.team_size_min}, ${rules.team_size_max}].`,
    });
  }

  const verdict = fails > 0 ? "INELIGIBLE" : warns > 0 ? "CONDITIONAL" : "ELIGIBLE";
  const score = fails > 0 ? Math.max(0, 40 - fails * 20) : warns > 0 ? Math.max(60, 90 - warns * 12) : 100;
  const remediation = checks.filter((c) => c.status !== "PASS").map((c) => c.detail);

  return {
    ok: true,
    opportunity_id: opp.id,
    title: opp.title,
    deadline_utc: opp.deadline_utc,
    verdict,
    compatibility_score: score,
    checks,
    policy_notes: rules.notes,
    remediation_steps: remediation.length
      ? remediation
      : [`Eligible — register at ${opp.official_url} and claim perks.`],
    sha256_digest: opp.sha256_digest,
  };
}

export function planParallelScheduleClient(
  opportunityIds: string[],
  blackoutDates: string[] = [],
  weeklyHours = 20,
  referenceDate = "2026-12-14",
): ParallelScheduleResult {
  const uniqueIds = [...new Set(opportunityIds.map((x) => x.trim()).filter(Boolean))];
  if (!uniqueIds.length) {
    return { ok: false, error: "Provide at least one opportunity_id." };
  }
  const selected: OpportunityRecord[] = [];
  for (const id of uniqueIds) {
    const found = OPPORTUNITIES_CATALOG.find((o) => o.id === id);
    if (!found) return { ok: false, error: `Unknown opportunity_id '${id}'.` };
    selected.push(found);
  }
  selected.sort((a, b) => parseIsoMs(a.deadline_utc) - parseIsoMs(b.deadline_utc));

  const weeklyCap = Math.max(2, Number(weeklyHours || 20));
  const dailyCap = weeklyCap / 7;
  const refDay = toDay(referenceDate);

  const blocked = new Set<string>();
  for (const raw of blackoutDates) {
    const text = raw.trim();
    if (!text) continue;
    const [left, right] = text.includes("..") ? text.split("..", 2) : [text, text];
    let cur = toDay(left);
    const end = toDay(right || left);
    let guard = 0;
    while (cur <= end && guard < 366) {
      blocked.add(cur);
      cur = shiftDay(cur, 1);
      guard += 1;
    }
  }

  const collisions: ScheduleCollision[] = [];
  for (let i = 0; i < selected.length; i += 1) {
    for (let j = i + 1; j < selected.length; j += 1) {
      const gapHours =
        Math.round(((parseIsoMs(selected[j].deadline_utc) - parseIsoMs(selected[i].deadline_utc)) / 3600000) * 10) / 10;
      if (gapHours <= 72) {
        collisions.push({
          severity: "HIGH",
          opportunity_a: selected[i].id,
          opportunity_b: selected[j].id,
          gap_hours: gapHours,
          advisory: `Deadlines for '${selected[i].title}' and '${selected[j].title}' are ${gapHours}h apart — freeze '${selected[i].id}' 48h early.`,
        });
      } else if (gapHours <= 168) {
        collisions.push({
          severity: "MEDIUM",
          opportunity_a: selected[i].id,
          opportunity_b: selected[j].id,
          gap_hours: gapHours,
          advisory: `Same-week deadline cluster (${gapHours}h apart) — stagger video & QA blocks.`,
        });
      }
    }
  }

  const blackoutConflicts: NonNullable<ParallelScheduleResult["blackout_conflicts"]> = [];
  const executionBlocks: ExecutionBlock[] = [];
  let totalRequired = 0;
  let latestDay = refDay;

  selected.forEach((opp, idx) => {
    totalRequired += opp.estimated_hours;
    const deadlineDay = toDay(opp.deadline_utc);
    if (deadlineDay > latestDay) latestDay = deadlineDay;

    if (opp.modality === "in_person" && blocked.has(toDay(opp.start_date))) {
      blackoutConflicts.push({
        opportunity_id: opp.id,
        title: opp.title,
        event_date: opp.start_date,
        severity: "BLOCKING",
        reason: `In-person event in ${opp.location} conflicts with blackout date ${opp.start_date}.`,
      });
    }

    const bufferDays = 1 + (selected.length <= 3 ? Math.max(0, selected.length - 1 - idx) : idx === 0 ? 1 : 0);
    const candidateFreeze = shiftDay(deadlineDay, -bufferDays);
    const freezeDay = candidateFreeze < refDay ? refDay : candidateFreeze;
    const neededDays = Math.max(3, Math.ceil(opp.estimated_hours / Math.max(1.5, dailyCap * 0.85)));
    const workDays: string[] = [];
    let cursor = freezeDay;
    let guard = 0;
    while (workDays.length < neededDays && cursor >= refDay && guard < 365) {
      if (!blocked.has(cursor)) workDays.push(cursor);
      cursor = shiftDay(cursor, -1);
      guard += 1;
    }
    workDays.reverse();
    if (!workDays.length) workDays.push(refDay);

    const m1 = workDays[Math.min(workDays.length - 1, Math.floor(workDays.length / 3))];
    const m2 = workDays[Math.min(workDays.length - 1, Math.floor((2 * workDays.length) / 3))];

    executionBlocks.push({
      opportunity_id: opp.id,
      title: opp.title,
      deadline_utc: opp.deadline_utc,
      estimated_hours: opp.estimated_hours,
      recommended_freeze_date: freezeDay,
      phases: [
        {
          phase: "1. Spec, Onboarding & Credits",
          start: workDays[0],
          end: m1,
          hours: Math.round(opp.estimated_hours * 2) / 10,
        },
        {
          phase: "2. Core Architecture & Tests",
          start: m1,
          end: m2,
          hours: Math.round(opp.estimated_hours * 5.5) / 10,
        },
        {
          phase: "3. Demo Video, Compliance & Submit",
          start: m2,
          end: workDays[workDays.length - 1],
          hours: Math.round(opp.estimated_hours * 2.5) / 10,
        },
      ],
    });
  });

  let activeDays = 0;
  let horizonDays = 0;
  let cur = refDay;
  while (cur <= latestDay && horizonDays < 400) {
    horizonDays += 1;
    if (!blocked.has(cur)) activeDays += 1;
    cur = shiftDay(cur, 1);
  }

  const availableCapacity = Math.round(activeDays * dailyCap * 10) / 10;
  const utilizationPct = Math.round((totalRequired / Math.max(1, availableCapacity)) * 1000) / 10;
  const feasible = utilizationPct <= 95 && blackoutConflicts.length === 0;
  const riskLevel = blackoutConflicts.length
    ? "CRITICAL_BLACKOUT_CONFLICT"
    : utilizationPct > 100
      ? "OVER_CAPACITY"
      : utilizationPct > 80 || collisions.some((c) => c.severity === "HIGH")
        ? "ELEVATED_COLLISION_CLUSTER"
        : "HEALTHY";

  const recommendations: string[] = [];
  for (const bc of blackoutConflicts) recommendations.push(bc.reason);
  if (utilizationPct > 95) {
    recommendations.push(
      `Total effort (${totalRequired}h) exceeds safe capacity (${availableCapacity}h). Increase weekly hours or drop one track.`,
    );
  }
  for (const col of collisions) {
    if (col.severity === "HIGH") recommendations.push(col.advisory);
  }
  if (!recommendations.length) {
    recommendations.push("Schedule is balanced with >=24h submission buffers and zero blackout conflicts.");
  }

  return {
    ok: true,
    feasible,
    risk_level: riskLevel,
    weekly_hours_budget: weeklyCap,
    active_non_blackout_days: activeDays,
    blocked_days_count: horizonDays - activeDays,
    total_required_hours: totalRequired,
    available_capacity_hours: availableCapacity,
    utilization_pct: utilizationPct,
    deadline_collisions: collisions,
    blackout_conflicts: blackoutConflicts,
    execution_blocks: executionBlocks,
    recommendations,
  };
}

export function verifyFreshnessClient(opportunityId: string, referenceTime = "2026-12-13T23:30:00Z") {
  const opp = OPPORTUNITIES_CATALOG.find((o) => o.id === opportunityId);
  if (!opp) {
    return { ok: false, error: `Unknown opportunity_id '${opportunityId}'.` };
  }
  const refMs = parseIsoMs(referenceTime);
  const verMs = parseIsoMs(opp.freshness.verified_at);
  const dlMs = parseIsoMs(opp.deadline_utc);
  const ageHours = Math.max(0, Math.round(((refMs - verMs) / 3600000) * 100) / 100);
  const hoursUntilDeadline = Math.round(((dlMs - refMs) / 3600000) * 10) / 10;

  return {
    ok: true,
    opportunity_id: opp.id,
    title: opp.title,
    official_url: opp.official_url,
    spec_url: opp.spec_url,
    submission_platform: opp.submission_platform,
    status: hoursUntilDeadline < 0 ? "expired" : opp.freshness.status,
    verified_at: opp.freshness.verified_at,
    freshness_age_hours: ageHours,
    hours_until_deadline: hoursUntilDeadline,
    deadline_utc: opp.deadline_utc,
    agent_readability: opp.freshness.agent_readability,
    auth_required_for_info: opp.freshness.auth_required_for_info,
    bot_gate_warning: opp.freshness.bot_gate_warning,
    has_free_credits: opp.has_free_credits,
    perks_and_credits: opp.perks_and_credits,
    sha256_digest: opp.sha256_digest,
    dataset_sha256: DATASET_SHA256,
  };
}

export function answerAskClient(ask: string, goal = "") {
  const q = `${ask} ${goal}`.toLowerCase();
  const wantsUk = /(london|uk|ucl|imperial|oxford|cambridge|bristol)/.test(q);
  const wantsOnline = /(online|remote|virtual)/.test(q);
  const wantsCredits = /(credit|voucher|perk|otari|gpu|free api)/.test(q);

  const tagMap: Record<string, RegExp> = {
    ai_agents: /(agent|agentic|mcp|otari|nanda|a2a|llm)/,
    bci_neurotech: /(bci|neuro|eeg|brain|biosignal|cognitive)/,
    sports_analytics: /(sport|nfl|soccer|esports|cloud9|valorant)/,
    spatial_xr: /(xr|vr|spatial|pico)/,
    open_source: /(open source|open-source|gsoc|fellowship|lfx|outreachy)/,
    health_bio: /(health|clinical|medtech|hsil|wellcome)/,
  };
  const matchedTags = Object.entries(tagMap)
    .filter(([, rx]) => rx.test(q))
    .map(([tag]) => tag);

  const scored = OPPORTUNITIES_CATALOG.map((opp) => {
    let s = 0;
    if (wantsUk && (opp.scope === "uk_london" || opp.scope === "university_research")) s += 4;
    if (wantsOnline && opp.modality === "online") s += 2.5;
    if (wantsCredits && opp.has_free_credits) s += 2.5;
    for (const t of matchedTags) {
      if (opp.domain_tags.includes(t)) s += 3.5;
    }
    s += Math.min(1.5, Math.log10(Math.max(10, opp.prize_usd)) * 0.25);
    return { s, opp };
  });

  scored.sort((a, b) => (b.s !== a.s ? b.s - a.s : parseIsoMs(a.opp.deadline_utc) - parseIsoMs(b.opp.deadline_utc)));
  const top = scored.slice(0, 5).map((x) => x.opp);

  const citations = top.map((item) => ({
    id: item.id,
    title: item.title,
    organizer: item.organizer,
    official_url: item.official_url,
    deadline_utc: item.deadline_utc,
    prize_usd: item.prize_usd,
    verified_at: item.freshness.verified_at,
    sha256_digest: item.sha256_digest,
  }));

  const md = [
    `# OpportunityNode Agentic Answer`,
    ``,
    `**Query:** ${ask}`,
    goal ? `**Goal:** ${goal}` : ``,
    `**Provenance:** \`${DATASET_VERSION}\` (\`sha256:${DATASET_SHA256.slice(0, 16)}…\`)`,
    ``,
    `## Top Matched Verified Opportunities`,
    ...top.map(
      (item, idx) =>
        `${idx + 1}. **[${item.title}](${item.official_url})** (\`${item.id}\`) — Deadline \`${item.deadline_utc}\` · \`${item.modality}\` · **$${item.prize_usd.toLocaleString()}** (${item.prize_summary})`,
    ),
  ]
    .filter(Boolean)
    .join("\n");

  return {
    ok: true,
    ask,
    goal,
    markdown: md,
    citations,
    provenance: {
      dataset_version: DATASET_VERSION,
      dataset_sha256: DATASET_SHA256,
      total_catalog_size: OPPORTUNITIES_CATALOG.length,
    },
  };
}

export function executeStaticMcpJsonRpc(requestObj: Record<string, unknown>) {
  const id = requestObj.id ?? 1;
  const method = String(requestObj.method || "");
  const params = (requestObj.params || {}) as Record<string, unknown>;

  if (requestObj.jsonrpc !== "2.0" || !method) {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "Invalid Request: expected JSON-RPC 2.0 payload." },
    };
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-06-18",
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: {
          name: "opportunity-node-mcp-static",
          title: "OpportunityNode Client-Side GitHub Pages MCP Engine",
          version: "1.0.0",
        },
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS_SCHEMA } };
  }

  if (method === "tools/call") {
    const name = String(params.name || "");
    const args = (params.arguments || {}) as Record<string, unknown>;
    let payload: Record<string, unknown>;

    if (name === "search_opportunities") {
      payload = searchOpportunitiesClient(args as SearchFilterParams);
    } else if (name === "check_eligibility") {
      payload = checkEligibilityClient(
        String(args.opportunity_id || ""),
        (args.student_profile_json as string) || "{}",
      ) as unknown as Record<string, unknown>;
    } else if (name === "plan_parallel_schedule") {
      payload = planParallelScheduleClient(
        (args.opportunity_ids as string[]) || [],
        (args.blackout_dates as string[]) || [],
        Number(args.weekly_hours ?? 20),
        String(args.reference_date || "2026-12-14"),
      ) as unknown as Record<string, unknown>;
    } else if (name === "verify_opportunity_freshness") {
      payload = verifyFreshnessClient(String(args.opportunity_id || "")) as unknown as Record<string, unknown>;
    } else {
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32602, message: `Unknown tool '${name}'.` },
      };
    }

    const isError = payload.ok === false;
    return {
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        structuredContent: payload,
        isError,
      },
    };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: '${method}'` },
  };
}

export function resolveClientOtariBaseUrl(apiKeyHint = "", customBaseUrl = ""): string {
  const custom = customBaseUrl.trim().replace(/\/+$/, "");
  if (custom) {
    if (custom.endsWith("/v1") && !custom.endsWith("/api/v1")) {
      return `${custom.slice(0, -3)}/api/v1`;
    }
    return custom.endsWith("/api/v1") ? custom : `${custom}/api/v1`;
  }
  const euPrefix = "otk_" + "v1_eu_";
  if (apiKeyHint.trim().startsWith(euPrefix) || apiKeyHint.trim() === "eu_region_demo") {
    return "https://eu.api.otari.ai/api/v1";
  }
  return "https://api.otari.ai/api/v1";
}

export function generateClientOtariSnippets(originUrl: string) {
  const root = originUrl.replace(/\/+$/, "");
  const mcpUrl = `${root}/mcp`;
  const peerUrl = `${root}/opportunity_node`;
  return {
    otari_cli: [
      `# 1. One-command Mozilla Otari setup for local coding agents`,
      `brew install mozilla-ai/tap/otari`,
      `otari setup`,
      ``,
      `# 2. In Otari Dashboard -> Workspace -> MCP servers -> Add MCP server:`,
      `#    Name: opportunity-node | URL: ${mcpUrl}`,
      `#    Sign-in: Shared account (public read, auth=none) | Availability: Every request`,
      `#    Grant 'mcp:execute' scope on your workspace API key.`,
    ].join("\n"),
    claude_code: [
      `claude mcp add --scope user --transport http opportunity-node ${mcpUrl}`,
      `otari claude`,
    ].join("\n"),
    cursor_json: JSON.stringify(
      {
        mcpServers: {
          "opportunity-node": {
            url: mcpUrl,
          },
        },
      },
      null,
      2,
    ),
    hermes_agent: [
      `hermes plugins install otari`,
      `hermes config set OTARI_API_KEY otk_your_key_here`,
      `hermes chat --provider otari -m alibaba/qwen3.8-flash`,
    ].join("\n"),
    langgraph_python: [
      `import httpx`,
      `from langchain_core.tools import tool`,
      `from langchain_otari import ChatOtari`,
      `from langgraph.graph import START, MessagesState, StateGraph`,
      `from langgraph.prebuilt import ToolNode, tools_condition`,
      ``,
      `@tool`,
      `def search_opportunities(scope: str = "uk", free_credits_only: bool = True) -> dict:`,
      `    """Search verified 2026-2027 hackathons & student grants via OpportunityNode MCP."""`,
      `    r = httpx.post("${mcpUrl}", json={`,
      `        "jsonrpc": "2.0", "id": 1, "method": "tools/call",`,
      `        "params": {"name": "search_opportunities", "arguments": {"scope": scope, "free_credits_only": free_credits_only}}`,
      `    }, timeout=15.0)`,
      `    return r.json()["result"]["structuredContent"]`,
      ``,
      `llm = ChatOtari(model="alibaba/qwen3.8-flash", max_tokens=4096).bind_tools([search_opportunities])`,
      `graph = StateGraph(MessagesState)`,
      `graph.add_node("agent", lambda s: {"messages": [llm.invoke(s["messages"])]})`,
      `graph.add_node("tools", ToolNode([search_opportunities]))`,
      `graph.add_edge(START, "agent")`,
      `graph.add_conditional_edges("agent", tools_condition)`,
      `graph.add_edge("tools", "agent")`,
      `app = graph.compile()`,
    ].join("\n"),
    wwaw_peer: [
      `// Link any Open Agentic Web MVP 0.3 browser network to OpportunityNode:`,
      `// 1) In agent-manifest.json -> allowed_peers:`,
      `"allowed_peers": ["${root}"]`,
      `// 2) In <your_network>.hocon -> tools & link_labels:`,
      `"tools": ["${peerUrl}"],`,
      `"link_labels": { "${peerUrl}": "OpportunityNode Radar" }`,
      `// 3) Verify CORS + hidden iframe Action Bridge:`,
      `node skills/agentify-website/scripts/check_partner.mjs ${peerUrl}`,
    ].join("\n"),
  };
}
