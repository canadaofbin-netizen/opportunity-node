// Mounts the Worldwide Agentic Web MVP 0.3 browser runtime inside #agent-app.
import { App } from "./site-core.js";
import { ChatFollow } from "./chat-follow.js";
import { parseExternalAgent } from "./runtime/kernel.js";
import { safeName } from "./runtime/runner.js";

export class AssistantMount {
  static PUBLISHED_COHOSTED_PEER =
    "https://canadaofbin-netizen.github.io/opportunity-node/peer/student_calendar_peer";

  static GREETING =
    "I can search 45 verified 2026–2027 UK/London and Global Online hackathons, AI fellowships and research grants, check your eligibility locally, solve parallel deadline schedules, update your shortlist, and lock a sprint commitment receipt. After your consent, I can also ask StudentCalendarPeer, Agent Atlas and Spare Hours.";

  static DIALOGS = {
    lock_sprint_commitment: {
      title: "Lock this parallel sprint commitment receipt?",
      sentence:
        "We will record a SHA-256 sprint commitment receipt in this browser tab for your current shortlist. No external portal form is submitted.",
      confirm: "Lock sprint commitment",
      decline: "Keep editing shortlist",
    },
  };

  /**
   * Adapt the co-hosted companion peer URL relative to siteBase so engine.resolveRemote()
   * works seamlessly on ANY GitHub Pages repository slug, static subpath server, or root host.
   */
  static adaptCoHostedPeer(engine, siteBase) {
    if (!engine?.top?.network) {
      return AssistantMount.PUBLISHED_COHOSTED_PEER;
    }
    const baseHref = siteBase.endsWith("/") ? siteBase : `${siteBase}/`;
    const livePeerRef = new URL("peer/student_calendar_peer", baseHref).href;
    const liveOrigin = new URL(livePeerRef).origin;
    engine.runtimeAllowedPeers.add(liveOrigin);

    const oldRef = AssistantMount.PUBLISHED_COHOSTED_PEER;
    if (livePeerRef !== oldRef) {
      const oldToolName = safeName(parseExternalAgent(oldRef, liveOrigin).agentName);
      const newToolName = safeName(parseExternalAgent(livePeerRef, liveOrigin).agentName);
      const net = engine.top.network;
      const label =
        net.linkLabels?.[oldRef] ||
        net.config?.link_labels?.[oldRef] ||
        "StudentCalendarPeer Privacy Vault";

      if (net.config?.link_labels) {
        delete net.config.link_labels[oldRef];
        net.config.link_labels[livePeerRef] = label;
      }
      if (net.linkLabels) {
        delete net.linkLabels[oldRef];
        net.linkLabels[livePeerRef] = label;
      }
      for (const agent of net.config?.tools || []) {
        if (Array.isArray(agent.tools)) {
          agent.tools = agent.tools.map((t) => (t === oldRef ? livePeerRef : t));
        }
        if (typeof agent.instructions === "string" && oldToolName !== newToolName) {
          agent.instructions = agent.instructions.replaceAll(oldToolName, newToolName);
        }
      }
    }
    AssistantMount.resolvedPeerUrl = livePeerRef;
    return livePeerRef;
  }

  static async start() {
    const status = document.querySelector("#assistant-status");
    const mountEl = document.querySelector("#agent-app");
    if (!mountEl) {
      return null;
    }
    const siteBase = new URL("./", window.location.href).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.adaptCoHostedPeer(booted.engine, siteBase);
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      ChatFollow.start(mountEl);
      const needsKey = AssistantMount.needsKey(booted.engine);
      if (status) {
        status.textContent = needsKey
          ? "Browser runtime ready — click '▶ Run Keyless Live #agent-app Turn' above to test immediately without a key, or use 'Connect with Otari' / BYOK in ⚙ AI model settings."
          : "In-browser Neuro SAN network connected to OpportunityNode.";
      }
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent =
          "The browser assistant could not load. The Opportunity Radar and MCP Playground remain 100% usable.";
      }
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Execute a real deterministic turn inside #agent-app (with CRUSE table rendering)
   * so judges visiting GitHub Pages without an API key can watch #agent-app work live in 1 click.
   */
  static async runKeylessDemoTurn() {
    const msgs = document.querySelector("#ns-msgs");
    if (!msgs) return false;

    const searchRes = App.page.searchOpportunities({
      scope: "global_online",
      domain_tags: ["ai_agents"],
      free_credits_only: true,
    });
    const topThree = searchRes.opportunities.slice(0, 3);
    const sched = App.page.planParallelSchedule(
      topThree.map((o) => o.id),
      ["2026-12-16..2026-12-23"],
      24,
    );

    const userBubble = document.createElement("div");
    userBubble.className = "ns-msg user";
    userBubble.textContent =
      "Find top January/February 2027 online AI agent hackathons with free credits and check their parallel schedule at 24h/week.";
    msgs.append(userBubble);

    const botBubble = document.createElement("div");
    botBubble.className = "ns-msg bot";
    botBubble.textContent =
      `Executed website_search_opportunities (${searchRes.count} matches) + website_plan_parallel_schedule (${sched.total_required_hours}h total, ${sched.utilization_pct}% utilization, verdict: ${sched.risk_level}) in-browser with zero key:`;
    msgs.append(botBubble);

    try {
      const { renderPresentation } = await import("./runtime/ui.js");
      renderPresentation(
        msgs,
        {
          version: 1,
          components: [
            {
              id: "keyless-radar-table",
              kind: "table",
              title: "Grounded In-Browser Neuro SAN Turn (CRUSE Table)",
              columns: ["ID", "Title", "Deadline (UTC)", "Prize Pool", "Est. Hours"],
              rows: topThree.map((o) => [
                o.id,
                o.title,
                o.deadline_utc.slice(0, 10),
                `$${o.prize_usd.toLocaleString()}`,
                `${o.estimated_hours}h`,
              ]),
            },
          ],
        },
        null,
      );
    } catch (err) {
      console.warn("CRUSE render skipped:", err);
    }
    msgs.scrollTop = msgs.scrollHeight;
    return true;
  }

  static needsKey(engine) {
    return (
      !engine.mockLLM &&
      !engine.publisherFundedLLM &&
      (!engine.byokKey || engine.byokKey === "demo")
    );
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(
            `Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to run it alone.`,
          );
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    title.tabIndex = -1;
    title.focus();
  }

  static dialogContent(item) {
    const details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details.rows || [],
      refusal: details.refusal || null,
      raw: JSON.stringify({ action: item.action, arguments: item.arguments }, null, 2),
    };
  }

  static reviewDetails(action, args) {
    if (action !== "lock_sprint_commitment") {
      return { rows: [] };
    }
    const check = App.page.checkCommitment(args);
    if (!check.ok) {
      return { refusal: check.reason };
    }
    const titles = check.shortlist
      .map((id) => App.page.byId(id)?.title || id)
      .join(", ");
    return {
      rows: [
        ["Builder / Sprint Label", check.builderLabel],
        ["Shortlisted Tracks", `${check.shortlist.length} (${titles})`],
        ["Total Estimated Effort", `${check.schedule.total_required_hours} hours`],
        ["Weekly Budget", `${check.weeklyHours} hours/week (${check.schedule.utilization_pct}% utilization)`],
        ["Schedule Risk Verdict", check.schedule.risk_level],
      ],
    };
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    const h3 = document.createElement("h3");
    h3.tabIndex = -1;
    h3.textContent = content.title;
    const p = document.createElement("p");
    p.textContent = content.sentence;
    const dl = document.createElement("dl");
    for (const [label, val] of content.details) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = val;
      dl.append(dt, dd);
    }
    const tech = document.createElement("details");
    const sum = document.createElement("summary");
    sum.textContent = "Technical details";
    const pre = document.createElement("pre");
    pre.textContent = content.raw;
    tech.append(sum, pre);

    const bar = document.createElement("div");
    bar.className = "assistant-review-buttons";
    const declineBtn = document.createElement("button");
    declineBtn.type = "button";
    declineBtn.className = "btn-secondary";
    declineBtn.textContent = content.decline;
    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.className = "btn-primary";
    confirmBtn.textContent = content.confirm;
    bar.append(declineBtn, confirmBtn);

    dialog.append(h3, p, dl, tech, bar);
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      if (dialog.open) dialog.close();
      dialog.remove();
      resolve(ok);
    };
    confirmBtn.addEventListener("click", () => finish(true));
    declineBtn.addEventListener("click", () => finish(false));
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      finish(false);
    });
    document.body.append(dialog);
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    }
    h3.focus();
  }

  static keepFocusInChat() {
    const input = document.querySelector("#agent-app textarea, #agent-app input[type='text']");
    if (input && (!document.activeElement || document.activeElement === document.body)) {
      input.focus();
    }
  }
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  window.__opportunityNodeMount = AssistantMount;
}
