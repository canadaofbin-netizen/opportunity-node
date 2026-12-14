import { App } from "./site-core.js";
import { parseExternalAgent } from "./runtime/kernel.js";
import { safeName } from "./runtime/runner.js";

export class PeerPageUI {
  static PUBLISHED_COHOSTED_MAIN =
    "https://canadaofbin-netizen.github.io/opportunity-node/opportunity_node";

  /**
   * Adapt the parent OpportunityNode network URL relative to siteBase so engine.resolveRemote()
   * succeeds under ANY GitHub Pages repo slug, local static subpath (/repo/peer/), or dual-port setup.
   */
  static adaptCoHostedPeer(engine, siteBase, fallbackMainOrigin = null) {
    if (!engine?.top?.network) {
      return PeerPageUI.PUBLISHED_COHOSTED_MAIN;
    }
    const baseHref = siteBase.endsWith("/") ? siteBase : `${siteBase}/`;
    const parsedBase = new URL(baseHref);
    const isSubpathPeer = /\/peer\/?$/.test(parsedBase.pathname);
    const liveMainRef =
      !isSubpathPeer && fallbackMainOrigin
        ? `${fallbackMainOrigin.replace(/\/$/, "")}/opportunity_node`
        : isSubpathPeer
          ? new URL("../opportunity_node", baseHref).href
          : PeerPageUI.PUBLISHED_COHOSTED_MAIN;

    const liveOrigin = new URL(liveMainRef).origin;
    engine.runtimeAllowedPeers.add(liveOrigin);

    const oldRef = PeerPageUI.PUBLISHED_COHOSTED_MAIN;
    if (liveMainRef !== oldRef) {
      const oldToolName = safeName(parseExternalAgent(oldRef, liveOrigin).agentName);
      const newToolName = safeName(parseExternalAgent(liveMainRef, liveOrigin).agentName);
      const net = engine.top.network;
      const label =
        net.linkLabels?.[oldRef] ||
        net.config?.link_labels?.[oldRef] ||
        "OpportunityNode Radar";

      if (net.config?.link_labels) {
        delete net.config.link_labels[oldRef];
        net.config.link_labels[liveMainRef] = label;
      }
      if (net.linkLabels) {
        delete net.linkLabels[oldRef];
        net.linkLabels[liveMainRef] = label;
      }
      for (const agent of net.config?.tools || []) {
        if (Array.isArray(agent.tools)) {
          agent.tools = agent.tools.map((t) => (t === oldRef ? liveMainRef : t));
        }
        if (typeof agent.instructions === "string" && oldToolName !== newToolName) {
          agent.instructions = agent.instructions.replaceAll(oldToolName, newToolName);
        }
      }
    }
    PeerPageUI.resolvedMainUrl = liveMainRef;
    return liveMainRef;
  }

  static render() {
    const state = App.page.getState();
    const sum = document.querySelector("#peer-summary");
    if (sum) {
      sum.textContent = `Weekly Free Budget: ${state.weeklyFreeHours}h/wk · Coarse Tier: ${state.coarseEligibilityTier.degree_level} (${state.coarseEligibilityTier.country}) · State v${state.version}`;
    }
    const blkList = document.querySelector("#peer-blackouts");
    if (blkList) {
      blkList.innerHTML = state.blackoutRanges
        .map((b) => `<li><strong>${b.start} → ${b.end}</strong> (${b.category}) — <em>Private event details SEALED in local vault</em></li>`)
        .join("");
    }
    const holds = document.querySelector("#peer-holds");
    if (holds) {
      holds.innerHTML = state.heldBlocks
        .map((h) => `<li><code>${h.blockCode}</code> <strong>${h.sprintTitle}</strong>: ${h.startDate} → ${h.endDate} (${h.hoursCommitted}h)</li>`)
        .join("");
    }
  }

  static async boot() {
    PeerPageUI.render();
    App.page.subscribe(PeerPageUI.render);

    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", window.location.href).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      PeerPageUI.adaptCoHostedPeer(booted.engine, siteBase);
      if (status) {
        status.textContent =
          "StudentCalendarPeer Neuro SAN runtime ready — linked to OpportunityNode Radar with deny-by-default sly_data.";
      }
      return booted.engine;
    } catch (err) {
      if (status) status.textContent = "Runtime offline; local vault UI active.";
      console.error(err);
      return null;
    }
  }
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  void PeerPageUI.boot();
}
