// Shared deterministic OpportunityNode page & bridge core (zero DOM side effects on import).
// Used by site-actions.js (browser runtime), bridge/bridge-actions.js (cross-origin peer bridge),
// Node tests, and synchronized with the TypeScript Dual-Mode UI.
import {
  DATASET_SHA256,
  DATASET_VERSION,
  MCP_TOOLS_SCHEMA,
  OPPORTUNITIES_DATA,
} from "./site-data.js";

function parseIsoTime(value) {
  const s = String(value || "").trim();
  const normalized = s.includes("T") ? s : `${s}T23:59:59Z`;
  return new Date(normalized).getTime();
}

function parseIsoDay(value) {
  return String(value || "").trim().slice(0, 10);
}

function addDays(isoDay, delta) {
  const d = new Date(`${isoDay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export class OpportunityCore {
  static CATALOG = OPPORTUNITIES_DATA;
  static PARTNER_LINKS = [
    {
      name: "StudentCalendarPeer Privacy Vault",
      networkUrl: "https://canadaofbin-netizen.github.io/opportunity-node/peer/student_calendar_peer",
      href: "./peer/index.html",
      purpose: "Companion student calendar & sly_data privacy vault sharing coarse YES/NO window availability.",
    },
    {
      name: "Agent Atlas",
      networkUrl: "https://agent-atlas-phi.vercel.app/agent_atlas",
      href: "https://agent-atlas-phi.vercel.app/",
      purpose: "Open Agentic Web directory and spec conformance checker.",
    },
    {
      name: "Spare Hours",
      networkUrl: "https://spare-hours-agent.vercel.app/spare_hours",
      href: "https://spare-hours-agent.pages.dev/",
      purpose: "Weekly spare-hours and side-project effort estimator.",
    },
  ];

  constructor() {
    this.shortlist = ["open-agentic-web-2027", "nfl-big-data-bowl-2027", "cloud9-jetbrains-2027"];
    this.version = 1;
    this.lockedCommitment = null;
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) {
      try {
        fn(this.getState());
      } catch (_err) {
        // Ignore UI subscriber errors so runtime receipts stay deterministic
      }
    }
  }

  catalogIds() {
    return OpportunityCore.CATALOG.map((item) => item.id);
  }

  byId(id) {
    return OpportunityCore.CATALOG.find((item) => item.id === id) || null;
  }

  todayInfo() {
    const now = new Date();
    const isoDate = now.toISOString().slice(0, 10);
    const readable = now.toUTCString();
    return { isoDate, readable };
  }

  getPublicCatalogState() {
    const today = this.todayInfo();
    return {
      siteName: "OpportunityNode",
      datasetVersion: DATASET_VERSION,
      datasetSha256: DATASET_SHA256,
      todayIso: today.isoDate,
      todayReadable: today.readable,
      totalCount: OpportunityCore.CATALOG.length,
      mcpTools: MCP_TOOLS_SCHEMA.map((t) => t.name),
      partners: structuredClone(OpportunityCore.PARTNER_LINKS),
      capabilitiesSummary:
        "Discover, eligibility-check, freshness-audit, shortlist, and parallel-schedule 45 verified 2026-2027 UK/London and Global Online hackathons, AI fellowships, and student grants.",
      cannotDo: [
        "Cannot auto-submit external Devpost, Kaggle, or university portals",
        "Cannot solve or bypass CAPTCHAs or login gates",
        "Cannot guarantee admission, visa approval, or prize awards",
        "Cannot store personal data on any server",
      ],
      opportunities: OpportunityCore.CATALOG.map((item) => ({
        id: item.id,
        title: item.title,
        organizer: item.organizer,
        scope: item.scope,
        modality: item.modality,
        location: item.location,
        domain_tags: [...item.domain_tags],
        deadline_utc: item.deadline_utc,
        prize_usd: item.prize_usd,
        prize_summary: item.prize_summary,
        has_free_credits: item.has_free_credits,
        estimated_hours: item.estimated_hours,
        official_url: item.official_url,
      })),
    };
  }

  getState() {
    const pub = this.getPublicCatalogState();
    const shortlistDetails = this.shortlist
      .map((id) => this.byId(id))
      .filter(Boolean)
      .map((o) => ({
        id: o.id,
        title: o.title,
        deadline_utc: o.deadline_utc,
        estimated_hours: o.estimated_hours,
        prize_usd: o.prize_usd,
      }));
    return {
      ...pub,
      shortlist: [...this.shortlist],
      shortlistDetails,
      shortlistTotalHours: shortlistDetails.reduce((acc, x) => acc + x.estimated_hours, 0),
      version: this.version,
      lockedCommitment: this.lockedCommitment ? structuredClone(this.lockedCommitment) : null,
    };
  }

  searchOpportunities(args = {}) {
    const scope = String(args.scope || "").trim().toLowerCase();
    const modality = String(args.modality || "").trim().toLowerCase();
    const tags = Array.isArray(args.domain_tags)
      ? args.domain_tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
      : [];
    const deadlineBefore = args.deadline_before ? parseIsoTime(args.deadline_before) : null;
    const minPrize = args.min_prize_usd !== undefined && args.min_prize_usd !== null
      ? Number(args.min_prize_usd)
      : 0;
    const freeCreditsOnly = Boolean(args.free_credits_only);
    const qTokens = String(args.query || "")
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length >= 2);

    const matched = OpportunityCore.CATALOG.filter((item) => {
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
        const hit = tags.some((tag) => itemTags.some((it) => it === tag || it.includes(tag)));
        if (!hit) return false;
      }
      if (deadlineBefore !== null && !Number.isNaN(deadlineBefore)) {
        if (parseIsoTime(item.deadline_utc) > deadlineBefore) return false;
      }
      if (Number(item.prize_usd) < minPrize) return false;
      if (freeCreditsOnly && !item.has_free_credits) return false;
      if (qTokens.length > 0) {
        const hay = [
          item.id,
          item.title,
          item.organizer,
          item.location,
          item.summary,
          ...item.domain_tags,
          ...item.perks_and_credits,
        ]
          .join(" ")
          .toLowerCase();
        if (!qTokens.every((tok) => hay.includes(tok))) return false;
      }
      return true;
    });

    matched.sort((a, b) => {
      const dt = parseIsoTime(a.deadline_utc) - parseIsoTime(b.deadline_utc);
      if (dt !== 0) return dt;
      return b.prize_usd - a.prize_usd;
    });

    return {
      ok: true,
      count: matched.length,
      dataset_version: DATASET_VERSION,
      dataset_sha256: DATASET_SHA256,
      opportunities: structuredClone(matched),
    };
  }

  checkEligibility(opportunityId, studentProfileInput) {
    const opp = this.byId(String(opportunityId || "").trim());
    if (!opp) {
      return {
        ok: false,
        reason: `Unknown opportunity_id "${opportunityId}".`,
        field: "opportunity_id",
      };
    }
    let profile = {};
    if (typeof studentProfileInput === "string") {
      try {
        profile = studentProfileInput.trim() ? JSON.parse(studentProfileInput) : {};
      } catch (_err) {
        return {
          ok: false,
          reason: "student_profile_json must be valid JSON.",
          field: "student_profile_json",
        };
      }
    } else if (studentProfileInput && typeof studentProfileInput === "object") {
      profile = studentProfileInput;
    }

    const rules = opp.eligibility;
    const degree = String(profile.degree_level || "undergrad").toLowerCase();
    const isStudent = profile.is_student !== undefined
      ? Boolean(profile.is_student)
      : ["high_school", "undergrad", "masters", "phd"].includes(degree);
    const country = String(profile.country || "GB").toUpperCase();
    const ukUniv = profile.uk_university !== undefined
      ? Boolean(profile.uk_university)
      : country === "GB" && isStudent;
    const university = String(profile.university || "").trim();
    const canInPerson = profile.can_attend_in_person !== undefined ? Boolean(profile.can_attend_in_person) : true;
    const remoteOnly = Boolean(profile.remote_only);
    const currentCity = String(profile.current_city || "London, UK");
    const teamSize = Number(profile.team_size ?? 1);
    const age = Number(profile.age ?? 20);

    const checks = [];
    let fails = 0;
    let warns = 0;

    if (age < rules.age_min) {
      fails += 1;
      checks.push({ criterion: "minimum_age", status: "FAIL", detail: `Age ${age} < minimum ${rules.age_min}.` });
    } else {
      checks.push({ criterion: "minimum_age", status: "PASS", detail: `Age ${age} >= ${rules.age_min}.` });
    }

    if (rules.student_only && !isStudent) {
      fails += 1;
      checks.push({ criterion: "student_status", status: "FAIL", detail: "Restricted to enrolled students." });
    } else if (!rules.degree_levels.includes("open") && !rules.degree_levels.includes(degree)) {
      fails += 1;
      checks.push({ criterion: "degree_level", status: "FAIL", detail: `Degree '${degree}' not in [${rules.degree_levels.join(", ")}].` });
    } else {
      checks.push({ criterion: "degree_level", status: "PASS", detail: `Degree '${degree}' is eligible.` });
    }

    if (!rules.countries_allowed.includes("GLOBAL") && !rules.countries_allowed.includes(country)) {
      fails += 1;
      checks.push({ criterion: "country_residency", status: "FAIL", detail: `Country '${country}' outside [${rules.countries_allowed.join(", ")}].` });
    } else {
      checks.push({ criterion: "country_residency", status: "PASS", detail: `Country '${country}' permitted.` });
    }

    if (rules.uk_university_only && !ukUniv) {
      fails += 1;
      checks.push({ criterion: "uk_university_enrollment", status: "FAIL", detail: "Requires UK university enrollment." });
    } else if (rules.specific_institution) {
      if (university && rules.specific_institution.toLowerCase().includes(university.toLowerCase())) {
        checks.push({ criterion: "institution_match", status: "PASS", detail: `Matches '${rules.specific_institution}'.` });
      } else if (rules.specific_institution.toLowerCase().includes("check required")) {
        warns += 1;
        checks.push({ criterion: "institution_match", status: "WARN", detail: `Conditional cohort note: ${rules.specific_institution}.` });
      } else {
        fails += 1;
        checks.push({ criterion: "institution_match", status: "FAIL", detail: `Requires '${rules.specific_institution}'.` });
      }
    }

    if (opp.modality === "in_person" || rules.requires_in_person_city) {
      if (remoteOnly || !canInPerson) {
        fails += 1;
        checks.push({ criterion: "modality_attendance", status: "FAIL", detail: `In-person required in ${rules.requires_in_person_city || opp.location}.` });
      } else if (
        rules.requires_in_person_city &&
        !currentCity.toLowerCase().includes(rules.requires_in_person_city.split(",")[0].trim().toLowerCase())
      ) {
        warns += 1;
        checks.push({ criterion: "modality_attendance", status: "WARN", detail: `Travel needed to ${rules.requires_in_person_city}.` });
      } else {
        checks.push({ criterion: "modality_attendance", status: "PASS", detail: "In-person attendance feasible." });
      }
    } else {
      checks.push({ criterion: "modality_attendance", status: "PASS", detail: `Modality '${opp.modality}' supports remote participation.` });
    }

    if (teamSize < rules.team_size_min) {
      warns += 1;
      checks.push({ criterion: "team_size", status: "WARN", detail: `Team size ${teamSize} below minimum ${rules.team_size_min}; recruit teammate(s).` });
    } else if (teamSize > rules.team_size_max) {
      fails += 1;
      checks.push({ criterion: "team_size", status: "FAIL", detail: `Team size ${teamSize} exceeds max ${rules.team_size_max}.` });
    } else {
      checks.push({ criterion: "team_size", status: "PASS", detail: `Team size ${teamSize} within [${rules.team_size_min}, ${rules.team_size_max}].` });
    }

    const verdict = fails > 0 ? "INELIGIBLE" : warns > 0 ? "CONDITIONAL" : "ELIGIBLE";
    const compatibilityScore = fails > 0 ? Math.max(0, 40 - fails * 20) : warns > 0 ? Math.max(60, 90 - warns * 12) : 100;

    return {
      ok: true,
      opportunity_id: opp.id,
      title: opp.title,
      deadline_utc: opp.deadline_utc,
      verdict,
      compatibility_score: compatibilityScore,
      checks,
      policy_notes: rules.notes,
      sha256_digest: opp.sha256_digest,
    };
  }

  planParallelSchedule(opportunityIds, blackoutDates = [], weeklyHours = 20, referenceDate = "2026-12-14") {
    const ids = Array.isArray(opportunityIds)
      ? opportunityIds.map((x) => String(x).trim()).filter(Boolean)
      : String(opportunityIds || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);

    if (!ids.length) {
      return { ok: false, reason: "Select at least one opportunity_id.", field: "opportunity_ids" };
    }
    const uniqueIds = [...new Set(ids)];
    for (const id of uniqueIds) {
      if (!this.byId(id)) {
        return { ok: false, reason: `Unknown opportunity_id "${id}".`, field: "opportunity_ids" };
      }
    }

    const weeklyCap = Math.max(2, Number(weeklyHours || 20));
    const dailyCap = weeklyCap / 7;
    const refDay = parseIsoDay(referenceDate);

    const blocked = new Set();
    const rawBlackouts = Array.isArray(blackoutDates) ? blackoutDates : [];
    for (const entry of rawBlackouts) {
      const text = String(entry || "").trim();
      if (!text) continue;
      const parts = text.includes("..") ? text.split("..") : [text, text];
      let cur = parseIsoDay(parts[0]);
      const end = parseIsoDay(parts[1] || parts[0]);
      let guard = 0;
      while (cur <= end && guard < 366) {
        blocked.add(cur);
        cur = addDays(cur, 1);
        guard += 1;
      }
    }

    const selected = uniqueIds
      .map((id) => this.byId(id))
      .sort((a, b) => parseIsoTime(a.deadline_utc) - parseIsoTime(b.deadline_utc));

    const collisions = [];
    for (let i = 0; i < selected.length; i += 1) {
      for (let j = i + 1; j < selected.length; j += 1) {
        const gapHours = Math.round(((parseIsoTime(selected[j].deadline_utc) - parseIsoTime(selected[i].deadline_utc)) / 3600000) * 10) / 10;
        if (gapHours <= 72) {
          collisions.push({
            severity: "HIGH",
            opportunity_a: selected[i].id,
            opportunity_b: selected[j].id,
            gap_hours: gapHours,
            advisory: `Deadlines are ${gapHours}h apart; freeze ${selected[i].id} 48h early.`,
          });
        } else if (gapHours <= 168) {
          collisions.push({
            severity: "MEDIUM",
            opportunity_a: selected[i].id,
            opportunity_b: selected[j].id,
            gap_hours: gapHours,
            advisory: `Same-week cluster (${gapHours}h apart); stagger demo video & QA.`,
          });
        }
      }
    }

    const blackoutConflicts = [];
    const executionBlocks = [];
    let totalRequired = 0;
    let latestDay = refDay;

    selected.forEach((opp, idx) => {
      totalRequired += opp.estimated_hours;
      const deadlineDay = parseIsoDay(opp.deadline_utc);
      if (deadlineDay > latestDay) latestDay = deadlineDay;

      if (opp.modality === "in_person" && blocked.has(parseIsoDay(opp.start_date))) {
        blackoutConflicts.push({
          opportunity_id: opp.id,
          title: opp.title,
          event_date: opp.start_date,
          severity: "BLOCKING",
          reason: `In-person event in ${opp.location} overlaps blackout date ${opp.start_date}.`,
        });
      }

      const bufferDays = 1 + (selected.length <= 3 ? Math.max(0, selected.length - 1 - idx) : idx === 0 ? 1 : 0);
      const freezeDay = addDays(deadlineDay, -bufferDays) < refDay ? refDay : addDays(deadlineDay, -bufferDays);
      const neededDays = Math.max(3, Math.ceil(opp.estimated_hours / Math.max(1.5, dailyCap * 0.85)));
      const workDays = [];
      let cursor = freezeDay;
      let guard = 0;
      while (workDays.length < neededDays && cursor >= refDay && guard < 365) {
        if (!blocked.has(cursor)) workDays.push(cursor);
        cursor = addDays(cursor, -1);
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
          { phase: "1. Spec, Onboarding & Credits", start: workDays[0], end: m1, hours: Math.round(opp.estimated_hours * 2) / 10 },
          { phase: "2. Core Build & Tests", start: m1, end: m2, hours: Math.round(opp.estimated_hours * 5.5) / 10 },
          { phase: "3. Video, QA & Early Submit", start: m2, end: workDays[workDays.length - 1], hours: Math.round(opp.estimated_hours * 2.5) / 10 },
        ],
      });
    });

    let activeDays = 0;
    let totalHorizon = 0;
    let d = refDay;
    while (d <= latestDay && totalHorizon < 400) {
      totalHorizon += 1;
      if (!blocked.has(d)) activeDays += 1;
      d = addDays(d, 1);
    }
    const capacityHours = Math.round(activeDays * dailyCap * 10) / 10;
    const utilizationPct = Math.round((totalRequired / Math.max(1, capacityHours)) * 1000) / 10;
    const feasible = utilizationPct <= 95 && blackoutConflicts.length === 0;

    return {
      ok: true,
      feasible,
      risk_level: blackoutConflicts.length
        ? "CRITICAL_BLACKOUT_CONFLICT"
        : utilizationPct > 100
          ? "OVER_CAPACITY"
          : utilizationPct > 80 || collisions.some((c) => c.severity === "HIGH")
            ? "ELEVATED_COLLISION_CLUSTER"
            : "HEALTHY",
      weekly_hours_budget: weeklyCap,
      active_non_blackout_days: activeDays,
      blocked_days_count: totalHorizon - activeDays,
      total_required_hours: totalRequired,
      available_capacity_hours: capacityHours,
      utilization_pct: utilizationPct,
      deadline_collisions: collisions,
      blackout_conflicts: blackoutConflicts,
      execution_blocks: executionBlocks,
    };
  }

  verifyFreshness(opportunityId) {
    const opp = this.byId(String(opportunityId || "").trim());
    if (!opp) {
      return { ok: false, reason: `Unknown opportunity_id "${opportunityId}".`, field: "opportunity_id" };
    }
    return {
      ok: true,
      opportunity_id: opp.id,
      title: opp.title,
      official_url: opp.official_url,
      spec_url: opp.spec_url,
      submission_platform: opp.submission_platform,
      status: opp.freshness.status,
      verified_at: opp.freshness.verified_at,
      agent_readability: opp.freshness.agent_readability,
      bot_gate_warning: opp.freshness.bot_gate_warning,
      has_free_credits: opp.has_free_credits,
      perks_and_credits: [...opp.perks_and_credits],
      sha256_digest: opp.sha256_digest,
      dataset_sha256: DATASET_SHA256,
    };
  }

  saveShortlist(ids) {
    if (!Array.isArray(ids) || ids.length > 10) {
      return {
        ok: false,
        reason: "Provide an array of 0 to 10 valid opportunity IDs.",
        field: "opportunity_ids",
      };
    }
    const clean = [];
    for (const raw of ids) {
      const id = String(raw || "").trim();
      if (!this.byId(id)) {
        return {
          ok: false,
          reason: `Unknown opportunity_id "${id}".`,
          field: "opportunity_ids",
        };
      }
      if (!clean.includes(id)) clean.push(id);
    }
    this.shortlist = clean;
    this.version += 1;
    this.notify();
    return {
      ok: true,
      shortlist: [...this.shortlist],
      version: this.version,
    };
  }

  checkCommitment(args) {
    if (!this.shortlist.length) {
      return {
        ok: false,
        reason: "Your shortlist is empty. Add at least one opportunity to the shortlist first.",
        field: "shortlist",
      };
    }
    const builderLabel = String(args?.builderLabel || "").trim();
    if (!builderLabel) {
      return {
        ok: false,
        reason: "Give a sprint label or builder handle to stamp on the commitment receipt.",
        field: "builderLabel",
      };
    }
    if (builderLabel.length > 80) {
      return {
        ok: false,
        reason: "builderLabel must be 80 characters or fewer.",
        field: "builderLabel",
      };
    }
    const weeklyHours = Number(args?.weeklyHours ?? 20);
    if (!Number.isFinite(weeklyHours) || weeklyHours < 4 || weeklyHours > 80) {
      return {
        ok: false,
        reason: "weeklyHours must be between 4 and 80.",
        field: "weeklyHours",
      };
    }
    const expectedVersion = Number(args?.expectedVersion);
    if (!Number.isInteger(expectedVersion) || expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `Shortlist changed since version ${expectedVersion} (current version is ${this.version}). Read website_get_radar_state again.`,
        field: "expectedVersion",
      };
    }
    const schedule = this.planParallelSchedule(this.shortlist, args?.blackoutDates || [], weeklyHours);
    if (!schedule.ok) {
      return schedule;
    }
    return {
      ok: true,
      builderLabel,
      weeklyHours,
      shortlist: [...this.shortlist],
      schedule,
    };
  }

  lockSprintCommitment(args) {
    const check = this.checkCommitment(args);
    if (!check.ok) {
      return check;
    }
    const code = `OPN-${String(this.version).padStart(3, "0")}-${DATASET_SHA256.slice(0, 6).toUpperCase()}`;
    this.lockedCommitment = {
      receiptCode: code,
      builderLabel: check.builderLabel,
      weeklyHours: check.weeklyHours,
      opportunityIds: [...check.shortlist],
      totalHours: check.schedule.total_required_hours,
      utilizationPct: check.schedule.utilization_pct,
      riskLevel: check.schedule.risk_level,
      datasetSha256: DATASET_SHA256,
      lockedAtUtc: new Date().toISOString(),
    };
    this.version += 1;
    this.notify();
    return {
      ok: true,
      commitment: structuredClone(this.lockedCommitment),
      version: this.version,
      // Private receipt verification token stored strictly in deny-by-default sly_data
      sly_data: {
        private_commitment_token: `${code}-PRIVATE-LOCAL`,
      },
    };
  }
}

export const App = {
  page: new OpportunityCore(),
};

if (typeof globalThis !== "undefined") {
  globalThis.__opportunityNodeApp = App;
}
