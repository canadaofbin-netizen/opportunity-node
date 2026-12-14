"""Comprehensive Pytest suite for OpportunityNode backend, MCP JSON-RPC 2.0 server,
/.well-known/agent.json, /llms.txt, /ask, eligibility engine, schedule collision solver,
Mozilla Otari Gateway adapter, and Worldwide Agentic Web MVP 0.3 static bundle headers.
"""

from __future__ import annotations

import asyncio
import json
import uuid
from typing import Any

import httpx
from fastapi.testclient import TestClient

from backend.dataset import DATASET_SHA256, OPPORTUNITIES, OPPORTUNITIES_BY_ID
from backend.otari_adapter import (
    HOSTED_OTARI_EU_URL,
    HOSTED_OTARI_US_URL,
    OtariGatewayAdapter,
    resolve_otari_base_url,
)
from backend.server import WORKER_CSP, app

client = TestClient(app)


def test_dataset_integrity_and_zero_pii() -> None:
    assert len(OPPORTUNITIES) == 45
    assert len(OPPORTUNITIES_BY_ID) == 45
    assert len(DATASET_SHA256) == 64

    serialized = json.dumps(OPPORTUNITIES).lower()
    for forbidden in ["@gmail.com", "@ucl.ac.uk", "sharepoint.com", "private_commitment_token"]:
        assert forbidden not in serialized

    for item in OPPORTUNITIES:
        assert len(item["sha256_digest"]) == 64
        assert item["official_url"].startswith("https://")
        assert item["prize_usd"] >= 0
        assert item["estimated_hours"] > 0

    nfl = OPPORTUNITIES_BY_ID["nfl-big-data-bowl-2027"]
    assert nfl["start_date"] == "2026-10-06"
    assert nfl["eligibility"]["team_size_max"] == 5
    assert "Undergraduate-Only University Track" in nfl["prize_summary"]
    assert "Undergraduate/Graduate Student Track" not in nfl["prize_summary"]
    assert "<10 tables/figures" in nfl["submission_platform"]
    assert "Combine" in nfl["summary"]


def test_well_known_agent_and_a2a_card() -> None:
    r1 = client.get("/.well-known/agent.json")
    assert r1.status_code == 200
    assert r1.headers.get("access-control-allow-origin") == "*"
    manifest = r1.json()
    assert manifest["name"] == "OpportunityNode"
    assert manifest["wwaw_mvp_profile"] == "0.3"
    assert manifest["authentication"]["public_read"] is True
    assert manifest["authentication"]["schemes"] == ["none"]
    assert manifest["provenance"]["dataset_sha256"] == DATASET_SHA256
    assert manifest["provenance"]["total_opportunities"] == 45
    tool_names = {t["name"] for t in manifest["tools"]}
    assert tool_names == {
        "search_opportunities",
        "check_eligibility",
        "plan_parallel_schedule",
        "verify_opportunity_freshness",
    }

    r2 = client.get("/.well-known/agent-card.json")
    assert r2.status_code == 200
    assert r2.headers.get("access-control-allow-origin") == "*"
    card = r2.json()
    assert card["name"] == "OpportunityNode"
    assert len(card["skills"]) == 4


def test_llms_txt_and_llms_full_txt() -> None:
    r_short = client.get("/llms.txt")
    assert r_short.status_code == 200
    assert r_short.headers.get("access-control-allow-origin") == "*"
    assert "GET " in r_short.text and "/ask?ask=" in r_short.text
    assert "search_opportunities" in r_short.text

    r_full = client.get("/llms-full.txt")
    assert r_full.status_code == 200
    assert "open-agentic-web-2027" in r_full.text
    assert "nfl-big-data-bowl-2027" in r_full.text
    assert "br41nio-bci-hackathon-2027" in r_full.text


def test_agentic_ask_json_and_markdown_modes() -> None:
    r_json = client.get(
        "/ask",
        params={
            "ask": "Which online AI agent hackathons offer free Mozilla Otari or cloud credits?",
            "goal": "Build an Open Agentic Web project during winter break",
        },
    )
    assert r_json.status_code == 200
    assert r_json.headers.get("access-control-allow-origin") == "*"
    body = r_json.json()
    assert body["ok"] is True
    assert "# OpportunityNode Agentic Answer" in body["markdown"]
    assert len(body["citations"]) >= 3
    cited_ids = [c["id"] for c in body["citations"]]
    assert "open-agentic-web-2027" in cited_ids
    assert all(len(c["sha256_digest"]) == 64 for c in body["citations"])

    r_md = client.get(
        "/ask",
        params={
            "ask": "London BCI and neurotech hackathons",
            "goal": "Find clinical AI team sprints",
            "format": "markdown",
        },
    )
    assert r_md.status_code == 200
    assert "text/markdown" in r_md.headers["content-type"]
    assert "## Structured JSON Citations" in r_md.text


def test_mcp_initialize_notification_and_tools_list() -> None:
    init_resp = client.post(
        "/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": "2025-06-18",
                "capabilities": {},
                "clientInfo": {"name": "pytest-mcp-client", "version": "1.0"},
            },
        },
    )
    assert init_resp.status_code == 200
    assert "mcp-session-id" in init_resp.headers
    init_data = init_resp.json()
    assert init_data["result"]["protocolVersion"] == "2025-06-18"
    assert "tools" in init_data["result"]["capabilities"]

    # Notification returns 202 Accepted with empty body
    notif_resp = client.post("/mcp", json={"jsonrpc": "2.0", "method": "notifications/initialized"})
    assert notif_resp.status_code == 202

    list_resp = client.post("/mcp", json={"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
    assert list_resp.status_code == 200
    tools = list_resp.json()["result"]["tools"]
    assert len(tools) == 4


def test_mcp_search_opportunities_tool() -> None:
    resp = client.post(
        "/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 10,
            "method": "tools/call",
            "params": {
                "name": "search_opportunities",
                "arguments": {
                    "scope": "uk",
                    "free_credits_only": True,
                    "min_prize_usd": 3000,
                },
            },
        },
    )
    assert resp.status_code == 200
    result = resp.json()["result"]
    assert result["isError"] is False
    sc = result["structuredContent"]
    assert sc["ok"] is True
    assert sc["count"] >= 6
    for opp in sc["opportunities"]:
        assert opp["scope"] in {"uk_london", "university_research"}
        assert opp["has_free_credits"] is True
        assert opp["prize_usd"] >= 3000


def test_mcp_check_eligibility_verdicts() -> None:
    uk_ug_profile = json.dumps(
        {
            "degree_level": "undergrad",
            "is_student": True,
            "country": "GB",
            "uk_university": True,
            "university": "University College London",
            "can_attend_in_person": True,
            "remote_only": False,
            "current_city": "London, UK",
            "team_size": 1,
            "age": 20,
        }
    )

    # 1. ELIGIBLE on Open Agentic Web
    r_elig = client.post(
        "/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 20,
            "method": "tools/call",
            "params": {
                "name": "check_eligibility",
                "arguments": {
                    "opportunity_id": "open-agentic-web-2027",
                    "student_profile_json": uk_ug_profile,
                },
            },
        },
    )
    sc1 = r_elig.json()["result"]["structuredContent"]
    assert sc1["verdict"] == "ELIGIBLE"
    assert sc1["compatibility_score"] == 100

    # 2. CONDITIONAL on Imperial AI Ventures (partner cohort check) & UCL ChangeMakers partnership (needs >=2 students)
    r_cond = client.post(
        "/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 21,
            "method": "tools/call",
            "params": {
                "name": "check_eligibility",
                "arguments": {
                    "opportunity_id": "imperial-ai-ventures-2027",
                    "student_profile_json": uk_ug_profile,
                },
            },
        },
    )
    sc2 = r_cond.json()["result"]["structuredContent"]
    assert sc2["verdict"] == "CONDITIONAL"

    # 3. INELIGIBLE for remote-only non-student on in-person UK student hackathon
    remote_indie = json.dumps(
        {
            "degree_level": "open",
            "is_student": False,
            "country": "US",
            "uk_university": False,
            "can_attend_in_person": False,
            "remote_only": True,
            "team_size": 1,
            "age": 26,
        }
    )
    r_inelig = client.post(
        "/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 22,
            "method": "tools/call",
            "params": {
                "name": "check_eligibility",
                "arguments": {
                    "opportunity_id": "imperial-ic-hack-27",
                    "student_profile_json": remote_indie,
                },
            },
        },
    )
    sc3 = r_inelig.json()["result"]["structuredContent"]
    assert sc3["verdict"] == "INELIGIBLE"


def test_mcp_plan_parallel_schedule_collisions_and_blackouts() -> None:
    # Jan 11 (Open Agentic Web) and Jan 12 (Cloud9) are <72h apart -> HIGH collision
    resp = client.post(
        "/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 30,
            "method": "tools/call",
            "params": {
                "name": "plan_parallel_schedule",
                "arguments": {
                    "opportunity_ids": [
                        "nfl-big-data-bowl-2027",
                        "open-agentic-web-2027",
                        "cloud9-jetbrains-2027",
                    ],
                    "blackout_dates": ["2026-12-16..2026-12-22"],
                    "weekly_hours": 32,
                    "reference_date": "2026-12-14",
                },
            },
        },
    )
    sc = resp.json()["result"]["structuredContent"]
    assert sc["ok"] is True
    assert sc["blocked_days_count"] == 7
    high_collisions = [c for c in sc["deadline_collisions"] if c["severity"] == "HIGH"]
    assert len(high_collisions) >= 1
    assert len(sc["execution_blocks"]) == 3
    for blk in sc["execution_blocks"]:
        assert len(blk["phases"]) == 3

    # Blocking conflict when an in-person London event falls inside an overseas travel blackout
    r_conflict = client.post(
        "/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 31,
            "method": "tools/call",
            "params": {
                "name": "plan_parallel_schedule",
                "arguments": {
                    "opportunity_ids": ["hackception-london-2027"],
                    "blackout_dates": ["2027-01-28..2027-02-02"],
                    "weekly_hours": 20,
                },
            },
        },
    )
    sc_conf = r_conflict.json()["result"]["structuredContent"]
    assert sc_conf["feasible"] is False
    assert sc_conf["risk_level"] == "CRITICAL_BLACKOUT_CONFLICT"
    assert len(sc_conf["blackout_conflicts"]) == 1


def test_mcp_verify_freshness_sse_resources_and_errors() -> None:
    r_fresh = client.post(
        "/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 40,
            "method": "tools/call",
            "params": {
                "name": "verify_opportunity_freshness",
                "arguments": {"opportunity_id": "open-agentic-web-2027"},
            },
        },
    )
    sc = r_fresh.json()["result"]["structuredContent"]
    assert sc["ok"] is True
    assert len(sc["sha256_digest"]) == 64
    assert any("Otari" in p for p in sc["perks_and_credits"])

    # Streamable HTTP SSE framing check
    r_sse = client.post(
        "/mcp?stream=true",
        headers={"Accept": "text/event-stream"},
        json={"jsonrpc": "2.0", "id": 41, "method": "ping"},
    )
    assert r_sse.status_code == 200
    assert "text/event-stream" in r_sse.headers["content-type"]
    assert "event: message" in r_sse.text

    # Resources & prompts check
    r_res = client.post(
        "/mcp",
        json={"jsonrpc": "2.0", "id": 42, "method": "resources/read", "params": {"uri": "opportunity://docs/llms-txt"}},
    )
    assert "OpportunityNode" in r_res.json()["result"]["contents"][0]["text"]

    # Unknown method -> -32601
    r_err = client.post("/mcp", json={"jsonrpc": "2.0", "id": 43, "method": "nonexistent/method"})
    assert r_err.json()["error"]["code"] == -32601


def test_mozilla_otari_gateway_adapter_and_tool_loop() -> None:
    us_dummy = "otk_" + "v1_us_mock"
    eu_dummy = "otk_" + "v1_eu_mock"
    assert resolve_otari_base_url(us_dummy) == HOSTED_OTARI_US_URL
    assert resolve_otari_base_url(eu_dummy) == HOSTED_OTARI_EU_URL
    # Plain /v1 must normalize to /api/v1 per docs/providers/otari.md
    assert resolve_otari_base_url("", "http://127.0.0.1:8042/v1") == "http://127.0.0.1:8042/api/v1"

    adapter = OtariGatewayAdapter(api_key=eu_dummy, model="alibaba/qwen3.8-flash")
    assert adapter.base_url == HOSTED_OTARI_EU_URL
    payload = adapter.build_chat_completion_payload([{"role": "user", "content": "Hello"}])
    assert payload["max_tokens"] == 4096
    assert len(payload["tools"]) == 4

    exec_req = adapter.build_mcp_execute_request(
        mcp_server_id=str(uuid.uuid4()),
        tool_name="search_opportunities",
        server_revision="rev-1",
        arguments={"scope": "uk"},
    )
    assert exec_req["tool_name"] == "search_opportunities"
    assert uuid.UUID(exec_req["client_execution_id"])

    # Full multi-turn Otari LLM -> OpportunityNode MCP tool -> grounded answer test
    call_counter = {"n": 0}

    def mock_otari_handler(request: httpx.Request) -> httpx.Response:
        assert str(request.url) == "https://eu.api.otari.ai/api/v1/chat/completions"
        assert request.headers["Authorization"] == f"Bearer {eu_dummy}"
        body = json.loads(request.content.decode("utf-8"))
        assert body["max_tokens"] == 4096
        call_counter["n"] += 1
        if call_counter["n"] == 1:
            return httpx.Response(
                200,
                json={
                    "choices": [
                        {
                            "message": {
                                "role": "assistant",
                                "content": None,
                                "tool_calls": [
                                    {
                                        "id": "call_1",
                                        "type": "function",
                                        "function": {
                                            "name": "verify_opportunity_freshness",
                                            "arguments": json.dumps({"opportunity_id": "open-agentic-web-2027"}),
                                        },
                                    }
                                ],
                            }
                        }
                    ]
                },
            )
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "role": "assistant",
                            "content": "Verified Open Agentic Web Challenge with $10 Mozilla Otari credits.",
                        }
                    }
                ]
            },
        )

    turn_res: dict[str, Any] = asyncio.run(
        adapter.run_agent_turn(
            "Verify freshness for open-agentic-web-2027",
            transport=httpx.MockTransport(mock_otari_handler),
        )
    )
    assert turn_res["ok"] is True
    assert len(turn_res["tool_traces"]) == 1
    assert turn_res["tool_traces"][0]["tool"] == "verify_opportunity_freshness"
    assert "Mozilla Otari credits" in turn_res["answer"]

    r_snip = client.get("/api/otari/snippets")
    assert r_snip.status_code == 200
    assert "claude mcp add" in r_snip.json()["snippets"]["claude_code"]


def test_wwaw_mvp_03_static_bundle_headers() -> None:
    for public_path in [
        "/agent-manifest.json",
        "/opportunity_node.network.json",
        "/links.json",
        "/agent-mcp.json",
        "/.well-known/nsdeploy.json",
        "/.well-known/nsdeploy-agent.json",
    ]:
        resp = client.get(public_path)
        assert resp.status_code == 200, public_path
        assert resp.headers.get("access-control-allow-origin") == "*", public_path

    worker_resp = client.get("/runtime/sandbox-worker.js")
    assert worker_resp.status_code == 200
    assert worker_resp.headers.get("content-security-policy") == WORKER_CSP

    bridge_resp = client.get("/bridge/action-bridge.html")
    assert bridge_resp.status_code == 200
    assert "x-frame-options" not in bridge_resp.headers
