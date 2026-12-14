"""Deterministically generate static GitHub Pages & Open Agentic Web bundle files
directly from backend/dataset.py and backend/engine.py so static and live modes
stay 100% byte-identical in data, schemas, and SHA-256 provenance.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

from backend.dataset import DATASET_SHA256, DATASET_VERSION, OPPORTUNITIES
from backend.engine import (
    MCP_TOOLS_SCHEMA,
    build_a2a_agent_card,
    build_llms_txt,
    build_well_known_agent_manifest,
    search_opportunities,
)

APP_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = APP_ROOT / "public"
GEN_TS_DIR = APP_ROOT / "src" / "generated"

DEFAULT_PUBLIC_BASE_URL = os.environ.get(
    "OPPORTUNITY_NODE_BASE_URL",
    "https://canadaofbin-netizen.github.io/opportunity-node",
)


def main() -> None:
    (PUBLIC_DIR / ".well-known").mkdir(parents=True, exist_ok=True)
    (PUBLIC_DIR / "api").mkdir(parents=True, exist_ok=True)
    GEN_TS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. /.well-known/agent.json & /.well-known/agent-card.json
    (PUBLIC_DIR / ".well-known" / "agent.json").write_text(
        json.dumps(build_well_known_agent_manifest(DEFAULT_PUBLIC_BASE_URL), indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    (PUBLIC_DIR / ".well-known" / "agent-card.json").write_text(
        json.dumps(build_a2a_agent_card(DEFAULT_PUBLIC_BASE_URL), indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    # 2. /llms.txt & /llms-full.txt
    (PUBLIC_DIR / "llms.txt").write_text(
        build_llms_txt(DEFAULT_PUBLIC_BASE_URL, full=False),
        encoding="utf-8",
    )
    (PUBLIC_DIR / "llms-full.txt").write_text(
        build_llms_txt(DEFAULT_PUBLIC_BASE_URL, full=True),
        encoding="utf-8",
    )

    # 3. /api/opportunities.json & /api/health.json (prevents 404 console error on static GitHub Pages)
    (PUBLIC_DIR / "api" / "opportunities.json").write_text(
        json.dumps(search_opportunities(limit=100), indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    (PUBLIC_DIR / "api" / "health.json").write_text(
        json.dumps(
            {
                "ok": False,
                "mode": "static_github_pages",
                "service": "OpportunityNode",
                "dataset_version": DATASET_VERSION,
                "dataset_sha256": DATASET_SHA256,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )

    # 4. /site-data.js (shared pure ESM for browser runtime & cross-origin action bridge)
    site_data_js = (
        "// Auto-generated from backend/dataset.py — DO NOT EDIT BY HAND.\n"
        f"export const DATASET_VERSION = {json.dumps(DATASET_VERSION)};\n"
        f"export const DATASET_SHA256 = {json.dumps(DATASET_SHA256)};\n"
        f"export const MCP_TOOLS_SCHEMA = {json.dumps(MCP_TOOLS_SCHEMA, indent=2, ensure_ascii=False)};\n"
        f"export const OPPORTUNITIES_DATA = {json.dumps(OPPORTUNITIES, indent=2, ensure_ascii=False)};\n"
    )
    (PUBLIC_DIR / "site-data.js").write_text(site_data_js, encoding="utf-8")

    # 5. src/generated/catalog.ts (typed catalog for Vite UI + GitHub Pages Static MCP Simulator + Vitest)
    catalog_ts = (
        "// Auto-generated from backend/dataset.py — DO NOT EDIT BY HAND.\n"
        "export interface EligibilityRules {\n"
        "  degree_levels: string[];\n"
        "  student_only: boolean;\n"
        "  countries_allowed: string[];\n"
        "  uk_university_only: boolean;\n"
        "  specific_institution: string | null;\n"
        "  requires_in_person_city: string | null;\n"
        "  team_size_min: number;\n"
        "  team_size_max: number;\n"
        "  requires_hardware: string[];\n"
        "  age_min: number;\n"
        "  notes: string;\n"
        "}\n\n"
        "export interface FreshnessInfo {\n"
        "  verified_at: string;\n"
        "  status: string;\n"
        "  bot_gate_warning: string;\n"
        "  agent_readability: string;\n"
        "  auth_required_for_info: boolean;\n"
        "}\n\n"
        "export interface OpportunityRecord {\n"
        "  id: string;\n"
        "  title: string;\n"
        "  organizer: string;\n"
        "  scope: string;\n"
        "  modality: string;\n"
        "  location: string;\n"
        "  domain_tags: string[];\n"
        "  category: string;\n"
        "  start_date: string;\n"
        "  deadline_utc: string;\n"
        "  prize_usd: number;\n"
        "  prize_summary: string;\n"
        "  free_credits_only: boolean;\n"
        "  has_free_credits: boolean;\n"
        "  perks_and_credits: string[];\n"
        "  official_url: string;\n"
        "  spec_url: string;\n"
        "  submission_platform: string;\n"
        "  estimated_hours: number;\n"
        "  effort_tier: string;\n"
        "  eligibility: EligibilityRules;\n"
        "  freshness: FreshnessInfo;\n"
        "  summary: string;\n"
        "  sha256_digest: string;\n"
        "}\n\n"
        f"export const DATASET_VERSION = {json.dumps(DATASET_VERSION)};\n"
        f"export const DATASET_SHA256 = {json.dumps(DATASET_SHA256)};\n"
        f"export const MCP_TOOLS_SCHEMA = {json.dumps(MCP_TOOLS_SCHEMA, indent=2, ensure_ascii=False)} as const;\n"
        f"export const OPPORTUNITIES_CATALOG: OpportunityRecord[] = {json.dumps(OPPORTUNITIES, indent=2, ensure_ascii=False)};\n"
    )
    (GEN_TS_DIR / "catalog.ts").write_text(catalog_ts, encoding="utf-8")

    # 6. .nojekyll & _headers for GitHub Pages / Netlify / Cloudflare Pages static hosting
    (PUBLIC_DIR / ".nojekyll").write_text("", encoding="utf-8")
    headers_txt = (
        "/agent-manifest.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/opportunity_node.network.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/links.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/agent-mcp.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/.well-known/nsdeploy.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/.well-known/nsdeploy-agent.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/.well-known/agent.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/.well-known/agent-card.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/llms.txt\n"
        "  Access-Control-Allow-Origin: *\n"
        "/llms-full.txt\n"
        "  Access-Control-Allow-Origin: *\n"
        "/api/opportunities.json\n"
        "  Access-Control-Allow-Origin: *\n"
        "/runtime/sandbox-worker.js\n"
        "  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'\n"
    )
    (PUBLIC_DIR / "_headers").write_text(headers_txt, encoding="utf-8")
    print(f"Generated static artifacts in {PUBLIC_DIR} and {GEN_TS_DIR} ({len(OPPORTUNITIES)} records).")


if __name__ == "__main__":
    main()
