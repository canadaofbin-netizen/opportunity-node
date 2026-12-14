// Public privacy-preserving reads StudentCalendarPeer shares across origins via bridge/action-bridge.html.
// Hydrates live coarse {weeklyFreeHours, heldBlocks, version} from same-origin localStorage on every query,
// while never reading or exposing private notes, visa_document_ref, or exact_cumulative_gpa (sealed in sly_data).
import { StudentCalendarCore } from "../site-core.js";

export const bridgeVault = new StudentCalendarCore();

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getCalendarStateAction());
    actions.register(BridgeActions.checkWindowAvailabilityAction());
  }

  static getCalendarStateAction() {
    return {
      name: "get_calendar_state",
      description:
        "Read coarse anonymous degree/country tier, weekly free hours, and blackout date windows (zero PII or private calendar notes). Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => bridgeVault.getCoarsePublicState(),
    };
  }

  static checkWindowAvailabilityAction() {
    return {
      name: "check_window_availability",
      description:
        "Check YES/NO free-hour capacity for a date window without exposing private calendar events or sly_data. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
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
            description: "Estimated hours required.",
          },
        },
      },
      execute: (args) => bridgeVault.checkWindowAvailability(args),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
