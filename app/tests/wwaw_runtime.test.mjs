// Official Worldwide Agentic Web MVP Profile 0.3 runtime & action-bridge verification tests.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { ActionRegistry } from "../public/runtime/actions.js";
import { parseHocon } from "../public/runtime/hocon.js";
import { AgentNetwork, validateNetwork } from "../public/runtime/kernel.js";
import { runAgent } from "../public/runtime/runner.js";
import { TraceBus } from "../public/runtime/trace.js";
import { App } from "../public/site-core.js";
import { registerActions as registerSiteActions } from "../public/site-actions.js";
import { registerActions as registerBridgeActions } from "../public/bridge/bridge-actions.js";

const BASE = "http://127.0.0.1:18201";

class ScriptedModel {
  constructor(steps) {
    this.steps = steps;
    this.calls = [];
  }

  async chat(request) {
    this.calls.push({
      tools: Array.from(request.tools || []),
      messages: Array.from(request.messages || []),
    });
    const step = this.steps[this.calls.length - 1];
    if (!step) {
      throw new Error(`ScriptedModel ran out of steps after ${this.steps.length} replies.`);
    }
    if (step.tool) {
      return {
        content: "",
        toolCalls: [
          {
            id: `call-${this.calls.length}`,
            type: "function",
            function: {
              name: step.tool,
              arguments: JSON.stringify(step.arguments || {}),
            },
          },
        ],
      };
    }
    return {
      content: step.text,
      toolCalls: [],
    };
  }
}

test("published opportunity_node.network.json validates cleanly and matches manifest", async () => {
  const manifest = JSON.parse(await readFile(new URL("../public/agent-manifest.json", import.meta.url), "utf8"));
  const netText = await readFile(new URL("../public/opportunity_node.network.json", import.meta.url), "utf8");
  const config = parseHocon(netText);
  const network = new AgentNetwork(config, "opportunity_node");
  const validation = validateNetwork(network);
  assert.deepEqual(validation.errors, []);
  assert.equal(network.findFrontMan(), manifest.networks[0].front_man);
});

test("site-actions.js registers all 7 manifest agentTools and enforces optimistic concurrency & sly_data isolation", async () => {
  const manifest = JSON.parse(await readFile(new URL("../public/agent-manifest.json", import.meta.url), "utf8"));
  const registry = new ActionRegistry();
  const scope = { base: BASE, network: "opportunity_node" };
  registerSiteActions({
    register: (def) => registry.register(scope, def),
  });

  const registeredNames = registry.catalog(scope).map((e) => e.name);
  assert.deepEqual(registeredNames.sort(), [...manifest.actions.agentTools].sort());

  // 1. Write action save_shortlist increments version
  const vBefore = App.page.version;
  const saveEntry = registry.catalog(scope).find((e) => e.name === "save_shortlist");
  const savePlan = registry.prepare({
    kind: "action",
    action: saveEntry.ref,
    arguments: { opportunity_ids: ["open-agentic-web-2027", "cloud9-jetbrains-2027"] },
  });
  const [saveReceipt] = await registry.execute(savePlan, async () => true, "test-turn-1");
  assert.equal(saveReceipt.status, "succeeded");
  assert.equal(saveReceipt.result.ok, true);
  assert.equal(App.page.version, vBefore + 1);

  // 2. Stale expectedVersion refusal on irreversible lock_sprint_commitment
  const lockEntry = registry.catalog(scope).find((e) => e.name === "lock_sprint_commitment");
  const stalePlan = registry.prepare({
    kind: "action",
    action: lockEntry.ref,
    arguments: {
      builderLabel: "TestSprint",
      weeklyHours: 22,
      expectedVersion: vBefore,
    },
  });
  const [staleReceipt] = await registry.execute(stalePlan, async () => true, "test-turn-2");
  assert.equal(staleReceipt.status, "succeeded");
  assert.equal(staleReceipt.result.ok, false);
  assert.match(staleReceipt.result.reason, /Shortlist changed/);

  // 3. Approved irreversible commitment stores private_commitment_token in slyData and strips it from model result
  const validPlan = registry.prepare({
    kind: "action",
    action: lockEntry.ref,
    arguments: {
      builderLabel: "TestSprint",
      weeklyHours: 24,
      expectedVersion: App.page.version,
    },
  });
  const [validReceipt] = await registry.execute(validPlan, async () => true, "test-turn-3");
  assert.equal(validReceipt.status, "succeeded");
  assert.equal(validReceipt.result.ok, true);
  assert.equal("sly_data" in validReceipt.result, false);
  assert.match(String(validReceipt.slyData?.private_commitment_token || ""), /^OPN-.*-PRIVATE-LOCAL$/);
});

test("bridge/bridge-actions.js shares 5 public read-only actions with callerOrigins=['*'] and zero writes", () => {
  const capturedDefs = [];
  const bridgeRegistry = new ActionRegistry();
  const scope = { base: BASE, network: "opportunity_node" };
  registerBridgeActions({
    register: (def) => {
      capturedDefs.push(def);
      bridgeRegistry.register(scope, def);
    },
  });
  assert.equal(capturedDefs.length, 5);
  for (const def of capturedDefs) {
    assert.equal(def.effect, "read");
    assert.equal(def.availability, "bridge");
    assert.deepEqual(def.callerOrigins, ["*"]);
  }
});

test("runAgent executes 2-agent delegation and website_search_opportunities with ScriptedModel under 16k prompt budget", async () => {
  const manifest = JSON.parse(await readFile(new URL("../public/agent-manifest.json", import.meta.url), "utf8"));
  const netText = await readFile(new URL("../public/opportunity_node.network.json", import.meta.url), "utf8");
  const network = new AgentNetwork(parseHocon(netText), "opportunity_node");
  const registry = new ActionRegistry();
  const scope = { base: BASE, network: "opportunity_node" };
  registerSiteActions({
    register: (def) => registry.register(scope, def),
  });

  const model = new ScriptedModel([
    {
      tool: "website_search_opportunities",
      arguments: { scope: "global_online", free_credits_only: true },
    },
    {
      text: "Found verified global online opportunities with free credits including Open Agentic Web Challenge.",
    },
  ]);

  const ctx = {
    network,
    manifest,
    actions: registry,
    baseOrigin: BASE,
    displayOrigin: new URL(BASE).host,
    trace: new TraceBus(),
    isTop: true,
    frontMan: network.findFrontMan(),
    history: [],
    llm: model,
    confirmWebsiteActions: async () => true,
  };

  const reply = await runAgent(ctx, "opportunity_concierge", "Find global online hackathons with free credits");
  assert.match(String(reply.text || reply), /Open Agentic Web Challenge/);
  assert.equal(model.calls.length, 2);

  // Verify system prompt + tool definitions fit inside the 16,000-character call budget
  const firstCall = model.calls[0];
  const systemChars = JSON.stringify(firstCall.messages).length;
  const toolsChars = JSON.stringify(firstCall.tools).length;
  assert.ok(
    systemChars + toolsChars < 16000,
    `Prompt + tools (${systemChars + toolsChars} chars) exceeded 16,000-char budget`,
  );
});

test("adaptCoHostedPeer dynamically rewrites peer URLs and engine.resolveRemote() succeeds on arbitrary repo slugs & non-18203 origins", async () => {
  const { Engine } = await import("../public/runtime/engine.js");
  const { AssistantMount } = await import("../public/site.js");
  const { PeerPageUI } = await import("../../peer_calendar_node/site.js");

  const mainManifestText = await readFile(new URL("../public/agent-manifest.json", import.meta.url), "utf8");
  const mainNetText = await readFile(new URL("../public/opportunity_node.network.json", import.meta.url), "utf8");
  const peerManifestText = await readFile(new URL("../../peer_calendar_node/agent-manifest.json", import.meta.url), "utf8");
  const peerNetText = await readFile(new URL("../../peer_calendar_node/student_calendar_peer.network.json", import.meta.url), "utf8");
  const linksText = JSON.stringify({ version: 1, networks: {} });

  // Simulate deploying under an arbitrary GitHub Pages repo slug on a non-18203 host!
  const customBase = "https://example-judge.github.io/custom-repo-slug/";
  const customPeerBase = "https://example-judge.github.io/custom-repo-slug/peer/";

  const mainManifestObj = JSON.parse(mainManifestText);
  delete mainManifestObj.actions;
  const peerManifestObj = JSON.parse(peerManifestText);
  delete peerManifestObj.actions;

  const urlTable = new Map([
    [`${customBase}agent-manifest.json`, JSON.stringify(mainManifestObj)],
    [`${customBase}opportunity_node.network.json`, mainNetText],
    [`${customBase}links.json`, linksText],
    [`${customPeerBase}agent-manifest.json`, JSON.stringify(peerManifestObj)],
    [`${customPeerBase}student_calendar_peer.network.json`, peerNetText],
    [`${customPeerBase}links.json`, linksText],
  ]);

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(String(input)).href;
    if (urlTable.has(url)) {
      return new Response(urlTable.get(url), {
        status: 200,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "access-control-allow-origin": "*",
        },
      });
    }
    return new Response("Not found", { status: 404 });
  };

  try {
    // 1. Boot main Engine on customBase, adapt co-hosted peer, and verify resolveRemote("./peer/student_calendar_peer")
    const mainEngine = new Engine({ originUrl: customBase });
    await mainEngine.loadTop();
    const adaptedPeerUrl = AssistantMount.adaptCoHostedPeer(mainEngine, customBase);
    assert.equal(adaptedPeerUrl, "https://example-judge.github.io/custom-repo-slug/peer/student_calendar_peer");
    assert.ok(mainEngine.runtimeAllowedPeers.has("https://example-judge.github.io"));
    const frontAgent = mainEngine.top.network.getAgentSpec("opportunity_concierge");
    assert.ok(frontAgent.tools.includes(adaptedPeerUrl));
    assert.equal(mainEngine.top.network.linkLabels[adaptedPeerUrl], "StudentCalendarPeer Privacy Vault");

    const peerSession = await mainEngine.resolveRemote(adaptedPeerUrl, [], null, mainEngine.top.manifest, mainEngine.top.base);
    assert.equal(peerSession.network.name, "student_calendar_peer");
    assert.equal(peerSession.network.findFrontMan(), "calendar_steward");

    // 2. Boot peer Engine on customPeerBase, adapt parent main URL, and verify resolveRemote("../opportunity_node")
    const peerEngine = new Engine({ originUrl: customPeerBase });
    await peerEngine.loadTop();
    const adaptedMainUrl = PeerPageUI.adaptCoHostedPeer(peerEngine, customPeerBase);
    assert.equal(adaptedMainUrl, "https://example-judge.github.io/custom-repo-slug/opportunity_node");
    const mainSession = await peerEngine.resolveRemote(adaptedMainUrl, [], null, peerEngine.top.manifest, peerEngine.top.base);
    assert.equal(mainSession.network.name, "opportunity_node");
    assert.equal(mainSession.network.findFrontMan(), "opportunity_concierge");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("StudentCalendarPeer enforces Neuro SAN sly_data stripping, accurate overlap proration, and localStorage cross-frame bridge sync", async () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      store.set(String(k), String(v));
    },
    removeItem: (k) => {
      store.delete(String(k));
    },
    clear: () => {
      store.clear();
    },
  };

  try {
    const { App: peerApp, StudentCalendarCore } = await import("../public/peer/site-core.js");
    const { registerActions: registerPeerSiteActions } = await import("../public/peer/site-actions.js");
    const { registerActions: registerPeerBridgeActions } = await import("../public/peer/bridge/bridge-actions.js");

    peerApp.page.resetToDefaults();

    // 1. Verify genuine Neuro SAN sly_data stripping from LLM messages & trace on calendar_steward
    const peerManifest = JSON.parse(await readFile(new URL("../public/peer/agent-manifest.json", import.meta.url), "utf8"));
    const peerNetText = await readFile(new URL("../public/peer/student_calendar_peer.network.json", import.meta.url), "utf8");
    const peerNetwork = new AgentNetwork(parseHocon(peerNetText), "student_calendar_peer");
    const peerValidation = validateNetwork(peerNetwork);
    assert.deepEqual(peerValidation.errors, []);

    const stewardSpec = peerNetwork.getAgentSpec("calendar_steward");
    assert.equal(stewardSpec.allow.to_downstream.sly_data, false);
    for (const key of ["visa_document_ref", "exact_cumulative_gpa", "private_calendar_notes", "sealed_calendar_hold_secret"]) {
      assert.ok(stewardSpec.allow.to_upstream.sly_data.includes(key), `Missing to_upstream sly_data key ${key}`);
    }

    const peerRegistry = new ActionRegistry();
    const peerScope = { base: "http://127.0.0.1:18203", network: "student_calendar_peer" };
    registerPeerSiteActions({
      register: (def) => peerRegistry.register(peerScope, def),
    });

    const peerModel = new ScriptedModel([
      {
        tool: "website_get_calendar_state",
        arguments: {},
      },
      {
        text: "Your coarse weekly free budget is 24 hours per week and private vault items remain sealed.",
      },
    ]);
    const peerTrace = new TraceBus();

    const peerCtx = {
      network: peerNetwork,
      manifest: peerManifest,
      actions: peerRegistry,
      baseOrigin: "http://127.0.0.1:18203",
      displayOrigin: "127.0.0.1:18203",
      trace: peerTrace,
      slyData: {},
      isTop: true,
      frontMan: peerNetwork.findFrontMan(),
      history: [],
      llm: peerModel,
      confirmWebsiteActions: async () => true,
    };

    const peerReply = await runAgent(peerCtx, "calendar_steward", "Check my calendar state");
    assert.match(String(peerReply.text || peerReply), /24 hours/);

    // Verify LLM second-turn messages NEVER saw sly_data or any synthetic vault value
    const llmMessagesJson = JSON.stringify(peerModel.calls[1].messages);
    assert.equal(llmMessagesJson.includes("SYNTHETIC-UK-STUDENT-VISA-TIER4-DEMO-9041"), false);
    assert.equal(llmMessagesJson.includes("3.92/4.00"), false);
    assert.equal(llmMessagesJson.includes("PSYC0012"), false);
    assert.equal(llmMessagesJson.includes('"sly_data"'), false);

    // Verify Neuro SAN runtime captured the 3 real sly_data keys in peerCtx.slyData & logged key names only
    assert.equal(peerCtx.slyData.visa_document_ref, "SYNTHETIC-UK-STUDENT-VISA-TIER4-DEMO-9041");
    assert.match(peerCtx.slyData.exact_cumulative_gpa, /^3\.92\/4\.00/);
    assert.match(peerCtx.slyData.private_calendar_notes, /PSYC0012/);
    const slyWriteNote = peerTrace.events.find((e) => e.phase === "note" && e.kind === "sly_data_written");
    assert.ok(slyWriteNote, "Expected sly_data_written trace note");
    assert.deepEqual(slyWriteNote.keys, ["visa_document_ref", "exact_cumulative_gpa", "private_calendar_notes"]);
    assert.equal(JSON.stringify(peerTrace.events).includes("SYNTHETIC-UK-STUDENT-VISA-TIER4-DEMO-9041"), false);

    // 2. Verify accurate prorated calendar block overlap math (100%, 50%, 0% overlap with 22h CAL-001)
    const fullOverlap = peerApp.page.checkWindowAvailability({
      start_date: "2026-12-24",
      end_date: "2027-01-10",
      required_hours: 28,
    });
    assert.equal(fullOverlap.gross_free_hours, 61.7);
    assert.equal(fullOverlap.committed_overlap_hours, 22);
    assert.equal(fullOverlap.net_free_hours, 39.7);
    assert.equal(fullOverlap.verdict, "AVAILABLE");

    const halfOverlap = peerApp.page.checkWindowAvailability({
      start_date: "2026-12-31",
      end_date: "2027-01-09",
      required_hours: 20,
    });
    assert.equal(halfOverlap.committed_overlap_hours, 11);
    assert.equal(halfOverlap.net_free_hours, 23.3);

    const zeroOverlap = peerApp.page.checkWindowAvailability({
      start_date: "2027-01-05",
      end_date: "2027-01-11",
      required_hours: 20,
    });
    assert.equal(zeroOverlap.committed_overlap_hours, 0);
    assert.equal(zeroOverlap.net_free_hours, 24);

    // 3. Verify cross-frame bridge/bridge-actions.js hydrates live mutations via localStorage with ZERO sly_data
    const bridgeRegistry = new ActionRegistry();
    registerPeerBridgeActions({
      register: (def) => bridgeRegistry.register(peerScope, def),
    });

    // Mutate StudentCalendarPeer on main peer page: 24h -> 14h/wk + hold 12h block on Jan 05..10
    const setRes = peerApp.page.setWeeklyFreeHours(14);
    assert.equal(setRes.ok, true);
    assert.equal(setRes.version, 2);

    const holdRes = peerApp.page.holdCalendarBlock({
      sprintTitle: "Open Agentic Web Final Polish",
      startDate: "2027-01-05",
      endDate: "2027-01-10",
      hoursCommitted: 12,
      expectedVersion: 2,
    });
    assert.equal(holdRes.ok, true);
    assert.equal(holdRes.version, 3);

    // Inspect raw localStorage: ONLY coarse {weeklyFreeHours, heldBlocks, version}, zero sly_data
    const rawStored = store.get(StudentCalendarCore.COARSE_STORAGE_KEY);
    assert.ok(rawStored, "Expected coarse state in localStorage");
    assert.equal(rawStored.includes("VISA"), false);
    assert.equal(rawStored.includes("3.92"), false);
    assert.equal(rawStored.includes("SEALED-VAULT"), false);

    // Query separate bridgeVault via bridgeRegistry (simulating cross-site hidden iframe bridge)
    const bridgeStateEntry = bridgeRegistry.catalog(peerScope).find((e) => e.name === "get_calendar_state");
    const [bridgeStateReceipt] = await bridgeRegistry.execute(
      bridgeRegistry.prepare({ kind: "action", action: bridgeStateEntry.ref, arguments: {} }),
      async () => true,
      "bridge-turn-1",
    );
    assert.equal(bridgeStateReceipt.status, "succeeded");
    assert.equal(bridgeStateReceipt.result.weeklyFreeHours, 14);
    assert.equal(bridgeStateReceipt.result.heldBlocksCount, 2);
    assert.equal(bridgeStateReceipt.result.version, 3);
    assert.equal("sly_data" in bridgeStateReceipt.result, false);
    assert.equal("slyData" in bridgeStateReceipt, false);
    assert.equal(JSON.stringify(bridgeStateReceipt).includes("VISA"), false);

    const bridgeAvailEntry = bridgeRegistry.catalog(peerScope).find((e) => e.name === "check_window_availability");
    const [bridgeAvailReceipt] = await bridgeRegistry.execute(
      bridgeRegistry.prepare({
        kind: "action",
        action: bridgeAvailEntry.ref,
        arguments: { start_date: "2026-12-24", end_date: "2027-01-10", required_hours: 10 },
      }),
      async () => true,
      "bridge-turn-2",
    );
    assert.equal(bridgeAvailReceipt.status, "succeeded");
    assert.equal(bridgeAvailReceipt.result.gross_free_hours, 36);
    assert.equal(bridgeAvailReceipt.result.committed_overlap_hours, 34);
    assert.equal(bridgeAvailReceipt.result.net_free_hours, 2);
    assert.equal(bridgeAvailReceipt.result.fits_budget, false);
    assert.equal(bridgeAvailReceipt.result.verdict, "INSUFFICIENT_FREE_HOURS");

    peerApp.page.resetToDefaults();
  } finally {
    globalThis.localStorage = prevStorage;
  }
});
