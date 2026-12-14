import { App } from "./site-core.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getCalendarStateAction());
    actions.register(SiteActions.checkWindowAvailabilityAction());
    actions.register(SiteActions.setWeeklyFreeHoursAction());
    actions.register(SiteActions.holdCalendarBlockAction());
  }

  static getCalendarStateAction() {
    return {
      name: "get_calendar_state",
      description:
        "Read StudentCalendarPeer's coarse availability state, blackout ranges, held sprint blocks, current version, sly_data privacy status, and partner links while sealing visa_document_ref, exact_cumulative_gpa, and private_calendar_notes inside browser-local sly_data. Call it before answering about schedule capacity and in the same turn before holding a calendar block.",
      effect: "read",
      slyData: {
        reads: [],
        writes: ["visa_document_ref", "exact_cumulative_gpa", "private_calendar_notes"],
      },
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static checkWindowAvailabilityAction() {
    return {
      name: "check_window_availability",
      description:
        "Check whether a date window has enough free non-blackout hours for a hackathon sprint without exposing private calendar notes, GPA, or visa sly_data. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["start_date", "end_date", "required_hours"],
        properties: {
          start_date: {
            type: "string",
            maxLength: 16,
            description: "Window start date YYYY-MM-DD.",
          },
          end_date: {
            type: "string",
            maxLength: 16,
            description: "Window end date YYYY-MM-DD.",
          },
          required_hours: {
            type: "number",
            minimum: 1,
            maximum: 200,
            description: "Estimated hours needed.",
          },
        },
      },
      execute: (args) => App.page.checkWindowAvailability(args),
    };
  }

  static setWeeklyFreeHoursAction() {
    return {
      name: "set_weekly_free_hours",
      description:
        "Call it only when the visitor asks to change their weekly free build hours budget. Updates visible weeklyFreeHours and increments version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["weekly_free_hours"],
        properties: {
          weekly_free_hours: {
            type: "number",
            minimum: 2,
            maximum: 70,
            description: "New weekly free hours budget.",
          },
        },
      },
      execute: (args) => App.page.setWeeklyFreeHours(args.weekly_free_hours),
    };
  }

  static holdCalendarBlockAction() {
    return {
      name: "hold_calendar_block",
      description:
        "Reserve a sprint execution block on the student's local calendar vault after visitor confirmation. First call website_get_calendar_state in the same turn and pass its version as expectedVersion. Writes sealed_calendar_hold_secret into deny-by-default sly_data.",
      effect: "irreversible",
      slyData: {
        reads: [],
        writes: ["sealed_calendar_hold_secret"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["sprintTitle", "startDate", "endDate", "hoursCommitted", "expectedVersion"],
        properties: {
          sprintTitle: {
            type: "string",
            maxLength: 80,
            description: "Title of the hackathon sprint block.",
          },
          startDate: {
            type: "string",
            maxLength: 16,
            description: "Start date YYYY-MM-DD.",
          },
          endDate: {
            type: "string",
            maxLength: 16,
            description: "End date YYYY-MM-DD.",
          },
          hoursCommitted: {
            type: "number",
            minimum: 2,
            maximum: 120,
            description: "Committed hours.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest version from website_get_calendar_state in this turn.",
          },
        },
      },
      execute: (args) => App.page.holdCalendarBlock(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
