import { describe, expect, it } from "vitest";
import {
  DATASET_SHA256,
  OPPORTUNITIES_CATALOG,
} from "./generated/catalog";
import {
  answerAskClient,
  checkEligibilityClient,
  executeStaticMcpJsonRpc,
  generateClientOtariSnippets,
  planParallelScheduleClient,
  resolveClientOtariBaseUrl,
  searchOpportunitiesClient,
  verifyFreshnessClient,
} from "./clientEngine";

describe("OpportunityNode Static GitHub Pages Client-Side Engine", () => {
  it("loads 45 sanitized verified opportunities with SHA-256 provenance", () => {
    expect(OPPORTUNITIES_CATALOG.length).toBe(45);
    expect(DATASET_SHA256).toHaveLength(64);
    const blob = JSON.stringify(OPPORTUNITIES_CATALOG).toLowerCase();
    expect(blob).not.toContain("@gmail.com");
    expect(blob).not.toContain("@ucl.ac.uk");
    expect(blob).not.toContain("sharepoint.com");
  });

  it("handles MCP JSON-RPC 2.0 initialize, tools/list, and tools/call in static mode", () => {
    const init = executeStaticMcpJsonRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18" },
    });
    expect(init.result?.protocolVersion).toBe("2025-06-18");

    const list = executeStaticMcpJsonRpc({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    expect(list.result?.tools).toHaveLength(4);

    const searchCall = executeStaticMcpJsonRpc({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "search_opportunities",
        arguments: { domain_tags: ["bci_neurotech"] },
      },
    });
    const sc = searchCall.result?.structuredContent as { count: number };
    expect(sc.count).toBeGreaterThanOrEqual(4);
  });

  it("evaluates student eligibility across eligible, conditional, and ineligible cases", () => {
    const ukProfile = {
      degree_level: "undergrad",
      is_student: true,
      country: "GB",
      uk_university: true,
      university: "University College London",
      can_attend_in_person: true,
      remote_only: false,
      current_city: "London, UK",
      team_size: 1,
      age: 20,
    };

    const elig = checkEligibilityClient("open-agentic-web-2027", ukProfile);
    expect(elig.verdict).toBe("ELIGIBLE");
    expect(elig.compatibility_score).toBe(100);

    const cond = checkEligibilityClient("imperial-ai-ventures-2027", ukProfile);
    expect(cond.verdict).toBe("CONDITIONAL");

    const inelig = checkEligibilityClient("ukri-turing-ug-placement-2027", {
      ...ukProfile,
      degree_level: "phd",
      country: "US",
      uk_university: false,
    });
    expect(inelig.verdict).toBe("INELIGIBLE");
  });

  it("solves parallel schedules, detects <=72h deadline collisions, and flags blackout conflicts", () => {
    const plan = planParallelScheduleClient(
      ["nfl-big-data-bowl-2027", "open-agentic-web-2027", "cloud9-jetbrains-2027"],
      ["2026-12-16..2026-12-23"],
      30,
      "2026-12-14",
    );
    expect(plan.ok).toBe(true);
    expect(plan.blocked_days_count).toBe(8);
    expect(plan.deadline_collisions?.some((c) => c.severity === "HIGH")).toBe(true);
    expect(plan.execution_blocks).toHaveLength(3);

    const conflictPlan = planParallelScheduleClient(
      ["hackception-london-2027"],
      ["2027-01-29..2027-01-31"],
      20,
      "2026-12-14",
    );
    expect(conflictPlan.feasible).toBe(false);
    expect(conflictPlan.risk_level).toBe("CRITICAL_BLACKOUT_CONFLICT");
  });

  it("verifies freshness, synthesizes /ask citations, and resolves Mozilla Otari US/EU URLs", () => {
    const fresh = verifyFreshnessClient("open-agentic-web-2027");
    expect(fresh.ok).toBe(true);
    expect(fresh.sha256_digest).toHaveLength(64);

    const askRes = answerAskClient("Find online AI agent hackathons with free credits", "Winter sprint");
    expect(askRes.citations.length).toBeGreaterThanOrEqual(3);
    expect(askRes.markdown).toContain("OpportunityNode Agentic Answer");

    expect(resolveClientOtariBaseUrl("otk_" + "v1_eu_mock")).toBe("https://eu.api.otari.ai/api/v1");
    expect(resolveClientOtariBaseUrl("otk_" + "v1_us_mock")).toBe("https://api.otari.ai/api/v1");
    expect(resolveClientOtariBaseUrl("", "http://127.0.0.1:8042/v1")).toBe("http://127.0.0.1:8042/api/v1");

    const snips = generateClientOtariSnippets("https://example.org/opportunity-node");
    expect(snips.claude_code).toContain("https://example.org/opportunity-node/mcp");
    expect(snips.wwaw_peer).toContain("https://example.org/opportunity-node/opportunity_node");
  });

  it("filters UK and free-credit tracks accurately", () => {
    const res = searchOpportunitiesClient({ scope: "uk", free_credits_only: true });
    expect(res.count).toBeGreaterThan(5);
    expect(res.opportunities.every((o) => o.has_free_credits)).toBe(true);
  });
});
