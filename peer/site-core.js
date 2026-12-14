// StudentCalendarPeer — Companion Open Agentic Website (Personal Schedule & sly_data Privacy Vault).
// Shares ONLY coarse YES/NO window availability & anonymous degree tier across bridge/bridge-actions.js,
// persisting coarse {weeklyFreeHours, heldBlocks, version} in same-origin localStorage for live cross-frame
// bridge synchronization while sealing visa_document_ref, exact_cumulative_gpa, and private_calendar_notes
// strictly inside browser-memory Neuro SAN sly_data (never written to localStorage or exposed to LLMs/peers).

function parseDay(s) {
  return String(s || "").trim().slice(0, 10);
}

function addDays(iso, delta) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_WEEKLY_FREE_HOURS = 24;
const DEFAULT_HELD_BLOCKS = [
  {
    blockCode: "CAL-001",
    sprintTitle: "NFL Big Data Bowl Final Modeling",
    startDate: "2026-12-26",
    endDate: "2027-01-04",
    hoursCommitted: 22,
  },
];

export class StudentCalendarCore {
  static COARSE_STORAGE_KEY = "student_calendar_peer.coarse_state.v1";

  static PARTNER_LINKS = [
    {
      name: "OpportunityNode Radar",
      networkUrl: "https://canadaofbin-netizen.github.io/opportunity-node/opportunity_node",
      href: "../index.html",
      purpose: "Discover, eligibility-check, and parallel-schedule 45 verified 2026-2027 hackathons and grants.",
    },
  ];

  constructor() {
    this.weeklyFreeHours = DEFAULT_WEEKLY_FREE_HOURS;
    this.coarseProfile = {
      degree_level: "undergrad",
      is_student: true,
      country: "GB",
      uk_university: true,
      team_size: 1,
    };
    this.blackoutWindows = [
      { id: "blk-winter-travel", start: "2026-12-16", end: "2026-12-23", category: "overseas_travel" },
      { id: "blk-term2-quiz", start: "2027-01-19", end: "2027-01-21", category: "academic_assessment" },
    ];
    this.heldBlocks = structuredClone(DEFAULT_HELD_BLOCKS);
    this.version = 1;

    // Synthetic private vault values returned ONLY inside sly_data on local getState(),
    // stripped from LLM receipts by ActionRegistry/runner, never persisted to localStorage,
    // and never touched by getCoarsePublicState() or bridge/bridge-actions.js.
    this.privateSlyVault = {
      visa_document_ref: "SYNTHETIC-UK-STUDENT-VISA-TIER4-DEMO-9041",
      exact_cumulative_gpa: "3.92/4.00 (First-Class Honours Equivalent — Synthetic Demo)",
      private_calendar_notes: "SYNTHETIC-DEMO: PSYC0012 seminar prep & GP checkup (sealed local vault)",
    };

    this.privateVaultMeta = {
      sealedSlyDataKeys: ["visa_document_ref", "exact_cumulative_gpa", "private_calendar_notes"],
      hasSealedVisaRef: true,
      hasSealedExactGpa: true,
      hasSealedPrivateNotes: true,
      slyDataPolicy: "deny-by-default (to_downstream.sly_data = false)",
    };

    this.listeners = new Set();
    this.hydrateFromStorage();

    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("storage", (ev) => {
        if (!ev || ev.key === null || ev.key === StudentCalendarCore.COARSE_STORAGE_KEY) {
          this.hydrateFromStorage();
          this.notify();
        }
      });
    }
  }

  _getStorage() {
    try {
      return typeof globalThis !== "undefined" && globalThis.localStorage ? globalThis.localStorage : null;
    } catch (_err) {
      return null;
    }
  }

  hydrateFromStorage() {
    const storage = this._getStorage();
    if (!storage) return false;
    try {
      const raw = storage.getItem(StudentCalendarCore.COARSE_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return false;

      if (Number.isFinite(parsed.weeklyFreeHours) && parsed.weeklyFreeHours >= 2 && parsed.weeklyFreeHours <= 70) {
        this.weeklyFreeHours = Number(parsed.weeklyFreeHours);
      }
      if (Array.isArray(parsed.heldBlocks)) {
        const sanitizedBlocks = [];
        for (const item of parsed.heldBlocks) {
          if (!item || typeof item !== "object") continue;
          const startDate = parseDay(item.startDate);
          const endDate = parseDay(item.endDate);
          const hoursCommitted = Number(item.hoursCommitted);
          if (!startDate || !endDate || endDate < startDate || !Number.isFinite(hoursCommitted)) continue;
          sanitizedBlocks.push({
            blockCode: String(item.blockCode || `CAL-${String(sanitizedBlocks.length + 1).padStart(3, "0")}`).slice(0, 24),
            sprintTitle: String(item.sprintTitle || "Sprint Block").slice(0, 80),
            startDate,
            endDate,
            hoursCommitted,
          });
        }
        this.heldBlocks = sanitizedBlocks;
      }
      if (Number.isInteger(parsed.version) && parsed.version >= 1) {
        this.version = parsed.version;
      }
      return true;
    } catch (_err) {
      return false;
    }
  }

  persistCoarseState() {
    const storage = this._getStorage();
    if (!storage) return false;
    try {
      // Strictly persist ONLY coarse schedule state — never privateSlyVault / sly_data!
      const payload = {
        weeklyFreeHours: this.weeklyFreeHours,
        heldBlocks: structuredClone(this.heldBlocks),
        version: this.version,
      };
      storage.setItem(StudentCalendarCore.COARSE_STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (_err) {
      return false;
    }
  }

  resetToDefaults() {
    this.weeklyFreeHours = DEFAULT_WEEKLY_FREE_HOURS;
    this.heldBlocks = structuredClone(DEFAULT_HELD_BLOCKS);
    this.version = 1;
    const storage = this._getStorage();
    if (storage) {
      try {
        storage.removeItem(StudentCalendarCore.COARSE_STORAGE_KEY);
      } catch (_err) {
        // ignore storage removal errors
      }
    }
    this.notify();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) {
      try {
        fn(this.getState());
      } catch (_e) {
        // ignore UI listener errors
      }
    }
  }

  getCoarsePublicState() {
    this.hydrateFromStorage();
    const today = new Date().toISOString().slice(0, 10);
    return {
      siteName: "StudentCalendarPeer",
      todayIso: today,
      weeklyFreeHours: this.weeklyFreeHours,
      heldBlocksCount: this.heldBlocks.length,
      version: this.version,
      coarseEligibilityTier: structuredClone(this.coarseProfile),
      blackoutRanges: this.blackoutWindows.map((w) => ({
        start: w.start,
        end: w.end,
        category: w.category,
      })),
      partners: structuredClone(StudentCalendarCore.PARTNER_LINKS),
      privacyGuarantee:
        "Bridge shares only coarse window availability (YES/NO + net free hours) and anonymous degree/country tier. Exact GPA, visa document IDs, and private calendar notes stay sealed inside browser-local sly_data.",
      cannotDo: [
        "Cannot expose private exam notes, exact GPA, or visa IDs to external agents",
        "Cannot modify external Google/Outlook calendars directly",
        "Cannot auto-register on external hackathon websites",
      ],
    };
  }

  getState() {
    const coarse = this.getCoarsePublicState();
    return {
      ...coarse,
      heldBlocks: structuredClone(this.heldBlocks),
      privateVaultStatus: structuredClone(this.privateVaultMeta),
      version: this.version,
      sly_data: structuredClone(this.privateSlyVault),
    };
  }

  checkWindowAvailability(args = {}) {
    this.hydrateFromStorage();
    const start = parseDay(args.start_date || "2026-12-24");
    const end = parseDay(args.end_date || "2027-01-10");
    const requiredHours = Number(args.required_hours ?? 20);
    if (!start || !end || end < start) {
      return {
        ok: false,
        reason: "Provide valid ISO dates start_date <= end_date (YYYY-MM-DD).",
        field: "start_date",
      };
    }

    const blockedSet = new Set();
    for (const w of this.blackoutWindows) {
      let cur = w.start;
      let guard = 0;
      while (cur <= w.end && guard < 366) {
        blockedSet.add(cur);
        cur = addDays(cur, 1);
        guard += 1;
      }
    }

    let totalDays = 0;
    let activeDays = 0;
    let overlapDays = 0;
    let cur = start;
    while (cur <= end && totalDays < 366) {
      totalDays += 1;
      if (blockedSet.has(cur)) {
        overlapDays += 1;
      } else {
        activeDays += 1;
      }
      cur = addDays(cur, 1);
    }

    const grossFreeHours = Math.round(activeDays * (this.weeklyFreeHours / 7) * 10) / 10;
    let committedOverlapHours = 0;
    for (const blk of this.heldBlocks) {
      if (blk.endDate < start || blk.startDate > end) continue;
      let blockActiveDays = 0;
      let overlapActiveDays = 0;
      let d = blk.startDate;
      let guard = 0;
      while (d <= blk.endDate && guard < 366) {
        if (!blockedSet.has(d)) {
          blockActiveDays += 1;
          if (d >= start && d <= end) {
            overlapActiveDays += 1;
          }
        }
        d = addDays(d, 1);
        guard += 1;
      }
      committedOverlapHours += (overlapActiveDays / Math.max(1, blockActiveDays)) * blk.hoursCommitted;
    }

    const roundedCommittedOverlap = Math.round(committedOverlapHours * 10) / 10;
    const netFreeHours = Math.max(0, Math.round((grossFreeHours - committedOverlapHours) * 10) / 10);
    const fitsBudget = netFreeHours >= requiredHours;

    return {
      ok: true,
      window: { start_date: start, end_date: end },
      required_hours: requiredHours,
      active_non_blackout_days: activeDays,
      blackout_overlap_days: overlapDays,
      gross_free_hours: grossFreeHours,
      committed_overlap_hours: roundedCommittedOverlap,
      net_free_hours: netFreeHours,
      fits_budget: fitsBudget,
      verdict: fitsBudget ? "AVAILABLE" : "INSUFFICIENT_FREE_HOURS",
      sly_data_leaked: false,
    };
  }

  setWeeklyFreeHours(hours) {
    this.hydrateFromStorage();
    const val = Number(hours);
    if (!Number.isFinite(val) || val < 2 || val > 70) {
      return {
        ok: false,
        reason: "weekly_free_hours must be between 2 and 70.",
        field: "weekly_free_hours",
      };
    }
    this.weeklyFreeHours = val;
    this.version += 1;
    this.persistCoarseState();
    this.notify();
    return {
      ok: true,
      weeklyFreeHours: this.weeklyFreeHours,
      version: this.version,
    };
  }

  checkHoldBlock(args = {}) {
    this.hydrateFromStorage();
    const sprintTitle = String(args.sprintTitle || "").trim();
    if (!sprintTitle || sprintTitle.length > 80) {
      return {
        ok: false,
        reason: "Provide a sprintTitle up to 80 characters.",
        field: "sprintTitle",
      };
    }
    const startDate = parseDay(args.startDate);
    const endDate = parseDay(args.endDate);
    if (!startDate || !endDate || endDate < startDate) {
      return {
        ok: false,
        reason: "Provide valid startDate <= endDate (YYYY-MM-DD).",
        field: "startDate",
      };
    }
    const hoursCommitted = Number(args.hoursCommitted);
    if (!Number.isFinite(hoursCommitted) || hoursCommitted < 2 || hoursCommitted > 120) {
      return {
        ok: false,
        reason: "hoursCommitted must be between 2 and 120.",
        field: "hoursCommitted",
      };
    }
    const expectedVersion = Number(args.expectedVersion);
    if (!Number.isInteger(expectedVersion) || expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `Calendar state changed since version ${expectedVersion} (current version ${this.version}). Call website_get_calendar_state again.`,
        field: "expectedVersion",
      };
    }
    return { ok: true, sprintTitle, startDate, endDate, hoursCommitted };
  }

  holdCalendarBlock(args = {}) {
    const check = this.checkHoldBlock(args);
    if (!check.ok) return check;
    const blockCode = `CAL-${String(this.heldBlocks.length + 1).padStart(3, "0")}`;
    const record = {
      blockCode,
      sprintTitle: check.sprintTitle,
      startDate: check.startDate,
      endDate: check.endDate,
      hoursCommitted: check.hoursCommitted,
    };
    this.heldBlocks.push(record);
    this.version += 1;
    this.persistCoarseState();
    this.notify();
    return {
      ok: true,
      heldBlock: structuredClone(record),
      version: this.version,
      sly_data: {
        sealed_calendar_hold_secret: `${blockCode}-SEALED-VAULT`,
      },
    };
  }
}

export const App = {
  page: new StudentCalendarCore(),
};

if (typeof globalThis !== "undefined") {
  globalThis.__studentCalendarPeerApp = App;
}
