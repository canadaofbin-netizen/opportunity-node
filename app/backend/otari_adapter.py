"""Mozilla Otari Gateway Integration & Multi-Agent Registration Adapter.

Implements verified patterns from Mozilla Otari documentation (v0.73+ & Worldwide Agentic Web docs):
1. Region-aware gateway routing:
   - EU-region Hosted Otari keys -> https://eu.api.otari.ai/api/v1 (prevents HTTP 421 Misdirected Request)
   - Default Hosted Otari keys ('otk_...') -> https://api.otari.ai/api/v1
   - Self-hosted gateways -> ensures '/api/v1' suffix (plain '/v1' returns 404 on Otari!)
2. Context-safe OpenAI-compatible chat completion payload builder:
   - Injects explicit 'max_tokens' (default 4096) so models like 'alibaba/qwen3-14b' and
     'alibaba/qwen3.8-flash' never fail with full-context output reservation HTTP 400 errors.
3. Otari Control-Plane Workspace MCP Server registration payload & POST /api/v1/mcp/execute
   ('McpExecuteRequest') builder with zero automatic retry enforcement.
4. End-to-end tool-calling loop bridging Otari chat models to OpportunityNode's MCP tools.
5. 30-second one-command registration snippet generator (Otari CLI, Claude Code, Cursor, Hermes, LangGraph, WWAW Peer).
"""

from __future__ import annotations

import json
import uuid
from typing import Any, Callable

import httpx

from backend.engine import (
    MCP_TOOLS_SCHEMA,
    check_eligibility,
    plan_parallel_schedule,
    search_opportunities,
    verify_opportunity_freshness,
)

HOSTED_OTARI_US_URL = "https://api.otari.ai/api/v1"
HOSTED_OTARI_EU_URL = "https://eu.api.otari.ai/api/v1"
DEFAULT_OTARI_MODEL = "alibaba/qwen3.8-flash"


def resolve_otari_base_url(api_key: str | None = None, custom_base_url: str | None = None) -> str:
    """Resolve the correct Otari '/api/v1' gateway URL, preventing HTTP 421 and '/v1' 404 errors."""
    if custom_base_url and custom_base_url.strip():
        url = custom_base_url.strip().rstrip("/")
        if url.endswith("/v1") and not url.endswith("/api/v1"):
            url = url[:-3] + "/api/v1"
        elif not url.endswith("/api/v1"):
            url = url + "/api/v1"
        return url

    key = (api_key or "").strip()
    eu_prefix = "otk_" + "v1_eu_"
    if key.startswith(eu_prefix) or key == "eu_region_demo":
        return HOSTED_OTARI_EU_URL
    return HOSTED_OTARI_US_URL


def mcp_tools_to_openai_tools(tools_schema: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
    """Translate OpportunityNode MCP tool definitions into OpenAI/Otari function-calling tools."""
    schemas = tools_schema if tools_schema is not None else MCP_TOOLS_SCHEMA
    return [
        {
            "type": "function",
            "function": {
                "name": tool["name"],
                "description": tool["description"],
                "parameters": tool["inputSchema"],
            },
        }
        for tool in schemas
    ]


def dispatch_local_mcp_tool(name: str, arguments: dict[str, Any]) -> dict[str, Any]:
    """Execute an OpportunityNode MCP tool locally."""
    if name == "search_opportunities":
        return search_opportunities(
            scope=arguments.get("scope"),
            modality=arguments.get("modality"),
            domain_tags=arguments.get("domain_tags"),
            deadline_before=arguments.get("deadline_before"),
            min_prize_usd=arguments.get("min_prize_usd"),
            query=arguments.get("query"),
            free_credits_only=bool(arguments.get("free_credits_only", False)),
        )
    if name == "check_eligibility":
        return check_eligibility(
            opportunity_id=str(arguments.get("opportunity_id", "")),
            student_profile_json=arguments.get("student_profile_json", "{}"),
        )
    if name == "plan_parallel_schedule":
        return plan_parallel_schedule(
            opportunity_ids=arguments.get("opportunity_ids", []),
            blackout_dates=arguments.get("blackout_dates"),
            weekly_hours=arguments.get("weekly_hours", 20),
            reference_date=str(arguments.get("reference_date", "2026-12-14")),
        )
    if name == "verify_opportunity_freshness":
        return verify_opportunity_freshness(
            opportunity_id=str(arguments.get("opportunity_id", "")),
        )
    return {"ok": False, "error": f"Unknown tool '{name}'"}


class OtariGatewayAdapter:
    """Client & control-plane adapter connecting Mozilla Otari to OpportunityNode."""

    def __init__(
        self,
        api_key: str = "",
        base_url: str | None = None,
        model: str = DEFAULT_OTARI_MODEL,
        max_tokens: int = 4096,
        tags: dict[str, str] | None = None,
    ) -> None:
        self.api_key = api_key.strip()
        self.base_url = resolve_otari_base_url(self.api_key, base_url)
        self.model = model or DEFAULT_OTARI_MODEL
        self.max_tokens = max(256, min(int(max_tokens), 16384))
        self.tags = tags or {"app": "opportunity-node", "track": "open-agentic-web"}

    def build_headers(self, use_otari_key_header: bool = False) -> dict[str, str]:
        headers: dict[str, str] = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if self.api_key:
            if use_otari_key_header:
                headers["Otari-Key"] = self.api_key
            else:
                headers["Authorization"] = f"Bearer {self.api_key}"
        if self.tags:
            headers["Otari-Tags"] = ",".join(f"{k}={v}" for k, v in self.tags.items())
        return headers

    def build_chat_completion_payload(
        self,
        messages: list[dict[str, Any]],
        include_tools: bool = True,
        mcp_server_ids: list[str] | None = None,
        temperature: float = 0.1,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "max_tokens": self.max_tokens,
            "temperature": temperature,
        }
        if include_tools:
            payload["tools"] = mcp_tools_to_openai_tools()
            payload["tool_choice"] = "auto"
        if mcp_server_ids:
            payload["mcp_server_ids"] = mcp_server_ids
        return payload

    @staticmethod
    def build_workspace_mcp_registration(
        mcp_endpoint_url: str,
        name: str = "opportunity-node",
        attach_by_default: bool = True,
        allowed_tools: list[str] | None = None,
    ) -> dict[str, Any]:
        """Build Otari Workspace MCP Server registration payload."""
        return {
            "name": name,
            "url": mcp_endpoint_url,
            "sign_in_mode": "shared",
            "purpose_hint": (
                "Discover, eligibility-check, freshness-verify, and parallel-schedule "
                "verified UK/London & Global Online hackathons, fellowships, and student grants."
            ),
            "allowed_tools": allowed_tools or [t["name"] for t in MCP_TOOLS_SCHEMA],
            "attach_by_default": attach_by_default,
            "default_policy": "allow",
        }

    @staticmethod
    def build_mcp_execute_request(
        mcp_server_id: str,
        tool_name: str,
        server_revision: str,
        arguments: dict[str, Any],
        client_execution_id: str | None = None,
    ) -> dict[str, Any]:
        """Build Otari v0.73 OpenAPI-compliant McpExecuteRequest (POST /api/v1/mcp/execute).
        Per Otari spec, client_execution_id is correlation-only and MUST NEVER be auto-retried.
        """
        return {
            "mcp_server_id": str(uuid.UUID(str(mcp_server_id))),
            "tool_name": tool_name,
            "server_revision": server_revision,
            "client_execution_id": str(uuid.UUID(client_execution_id)) if client_execution_id else str(uuid.uuid4()),
            "arguments": arguments,
        }

    async def run_agent_turn(
        self,
        user_prompt: str,
        transport: httpx.AsyncBaseTransport | None = None,
        tool_executor: Callable[[str, dict[str, Any]], dict[str, Any]] = dispatch_local_mcp_tool,
        max_rounds: int = 4,
    ) -> dict[str, Any]:
        """Execute a complete tool-calling loop against Otari's /chat/completions endpoint."""
        messages: list[dict[str, Any]] = [
            {
                "role": "system",
                "content": (
                    "You are OpportunityNode's Open Agentic Web assistant routed via Mozilla Otari. "
                    "Ground every answer strictly in tool results from search_opportunities, "
                    "check_eligibility, plan_parallel_schedule, and verify_opportunity_freshness."
                ),
            },
            {"role": "user", "content": user_prompt},
        ]
        tool_traces: list[dict[str, Any]] = []

        # Zero automatic retries per Otari & Open Agentic Web fail-closed rules
        async with httpx.AsyncClient(transport=transport, timeout=30.0) as client:
            for _ in range(max_rounds):
                payload = self.build_chat_completion_payload(messages, include_tools=True)
                resp = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=self.build_headers(),
                    json=payload,
                )
                if resp.status_code == 421:
                    raise RuntimeError(
                        "HTTP 421 Misdirected Request from Otari: region mismatch. "
                        "Use https://eu.api.otari.ai/api/v1 for EU-region Otari keys."
                    )
                resp.raise_for_status()
                body = resp.json()
                choice = body["choices"][0]["message"]
                tool_calls = choice.get("tool_calls") or []
                if not tool_calls:
                    return {
                        "ok": True,
                        "gateway_url": self.base_url,
                        "model": self.model,
                        "answer": choice.get("content", ""),
                        "tool_traces": tool_traces,
                    }

                messages.append(choice)
                for call in tool_calls:
                    fn_name = call["function"]["name"]
                    raw_args = call["function"].get("arguments") or "{}"
                    parsed_args = json.loads(raw_args) if isinstance(raw_args, str) else raw_args
                    result = tool_executor(fn_name, parsed_args)
                    tool_traces.append({"tool": fn_name, "arguments": parsed_args, "result_ok": result.get("ok", True)})
                    messages.append(
                        {
                            "role": "tool",
                            "tool_call_id": call["id"],
                            "name": fn_name,
                            "content": json.dumps(result),
                        }
                    )

        return {
            "ok": False,
            "gateway_url": self.base_url,
            "model": self.model,
            "error": "Exceeded max_rounds before final completion.",
            "tool_traces": tool_traces,
        }


def generate_30s_connect_snippets(base_url: str) -> dict[str, Any]:
    """Return copy-paste 30-second agent connection snippets for Mozilla AI & MIT Media Lab judges."""
    root = base_url.rstrip("/")
    mcp_url = f"{root}/mcp"
    peer_url = f"{root}/opportunity_node"

    return {
        "base_url": root,
        "mcp_endpoint": mcp_url,
        "wwaw_peer_network_url": peer_url,
        "otari_gateway_defaults": {
            "us_base_url": HOSTED_OTARI_US_URL,
            "eu_base_url": HOSTED_OTARI_EU_URL,
            "recommended_model": DEFAULT_OTARI_MODEL,
            "max_tokens": 4096,
            "browser_oauth_pkce": "Built-in 'Connect with Otari' button in #agent-app (zero app registration needed)",
        },
        "snippets": {
            "otari_workspace_and_cli": (
                "# 1) Connect local coding agents through Mozilla Otari CLI in one command\n"
                "brew install mozilla-ai/tap/otari\n"
                "otari setup\n\n"
                "# 2) Register OpportunityNode in Otari Dashboard -> Workspace -> MCP servers -> Add MCP server:\n"
                f"#    Name: opportunity-node | URL: {mcp_url}\n"
                "#    Sign-in mode: Shared account (no token needed, public read) | Availability: Every request\n"
                "#    Ensure your Otari API key has the 'mcp:execute' scope enabled!"
            ),
            "claude_code": (
                "# Register OpportunityNode Streamable HTTP MCP server + launch via Mozilla Otari\n"
                f"claude mcp add --scope user --transport http opportunity-node {mcp_url}\n"
                "otari claude"
            ),
            "cursor_mcp_json": json.dumps(
                {
                    "mcpServers": {
                        "opportunity-node": {
                            "url": mcp_url,
                        }
                    }
                },
                indent=2,
            ),
            "hermes_agent": (
                "hermes plugins install otari\n"
                "hermes config set OTARI_API_KEY otk_your_key_here\n"
                f"# Add {mcp_url} to ~/.hermes/config.yaml mcp_servers, then chat:\n"
                "hermes chat --provider otari -m alibaba/qwen3.8-flash"
            ),
            "langgraph_otari_python": (
                "import httpx\n"
                "from langchain_core.tools import tool\n"
                "from langchain_otari import ChatOtari\n"
                "from langgraph.graph import START, MessagesState, StateGraph\n"
                "from langgraph.prebuilt import ToolNode, tools_condition\n\n"
                "@tool\n"
                "def search_verified_hackathons(scope: str = 'uk', free_credits_only: bool = True) -> dict:\n"
                "    \"\"\"Query OpportunityNode MCP server for verified 2026-2027 student hackathons & grants.\"\"\"\n"
                f"    r = httpx.post('{mcp_url}', json={{\n"
                "        'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call',\n"
                "        'params': {'name': 'search_opportunities', 'arguments': {'scope': scope, 'free_credits_only': free_credits_only}}\n"
                "    }}, timeout=15.0)\n"
                "    return r.json()['result']['structuredContent']\n\n"
                "llm = ChatOtari(model='alibaba/qwen3.8-flash', max_tokens=4096).bind_tools([search_verified_hackathons])\n"
                "graph = StateGraph(MessagesState)\n"
                "graph.add_node('agent', lambda s: {'messages': [llm.invoke(s['messages'])]})\n"
                "graph.add_node('tools', ToolNode([search_verified_hackathons]))\n"
                "graph.add_edge(START, 'agent')\n"
                "graph.add_conditional_edges('agent', tools_condition)\n"
                "graph.add_edge('tools', 'agent')\n"
                "app = graph.compile()\n"
            ),
            "open_agentic_web_peer_link": (
                "// Call OpportunityNode from any Worldwide Agentic Web MVP 0.3 browser site:\n"
                "// 1. Add origin to agent-manifest.json -> allowed_peers:\n"
                f"\"allowed_peers\": [\"{root}\"]\n"
                "// 2. Add network URL to your calling agent's tools & link_labels in <your_site>.hocon:\n"
                f"\"tools\": [\"{peer_url}\"],\n"
                f"\"link_labels\": {{ \"{peer_url}\": \"OpportunityNode Radar\" }}\n"
                "// 3. Verify CORS + Action Bridge contract:\n"
                f"node skills/agentify-website/scripts/check_partner.mjs {peer_url}"
            ),
        },
    }
