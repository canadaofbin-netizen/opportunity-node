"""Streamable HTTP / JSON-RPC 2.0 Model Context Protocol (MCP) Server for OpportunityNode.

Supports MCP Protocol Versions '2025-06-18', '2025-03-26', and '2024-11-05':
- initialize / notifications/initialized / ping
- tools/list & tools/call (search_opportunities, check_eligibility, plan_parallel_schedule, verify_opportunity_freshness)
- resources/list & resources/read
- prompts/list & prompts/get
- JSON-RPC 2.0 single & batch payloads + optional SSE framing for Streamable HTTP clients
"""

from __future__ import annotations

import json
import uuid
from typing import Any

from backend.dataset import DATASET_SHA256, DATASET_VERSION, OPPORTUNITIES
from backend.engine import (
    MCP_TOOLS_SCHEMA,
    build_llms_txt,
    build_well_known_agent_manifest,
    check_eligibility,
    plan_parallel_schedule,
    search_opportunities,
    verify_opportunity_freshness,
)

SUPPORTED_PROTOCOL_VERSIONS = {"2025-06-18", "2025-03-26", "2024-11-05"}
DEFAULT_PROTOCOL_VERSION = "2025-06-18"


def _jsonrpc_result(req_id: Any, result: dict[str, Any]) -> dict[str, Any]:
    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "result": result,
    }


def _jsonrpc_error(req_id: Any, code: int, message: str, data: Any = None) -> dict[str, Any]:
    err: dict[str, Any] = {"code": code, "message": message}
    if data is not None:
        err["data"] = data
    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "error": err,
    }


def execute_mcp_tool(tool_name: str, arguments: dict[str, Any] | None) -> tuple[dict[str, Any], bool]:
    """Execute one OpportunityNode MCP tool and return (payload, is_error)."""
    args = arguments or {}
    if not isinstance(args, dict):
        return {"ok": False, "error": "Tool 'arguments' must be a JSON object."}, True

    if tool_name == "search_opportunities":
        res = search_opportunities(
            scope=args.get("scope"),
            modality=args.get("modality"),
            domain_tags=args.get("domain_tags"),
            deadline_before=args.get("deadline_before"),
            min_prize_usd=args.get("min_prize_usd"),
            query=args.get("query"),
            free_credits_only=bool(args.get("free_credits_only", False)),
        )
        return res, not res.get("ok", True)

    if tool_name == "check_eligibility":
        if "opportunity_id" not in args:
            return {"ok": False, "error": "Missing required parameter 'opportunity_id'."}, True
        profile_arg = args.get("student_profile_json", args.get("student_profile", "{}"))
        res = check_eligibility(
            opportunity_id=str(args["opportunity_id"]),
            student_profile_json=profile_arg,
        )
        return res, not res.get("ok", True)

    if tool_name == "plan_parallel_schedule":
        if "opportunity_ids" not in args:
            return {"ok": False, "error": "Missing required parameter 'opportunity_ids'."}, True
        res = plan_parallel_schedule(
            opportunity_ids=args["opportunity_ids"],
            blackout_dates=args.get("blackout_dates"),
            weekly_hours=args.get("weekly_hours", 20),
            reference_date=str(args.get("reference_date", "2026-12-14")),
        )
        return res, not res.get("ok", True)

    if tool_name == "verify_opportunity_freshness":
        if "opportunity_id" not in args:
            return {"ok": False, "error": "Missing required parameter 'opportunity_id'."}, True
        res = verify_opportunity_freshness(
            opportunity_id=str(args["opportunity_id"]),
        )
        return res, not res.get("ok", True)

    return {
        "ok": False,
        "error": f"Unknown tool '{tool_name}'. Available tools: {[t['name'] for t in MCP_TOOLS_SCHEMA]}",
    }, True


def handle_jsonrpc_message(message: Any, base_url: str) -> dict[str, Any] | None:
    """Process one JSON-RPC 2.0 request or notification. Returns None for notifications."""
    if not isinstance(message, dict) or message.get("jsonrpc") != "2.0":
        req_id = message.get("id") if isinstance(message, dict) else None
        return _jsonrpc_error(req_id, -32600, "Invalid Request: expected JSON-RPC 2.0 object.")

    method = message.get("method")
    has_id = "id" in message
    req_id = message.get("id")
    params = message.get("params") or {}

    if not isinstance(method, str) or not method:
        return _jsonrpc_error(req_id, -32600, "Invalid Request: 'method' must be a non-empty string.")

    # Notifications (no id) return None -> HTTP 202 Accepted
    if not has_id or method.startswith("notifications/"):
        return None

    if not isinstance(params, dict):
        return _jsonrpc_error(req_id, -32602, "Invalid params: 'params' must be an object.")

    if method == "initialize":
        requested_version = str(params.get("protocolVersion", DEFAULT_PROTOCOL_VERSION))
        negotiated = requested_version if requested_version in SUPPORTED_PROTOCOL_VERSIONS else DEFAULT_PROTOCOL_VERSION
        return _jsonrpc_result(
            req_id,
            {
                "protocolVersion": negotiated,
                "capabilities": {
                    "tools": {"listChanged": False},
                    "resources": {"subscribe": False, "listChanged": False},
                    "prompts": {"listChanged": False},
                },
                "serverInfo": {
                    "name": "opportunity-node-mcp",
                    "title": "OpportunityNode Open Agentic Web MCP Server",
                    "version": "1.0.0",
                },
                "instructions": (
                    "Use search_opportunities to discover verified 2026-2027 hackathons and grants, "
                    "check_eligibility to validate student/country/team constraints, "
                    "plan_parallel_schedule to resolve deadline collisions and blackout dates, and "
                    "verify_opportunity_freshness to inspect bot-gate warnings, perks, and SHA-256 digests."
                ),
            },
        )

    if method == "ping":
        return _jsonrpc_result(req_id, {})

    if method == "tools/list":
        return _jsonrpc_result(req_id, {"tools": MCP_TOOLS_SCHEMA})

    if method == "tools/call":
        tool_name = params.get("name")
        if not isinstance(tool_name, str) or not tool_name:
            return _jsonrpc_error(req_id, -32602, "Invalid params: 'name' is required for tools/call.")
        known_names = {t["name"] for t in MCP_TOOLS_SCHEMA}
        if tool_name not in known_names:
            return _jsonrpc_error(
                req_id,
                -32602,
                f"Unknown tool '{tool_name}'.",
                {"available_tools": sorted(known_names)},
            )
        payload, is_error = execute_mcp_tool(tool_name, params.get("arguments"))
        return _jsonrpc_result(
            req_id,
            {
                "content": [
                    {
                        "type": "text",
                        "text": json.dumps(payload, indent=2, ensure_ascii=False),
                    }
                ],
                "structuredContent": payload,
                "isError": is_error,
            },
        )

    if method == "resources/list":
        return _jsonrpc_result(
            req_id,
            {
                "resources": [
                    {
                        "uri": "opportunity://catalog/all",
                        "name": "Verified 2026-2027 Opportunities Catalog",
                        "description": f"All {len(OPPORTUNITIES)} curated opportunities ({DATASET_VERSION}, sha256:{DATASET_SHA256[:12]}).",
                        "mimeType": "application/json",
                    },
                    {
                        "uri": "opportunity://spec/agent-json",
                        "name": "Open Agentic Web & NANDA Capability Manifest",
                        "description": "/.well-known/agent.json capability and provenance manifest.",
                        "mimeType": "application/json",
                    },
                    {
                        "uri": "opportunity://docs/llms-txt",
                        "name": "OpportunityNode llms.txt Index",
                        "description": "Concise markdown manual for LLM agents.",
                        "mimeType": "text/markdown",
                    },
                ]
            },
        )

    if method == "resources/read":
        uri = str(params.get("uri", ""))
        if uri == "opportunity://catalog/all":
            return _jsonrpc_result(
                req_id,
                {
                    "contents": [
                        {
                            "uri": uri,
                            "mimeType": "application/json",
                            "text": json.dumps(
                                {
                                    "dataset_version": DATASET_VERSION,
                                    "dataset_sha256": DATASET_SHA256,
                                    "count": len(OPPORTUNITIES),
                                    "opportunities": OPPORTUNITIES,
                                },
                                ensure_ascii=False,
                            ),
                        }
                    ]
                },
            )
        if uri == "opportunity://spec/agent-json":
            return _jsonrpc_result(
                req_id,
                {
                    "contents": [
                        {
                            "uri": uri,
                            "mimeType": "application/json",
                            "text": json.dumps(build_well_known_agent_manifest(base_url), indent=2),
                        }
                    ]
                },
            )
        if uri == "opportunity://docs/llms-txt":
            return _jsonrpc_result(
                req_id,
                {
                    "contents": [
                        {
                            "uri": uri,
                            "mimeType": "text/markdown",
                            "text": build_llms_txt(base_url, full=False),
                        }
                    ]
                },
            )
        return _jsonrpc_error(req_id, -32602, f"Unknown resource URI: '{uri}'")

    if method == "prompts/list":
        return _jsonrpc_result(
            req_id,
            {
                "prompts": [
                    {
                        "name": "student_opportunity_triage",
                        "description": "Find, eligibility-verify, and rank the top 3 hackathons/grants for a student profile.",
                        "arguments": [
                            {"name": "student_profile_json", "description": "Student profile JSON", "required": True},
                            {"name": "domain_focus", "description": "Primary domain e.g. ai_agents or bci_neurotech", "required": False},
                        ],
                    },
                    {
                        "name": "parallel_sprint_planner",
                        "description": "Audit deadline collisions and allocate staggered phases across selected opportunity IDs.",
                        "arguments": [
                            {"name": "opportunity_ids", "description": "Comma-separated opportunity IDs", "required": True},
                            {"name": "weekly_hours", "description": "Available hours per week", "required": False},
                        ],
                    },
                ]
            },
        )

    if method == "prompts/get":
        p_name = str(params.get("name", ""))
        p_args = params.get("arguments") or {}
        if p_name == "student_opportunity_triage":
            return _jsonrpc_result(
                req_id,
                {
                    "description": "Triage top opportunities for a student profile",
                    "messages": [
                        {
                            "role": "user",
                            "content": {
                                "type": "text",
                                "text": (
                                    f"Call search_opportunities (focus={p_args.get('domain_focus', 'ai_agents')}), "
                                    f"then run check_eligibility and verify_opportunity_freshness for the top 3 matches "
                                    f"against this student profile: {p_args.get('student_profile_json', '{}')}"
                                ),
                            },
                        }
                    ],
                },
            )
        if p_name == "parallel_sprint_planner":
            return _jsonrpc_result(
                req_id,
                {
                    "description": "Build staggered non-colliding hackathon execution schedule",
                    "messages": [
                        {
                            "role": "user",
                            "content": {
                                "type": "text",
                                "text": (
                                    f"Call plan_parallel_schedule for opportunity_ids={p_args.get('opportunity_ids', '')} "
                                    f"with weekly_hours={p_args.get('weekly_hours', 20)} and summarize collision buffers."
                                ),
                            },
                        }
                    ],
                },
            )
        return _jsonrpc_error(req_id, -32602, f"Unknown prompt: '{p_name}'")

    return _jsonrpc_error(req_id, -32601, f"Method not found: '{method}'")


def process_mcp_http_payload(raw_body: bytes, base_url: str) -> tuple[Any, int, str]:
    """Parse raw HTTP body and return (response_payload, status_code, session_id)."""
    session_id = str(uuid.uuid4())
    try:
        decoded = json.loads(raw_body.decode("utf-8"))
    except Exception as exc:
        return _jsonrpc_error(None, -32700, f"Parse error: {exc}"), 200, session_id

    if isinstance(decoded, list):
        if not decoded:
            return _jsonrpc_error(None, -32600, "Invalid Request: empty batch."), 200, session_id
        responses = []
        for item in decoded:
            res = handle_jsonrpc_message(item, base_url)
            if res is not None:
                responses.append(res)
        if not responses:
            return None, 202, session_id
        return responses, 200, session_id

    single = handle_jsonrpc_message(decoded, base_url)
    if single is None:
        return None, 202, session_id
    return single, 200, session_id
