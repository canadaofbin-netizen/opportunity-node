// Public read-only actions OpportunityNode shares with any external Open Agentic Website
// via bridge/action-bridge.html (hidden cross-origin iframe, zero DOM dependency).
import { OpportunityCore } from "../site-core.js";

const bridgeStore = new OpportunityCore();

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getRadarStateAction());
    actions.register(BridgeActions.searchOpportunitiesAction());
    actions.register(BridgeActions.checkEligibilityAction());
    actions.register(BridgeActions.planParallelScheduleAction());
    actions.register(BridgeActions.verifyFreshnessAction());
  }

  static getRadarStateAction() {
    return {
      name: "get_radar_state",
      description:
        "Read OpportunityNode's public catalog summary (45 verified 2026-2027 hackathons, fellowships and grants), today's UTC date, dataset SHA-256 digest, and official partner links. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => bridgeStore.getPublicCatalogState(),
    };
  }

  static searchOpportunitiesAction() {
    return {
      name: "search_opportunities",
      description:
        "Search and filter OpportunityNode's 45 verified 2026-2027 hackathons, research schemes, and student grants. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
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
            description: "Domain tags.",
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
            description: "Minimum USD prize pool.",
          },
          query: {
            type: "string",
            maxLength: 120,
            description: "Search keywords.",
          },
          free_credits_only: {
            type: "boolean",
            description: "True to require free API/cloud credits.",
          },
        },
      },
      execute: (args) => bridgeStore.searchOpportunities(args),
    };
  }

  static checkEligibilityAction() {
    return {
      name: "check_eligibility",
      description:
        "Check eligibility rules for one opportunity against an anonymous profile JSON. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["opportunity_id", "student_profile_json"],
        properties: {
          opportunity_id: {
            type: "string",
            minLength: 3,
            maxLength: 64,
            description: "Exact opportunity id.",
          },
          student_profile_json: {
            type: "string",
            maxLength: 1000,
            description: "Anonymous eligibility criteria JSON.",
          },
        },
      },
      execute: (args) => bridgeStore.checkEligibility(args.opportunity_id, args.student_profile_json),
    };
  }

  static planParallelScheduleAction() {
    return {
      name: "plan_parallel_schedule",
      description:
        "Compute deadline collisions, blackout conflicts, and staggered 3-phase execution blocks across opportunity IDs. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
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
            description: "Opportunity IDs to schedule.",
          },
          blackout_dates: {
            type: "array",
            maxItems: 10,
            items: { type: "string", maxLength: 30 },
            description: "Optional YYYY-MM-DD..YYYY-MM-DD blackout ranges.",
          },
          weekly_hours: {
            type: "number",
            minimum: 4,
            maximum: 80,
            description: "Available weekly hours.",
          },
        },
      },
      execute: (args) =>
        bridgeStore.planParallelSchedule(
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
        "Return verification timestamp, official URL, bot-gate warnings, perks, and SHA-256 record digest. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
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
      execute: (args) => bridgeStore.verifyFreshness(args.opportunity_id),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
