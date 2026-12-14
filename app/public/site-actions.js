// Registers OpportunityNode's local site operations with the Open Agentic Web browser runtime.
// Loaded through agent-manifest.json -> actions.module.
import { App } from "./site-core.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getRadarStateAction());
    actions.register(SiteActions.searchOpportunitiesAction());
    actions.register(SiteActions.checkEligibilityAction());
    actions.register(SiteActions.planParallelScheduleAction());
    actions.register(SiteActions.verifyFreshnessAction());
    actions.register(SiteActions.saveShortlistAction());
    actions.register(SiteActions.lockSprintCommitmentAction());
  }

  static getRadarStateAction() {
    return {
      name: "get_radar_state",
      description:
        "Read OpportunityNode's live catalog summary (45 verified 2026-2027 hackathons, fellowships and grants), today's UTC date, dataset SHA-256 digest, partner links, unsupported capabilities, current shortlist with its version number, and latest locked sprint commitment. Call it before answering about the shortlist or partner links, and again in the same turn before locking a sprint commitment.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static searchOpportunitiesAction() {
    return {
      name: "search_opportunities",
      description:
        "Search and filter verified 2026-2027 hackathons, research schemes, and student grants by scope, modality, domain_tags, deadline_before, min_prize_usd, free_credits_only, or keyword query. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          scope: {
            type: "string",
            enum: ["all", "global_online", "uk_london", "university_research", "europe", "apac_kr_online", "uk"],
            description: "Geographic scope filter.",
          },
          modality: {
            type: "string",
            enum: ["all", "online", "in_person", "hybrid"],
            description: "Attendance modality filter.",
          },
          domain_tags: {
            type: "array",
            maxItems: 6,
            items: { type: "string", maxLength: 40 },
            description: "Domain tags such as ai_agents, mcp, bci_neurotech, sports_analytics, spatial_xr, open_source, health_bio.",
          },
          deadline_before: {
            type: "string",
            maxLength: 32,
            description: "ISO date YYYY-MM-DD cutoff.",
          },
          min_prize_usd: {
            type: "number",
            minimum: 0,
            maximum: 2000000,
            description: "Minimum USD prize or stipend pool.",
          },
          query: {
            type: "string",
            maxLength: 120,
            description: "Free-text search keywords.",
          },
          free_credits_only: {
            type: "boolean",
            description: "True to require free LLM, cloud, or hardware perks.",
          },
        },
      },
      execute: (args) => App.page.searchOpportunities(args),
    };
  }

  static checkEligibilityAction() {
    return {
      name: "check_eligibility",
      description:
        "Deterministically check whether a visitor profile JSON satisfies an opportunity's degree, student, country, UK university, in-person, and team-size rules. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["opportunity_id", "student_profile_json"],
        properties: {
          opportunity_id: {
            type: "string",
            minLength: 3,
            maxLength: 64,
            description: "Exact opportunity id from website_search_opportunities or website_get_radar_state.",
          },
          student_profile_json: {
            type: "string",
            maxLength: 1000,
            description: "JSON string with degree_level, is_student, country, uk_university, university, can_attend_in_person, remote_only, team_size, age.",
          },
        },
      },
      execute: (args) => App.page.checkEligibility(args.opportunity_id, args.student_profile_json),
    };
  }

  static planParallelScheduleAction() {
    return {
      name: "plan_parallel_schedule",
      description:
        "Check deadline collisions (72h/7d clusters), travel blackout conflicts, weekly hours utilization, and staggered 3-phase execution blocks for a list of opportunity IDs. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["opportunity_ids"],
        properties: {
          opportunity_ids: {
            type: "array",
            minItems: 1,
            maxItems: 8,
            items: {
              type: "string",
              minLength: 3,
              maxLength: 64,
            },
            description: "Opportunity IDs to schedule together.",
          },
          blackout_dates: {
            type: "array",
            maxItems: 10,
            items: { type: "string", maxLength: 30 },
            description: "Optional ISO dates or YYYY-MM-DD..YYYY-MM-DD blackout ranges.",
          },
          weekly_hours: {
            type: "number",
            minimum: 4,
            maximum: 80,
            description: "Weekly hours available (default 20).",
          },
        },
      },
      execute: (args) =>
        App.page.planParallelSchedule(
          args.opportunity_ids,
          args.blackout_dates || [],
          args.weekly_hours ?? 20,
        ),
    };
  }

  static verifyFreshnessAction() {
    return {
      name: "verify_opportunity_freshness",
      description:
        "Inspect last verification timestamp, official URL, bot-gate warnings, API credit perks, and SHA-256 record digest for one opportunity. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["opportunity_id"],
        properties: {
          opportunity_id: {
            type: "string",
            minLength: 3,
            maxLength: 64,
            description: "Exact opportunity id.",
          },
        },
      },
      execute: (args) => App.page.verifyFreshness(args.opportunity_id),
    };
  }

  static saveShortlistAction() {
    return {
      name: "save_shortlist",
      description:
        "Call it only when the visitor asks to update, add to, or clear their visible opportunity shortlist on the page. Replaces the shortlist with the exact listed opportunity IDs and returns the new version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["opportunity_ids"],
        properties: {
          opportunity_ids: {
            type: "array",
            minItems: 0,
            maxItems: 10,
            items: {
              type: "string",
              minLength: 3,
              maxLength: 64,
            },
            description: "Exact list of shortlisted opportunity IDs.",
          },
        },
      },
      execute: (args) => App.page.saveShortlist(args.opportunity_ids),
    };
  }

  static lockSprintCommitmentAction() {
    return {
      name: "lock_sprint_commitment",
      description:
        "Lock a SHA-256 sprint commitment receipt for the current shortlist. First ask the visitor for their builderLabel and weeklyHours. In the turn you call it, first call website_get_radar_state and pass its latest version as expectedVersion. The browser asks the visitor to confirm before recording. Stores a private verification token in sly_data that is never exposed to models or peer sites.",
      effect: "irreversible",
      slyData: {
        reads: [],
        writes: ["private_commitment_token"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["builderLabel", "weeklyHours", "expectedVersion"],
        properties: {
          builderLabel: {
            type: "string",
            maxLength: 80,
            description: "Sprint label or handle supplied by the visitor.",
          },
          weeklyHours: {
            type: "number",
            minimum: 4,
            maximum: 80,
            description: "Weekly build hours confirmed by the visitor.",
          },
          blackoutDates: {
            type: "array",
            maxItems: 10,
            items: { type: "string", maxLength: 30 },
            description: "Optional YYYY-MM-DD..YYYY-MM-DD blackout ranges.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest shortlist version read from website_get_radar_state in this turn.",
          },
        },
      },
      execute: (args) => App.page.lockSprintCommitment(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
