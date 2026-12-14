"""FastAPI Application Server for OpportunityNode.

Serves:
- /.well-known/agent.json & /.well-known/agent-card.json (A2A / NANDA / Open Agentic Web manifests)
- /.well-known/nsdeploy.json & /.well-known/nsdeploy-agent.json (Worldwide Agentic Web MVP 0.3 discovery)
- /llms.txt & /llms-full.txt (Agentic documentation & full 45-opportunity corpus)
- GET /ask?ask=<question>&goal=<agent_goal> (Dynamic natural-language agentic query + JSON citations)
- POST /mcp & GET /mcp (Live Streamable HTTP / JSON-RPC 2.0 MCP Server)
- /api/opportunities.json & /api/otari/snippets & /api/otari/build-request
- Built static Dual-Mode UI & Open Agentic Web Browser Runtime (dist/ or public/) with exact spec CORS & CSP headers.
"""

from __future__ import annotations

import json
import mimetypes
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Query, Request, Response
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

from backend.dataset import DATASET_SHA256, DATASET_VERSION, OPPORTUNITIES
from backend.engine import (
    MCP_TOOLS_SCHEMA,
    answer_agentic_ask,
    build_a2a_agent_card,
    build_llms_txt,
    build_well_known_agent_manifest,
    search_opportunities,
)
from backend.mcp_server import process_mcp_http_payload
from backend.otari_adapter import (
    DEFAULT_OTARI_MODEL,
    OtariGatewayAdapter,
    generate_30s_connect_snippets,
)

APP_ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = APP_ROOT / "dist"
PUBLIC_DIR = APP_ROOT / "public"

WORKER_CSP = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'"

PUBLIC_CORS_PATHS = {
    "/agent-manifest.json",
    "/opportunity_node.network.json",
    "/links.json",
    "/agent-mcp.json",
    "/.well-known/nsdeploy.json",
    "/.well-known/nsdeploy-agent.json",
    "/.well-known/agent.json",
    "/.well-known/agent-card.json",
    "/llms.txt",
    "/llms-full.txt",
    "/mcp",
    "/ask",
    "/api/opportunities.json",
    "/api/otari/snippets",
    "/api/health",
    "/api/health.json",
}

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, DELETE",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Session-Id, Last-Event-ID, Otari-Key",
    "Access-Control-Expose-Headers": "Mcp-Session-Id",
}

app = FastAPI(
    title="OpportunityNode — Open Agentic Web & MCP Hub",
    version="1.0.0",
    description="Open Agentic Hackathon, Research & Student Career Opportunity Radar",
)


def _derive_base_url(request: Request) -> str:
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    host = request.headers.get("x-forwarded-host", request.headers.get("host", request.url.netloc))
    return f"{proto}://{host}".rstrip("/")


@app.middleware("http")
async def spec_headers_middleware(request: Request, call_next: Any) -> Response:
    path = request.url.path
    if request.method == "OPTIONS" and (path in PUBLIC_CORS_PATHS or path.startswith("/api/")):
        return Response(status_code=204, headers=CORS_HEADERS)

    response: Response = await call_next(request)
    if path in PUBLIC_CORS_PATHS or path.startswith("/api/"):
        for k, v in CORS_HEADERS.items():
            response.headers[k] = v
    if path == "/runtime/sandbox-worker.js":
        response.headers["Content-Security-Policy"] = WORKER_CSP
    if path.startswith("/bridge/"):
        # Ensure peer Open Agentic Websites can load bridge/action-bridge.html in a hidden iframe
        if "x-frame-options" in response.headers:
            del response.headers["x-frame-options"]
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/api/health")
@app.get("/api/health.json")
async def health_check() -> dict[str, Any]:
    return {
        "ok": True,
        "mode": "live_fastapi",
        "service": "OpportunityNode",
        "version": "1.0.0",
        "wwaw_mvp_profile": "0.3",
        "mcp_protocol": "2025-06-18",
        "opportunities_count": len(OPPORTUNITIES),
        "dataset_version": DATASET_VERSION,
        "dataset_sha256": DATASET_SHA256,
    }


@app.get("/.well-known/agent.json")
async def well_known_agent(request: Request) -> JSONResponse:
    return JSONResponse(build_well_known_agent_manifest(_derive_base_url(request)))


@app.get("/.well-known/agent-card.json")
async def well_known_agent_card(request: Request) -> JSONResponse:
    return JSONResponse(build_a2a_agent_card(_derive_base_url(request)))


@app.get("/llms.txt")
async def llms_txt(request: Request) -> PlainTextResponse:
    return PlainTextResponse(
        build_llms_txt(_derive_base_url(request), full=False),
        media_type="text/plain; charset=utf-8",
    )


@app.get("/llms-full.txt")
async def llms_full_txt(request: Request) -> PlainTextResponse:
    return PlainTextResponse(
        build_llms_txt(_derive_base_url(request), full=True),
        media_type="text/plain; charset=utf-8",
    )


@app.get("/ask")
async def agentic_ask_endpoint(
    request: Request,
    ask: str = Query(..., min_length=2, description="Specific natural-language question for OpportunityNode"),
    goal: str = Query("", description="What the autonomous agent or student is ultimately trying to achieve"),
    format: str = Query("auto", description="Response format: 'auto', 'json', or 'markdown'"),
) -> Response:
    result = answer_agentic_ask(ask=ask, goal=goal)
    accept = request.headers.get("accept", "")
    wants_md = format.lower() in {"md", "markdown"} or (
        format.lower() == "auto" and "text/markdown" in accept and "application/json" not in accept
    )
    if wants_md:
        md_with_citations = (
            f"{result['markdown']}\n\n## Structured JSON Citations\n\n"
            f"```json\n{json.dumps({'citations': result['citations'], 'provenance': result['provenance']}, indent=2)}\n```\n"
        )
        return PlainTextResponse(md_with_citations, media_type="text/markdown; charset=utf-8")
    return JSONResponse(result)


@app.get("/api/opportunities.json")
async def api_opportunities(
    scope: str | None = None,
    modality: str | None = None,
    domain_tags: str | None = None,
    deadline_before: str | None = None,
    min_prize_usd: float | None = None,
    query: str | None = None,
    free_credits_only: bool = False,
) -> JSONResponse:
    result = search_opportunities(
        scope=scope,
        modality=modality,
        domain_tags=domain_tags,
        deadline_before=deadline_before,
        min_prize_usd=min_prize_usd,
        query=query,
        free_credits_only=free_credits_only,
        limit=100,
    )
    return JSONResponse(result)


@app.get("/api/otari/snippets")
async def api_otari_snippets(request: Request) -> JSONResponse:
    return JSONResponse(generate_30s_connect_snippets(_derive_base_url(request)))


class OtariBuildRequestBody(BaseModel):
    prompt: str = Field(..., min_length=2)
    api_key_hint: str = Field("", description="Optional region hint such as 'eu_region_demo' or 'otk_' (never stored)")
    custom_base_url: str | None = None
    model: str = DEFAULT_OTARI_MODEL
    max_tokens: int = 4096


@app.post("/api/otari/build-request")
async def api_otari_build_request(body: OtariBuildRequestBody, request: Request) -> JSONResponse:
    adapter = OtariGatewayAdapter(
        api_key=body.api_key_hint,
        base_url=body.custom_base_url,
        model=body.model,
        max_tokens=body.max_tokens,
    )
    base = _derive_base_url(request)
    chat_payload = adapter.build_chat_completion_payload(
        messages=[{"role": "user", "content": body.prompt}],
        include_tools=True,
    )
    workspace_reg = adapter.build_workspace_mcp_registration(f"{base}/mcp")
    return JSONResponse(
        {
            "ok": True,
            "resolved_gateway_url": adapter.base_url,
            "chat_completions_endpoint": f"{adapter.base_url}/chat/completions",
            "chat_payload": chat_payload,
            "workspace_mcp_registration": workspace_reg,
        }
    )


@app.get("/mcp")
async def mcp_get_info(request: Request) -> Response:
    base = _derive_base_url(request)
    accept = request.headers.get("accept", "")
    info = {
        "name": "opportunity-node-mcp",
        "protocol": "MCP Streamable HTTP / JSON-RPC 2.0",
        "protocolVersion": "2025-06-18",
        "endpoint": f"{base}/mcp",
        "authentication": "none (public read)",
        "tools": [t["name"] for t in MCP_TOOLS_SCHEMA],
        "usage": "Send POST /mcp with a JSON-RPC 2.0 request (initialize, tools/list, tools/call).",
    }
    if "text/event-stream" in accept and "application/json" not in accept:
        sse = f"event: endpoint\ndata: {json.dumps(info)}\n\n"
        return Response(content=sse, media_type="text/event-stream")
    return JSONResponse(info)


@app.post("/mcp")
async def mcp_post_endpoint(request: Request, stream: bool = False) -> Response:
    raw_body = await request.body()
    base = _derive_base_url(request)
    payload, status_code, session_id = process_mcp_http_payload(raw_body, base)
    headers = {"Mcp-Session-Id": session_id}

    if status_code == 202 or payload is None:
        return Response(status_code=202, headers=headers)

    accept = request.headers.get("accept", "")
    if stream or ("text/event-stream" in accept and "application/json" not in accept):
        sse_data = f"event: message\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
        return Response(content=sse_data, status_code=200, media_type="text/event-stream", headers=headers)

    return JSONResponse(content=payload, status_code=status_code, headers=headers)


@app.delete("/mcp")
async def mcp_delete_session() -> Response:
    return Response(status_code=204)


def _resolve_static_file(rel_path: str) -> Path | None:
    clean = rel_path.lstrip("/")
    if not clean:
        clean = "index.html"
    for root in (DIST_DIR, PUBLIC_DIR):
        if not root.exists():
            continue
        candidate = (root / clean).resolve()
        if str(candidate).startswith(str(root.resolve())) and candidate.is_file():
            return candidate
    return None


def _media_type_for(file_path: Path) -> str:
    suffix = file_path.suffix.lower()
    if suffix in {".js", ".mjs"}:
        return "text/javascript; charset=utf-8"
    if suffix == ".json":
        return "application/json; charset=utf-8"
    if suffix == ".html":
        return "text/html; charset=utf-8"
    if suffix == ".css":
        return "text/css; charset=utf-8"
    if suffix == ".svg":
        return "image/svg+xml"
    if suffix in {".txt", ".md"}:
        return "text/plain; charset=utf-8"
    guessed, _ = mimetypes.guess_type(str(file_path))
    return guessed or "application/octet-stream"


@app.get("/{full_path:path}")
async def serve_static_or_spa(full_path: str) -> Response:
    found = _resolve_static_file(full_path)
    if found is not None:
        return FileResponse(found, media_type=_media_type_for(found))

    # Fallback to index.html for root
    if not full_path or full_path == "index.html":
        idx = _resolve_static_file("index.html")
        if idx is not None:
            return FileResponse(idx, media_type="text/html; charset=utf-8")

    return JSONResponse({"ok": False, "error": f"Not found: /{full_path}"}, status_code=404)
