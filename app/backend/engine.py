"""Core deterministic engines for OpportunityNode:
- Opportunity search & filtering
- Eligibility rule verification
- Parallel schedule & deadline-collision solver
- Freshness & cryptographic SHA-256 provenance checker
- Natural-language /ask synthesizer with JSON citations
- /.well-known/agent.json, /.well-known/agent-card.json, /llms.txt builders
"""

from __future__ import annotations

import json
import math
import re
from datetime import date, datetime, timedelta, timezone
from typing import Any

from backend.dataset import (
    DATASET_SHA256,
    DATASET_VERIFIED_BASE,
    DATASET_VERSION,
    OPPORTUNITIES,
    OPPORTUNITIES_BY_ID,
)


def _parse_iso_datetime(value: str) -> datetime:
    cleaned = value.strip()
    if cleaned.endswith("Z"):
        cleaned = cleaned[:-1] + "+00:00"
    if "T" not in cleaned:
        cleaned = cleaned + "T23:59:59+00:00"
    dt = datetime.fromisoformat(cleaned)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _parse_iso_date(value: str) -> date:
    return date.fromisoformat(value.strip()[:10])


def search_opportunities(
    scope: str | None = None,
    modality: str | None = None,
    domain_tags: list[str] | str | None = None,
    deadline_before: str | None = None,
    min_prize_usd: float | int | None = None,
    query: str | None = None,
    free_credits_only: bool = False,
    limit: int = 50,
) -> dict[str, Any]:
    """Filter and rank verified hackathons, research grants, and student challenges."""
    normalized_tags: list[str] = []
    if isinstance(domain_tags, str) and domain_tags.strip():
        normalized_tags = [t.strip().lower() for t in domain_tags.split(",") if t.strip()]
    elif isinstance(domain_tags, list):
        normalized_tags = [str(t).strip().lower() for t in domain_tags if str(t).strip()]

    deadline_cutoff: datetime | None = None
    if deadline_before and str(deadline_before).strip():
        deadline_cutoff = _parse_iso_datetime(str(deadline_before))

    min_prize = float(min_prize_usd) if min_prize_usd is not None else 0.0
    q_tokens = [tok for tok in re.split(r"\W+", (query or "").lower()) if len(tok) >= 2]

    matched: list[dict[str, Any]] = []
    for item in OPPORTUNITIES:
        if scope and scope.lower() not in ("all", "any", ""):
            item_scope = item["scope"].lower()
            req_scope = scope.lower()
            if req_scope == "uk" and item_scope not in ("uk_london", "university_research"):
                continue
            elif req_scope != "uk" and item_scope != req_scope:
                continue

        if modality and modality.lower() not in ("all", "any", ""):
            if item["modality"].lower() != modality.lower():
                continue

        if normalized_tags:
            item_tags = {t.lower() for t in item["domain_tags"]}
            if not any(tag in item_tags or any(tag in it for it in item_tags) for tag in normalized_tags):
                continue

        if deadline_cutoff is not None:
            item_dt = _parse_iso_datetime(item["deadline_utc"])
            if item_dt > deadline_cutoff:
                continue

        if float(item["prize_usd"]) < min_prize:
            continue

        if free_credits_only and not item.get("has_free_credits", False):
            continue

        if q_tokens:
            haystack = " ".join(
                [
                    item["id"],
                    item["title"],
                    item["organizer"],
                    item["location"],
                    item["summary"],
                    item["category"],
                    " ".join(item["domain_tags"]),
                    " ".join(item["perks_and_credits"]),
                ]
            ).lower()
            if not all(tok in haystack for tok in q_tokens):
                continue

        matched.append(item)

    matched.sort(key=lambda r: (_parse_iso_datetime(r["deadline_utc"]), -float(r["prize_usd"])))
    sliced = matched[: max(1, min(int(limit), 100))]

    return {
        "ok": True,
        "count": len(sliced),
        "total_matching": len(matched),
        "dataset_version": DATASET_VERSION,
        "dataset_sha256": DATASET_SHA256,
        "filters_applied": {
            "scope": scope,
            "modality": modality,
            "domain_tags": normalized_tags,
            "deadline_before": deadline_before,
            "min_prize_usd": min_prize if min_prize_usd is not None else None,
            "query": query,
            "free_credits_only": free_credits_only,
        },
        "opportunities": sliced,
    }


def check_eligibility(
    opportunity_id: str,
    student_profile_json: str | dict[str, Any],
) -> dict[str, Any]:
    """Deterministically evaluate a student or builder profile against opportunity rules."""
    opp = OPPORTUNITIES_BY_ID.get(opportunity_id)
    if opp is None:
        return {
            "ok": False,
            "error": f"Unknown opportunity_id '{opportunity_id}'. Call search_opportunities first.",
            "available_sample_ids": list(OPPORTUNITIES_BY_ID.keys())[:8],
        }

    if isinstance(student_profile_json, str):
        try:
            profile = json.loads(student_profile_json) if student_profile_json.strip() else {}
        except json.JSONDecodeError as exc:
            return {
                "ok": False,
                "error": f"Invalid JSON in student_profile_json: {exc}",
            }
    elif isinstance(student_profile_json, dict):
        profile = student_profile_json
    else:
        return {"ok": False, "error": "student_profile_json must be a JSON string or object."}

    rules = opp["eligibility"]
    degree_level = str(profile.get("degree_level", "undergrad")).strip().lower()
    is_student = bool(profile.get("is_student", degree_level in {"high_school", "undergrad", "masters", "phd"}))
    country = str(profile.get("country", "GB")).strip().upper()
    uk_university = bool(profile.get("uk_university", country == "GB" and is_student))
    university_name = str(profile.get("university", "")).strip()
    can_attend_in_person = bool(profile.get("can_attend_in_person", True))
    current_city = str(profile.get("current_city", "London, UK")).strip()
    team_size = int(profile.get("team_size", 1))
    age = int(profile.get("age", 20))
    available_hardware = {str(h).strip().lower() for h in profile.get("hardware", [])}
    remote_only = bool(profile.get("remote_only", False))

    checks: list[dict[str, str]] = []
    hard_fails = 0
    warnings = 0

    # 1. Age check
    min_age = int(rules.get("age_min", 18))
    if age < min_age:
        hard_fails += 1
        checks.append({
            "criterion": "minimum_age",
            "status": "FAIL",
            "detail": f"Applicant age ({age}) is below required minimum age ({min_age}).",
        })
    else:
        checks.append({
            "criterion": "minimum_age",
            "status": "PASS",
            "detail": f"Applicant age ({age}) meets >= {min_age} requirement.",
        })

    # 2. Student enrollment & degree level check
    if rules.get("student_only") and not is_student:
        hard_fails += 1
        checks.append({
            "criterion": "student_status",
            "status": "FAIL",
            "detail": "This opportunity is strictly restricted to enrolled students.",
        })
    else:
        allowed_degrees = [d.lower() for d in rules.get("degree_levels", ["open"])]
        if "open" in allowed_degrees or degree_level in allowed_degrees:
            checks.append({
                "criterion": "degree_level",
                "status": "PASS",
                "detail": f"Degree level '{degree_level}' is permitted ({', '.join(allowed_degrees)}).",
            })
        else:
            hard_fails += 1
            checks.append({
                "criterion": "degree_level",
                "status": "FAIL",
                "detail": f"Degree level '{degree_level}' is outside permitted levels ({', '.join(allowed_degrees)}).",
            })

    # 3. Country & UK/Institution constraints
    allowed_countries = [c.upper() for c in rules.get("countries_allowed", ["GLOBAL"])]
    if "GLOBAL" not in allowed_countries and country not in allowed_countries:
        hard_fails += 1
        checks.append({
            "criterion": "country_residency",
            "status": "FAIL",
            "detail": f"Country '{country}' is not in allowed jurisdictions ({', '.join(allowed_countries)}).",
        })
    else:
        checks.append({
            "criterion": "country_residency",
            "status": "PASS",
            "detail": f"Country '{country}' satisfies geographic rules ({', '.join(allowed_countries)}).",
        })

    if rules.get("uk_university_only") and not uk_university:
        hard_fails += 1
        checks.append({
            "criterion": "uk_university_enrollment",
            "status": "FAIL",
            "detail": "Requires active enrollment at an accredited UK university.",
        })
    elif rules.get("specific_institution"):
        spec_inst = str(rules["specific_institution"])
        if university_name and university_name.lower() in spec_inst.lower():
            checks.append({
                "criterion": "institution_match",
                "status": "PASS",
                "detail": f"Institution '{university_name}' matches '{spec_inst}'.",
            })
        elif "check required" in spec_inst.lower():
            warnings += 1
            checks.append({
                "criterion": "institution_match",
                "status": "WARN",
                "detail": f"Conditional cohort note: '{spec_inst}'. Confirm cross-university slot before investing build hours.",
            })
        else:
            hard_fails += 1
            checks.append({
                "criterion": "institution_match",
                "status": "FAIL",
                "detail": f"Restricted to '{spec_inst}' (profile lists '{university_name or 'unspecified'}').",
            })

    # 4. Modality / In-person / Visa & Travel check
    req_city = rules.get("requires_in_person_city")
    if opp["modality"] == "in_person" or req_city:
        if remote_only or not can_attend_in_person:
            hard_fails += 1
            checks.append({
                "criterion": "modality_attendance",
                "status": "FAIL",
                "detail": f"Requires in-person attendance in {req_city or opp['location']}, but profile is remote-only.",
            })
        elif current_city and req_city and req_city.split(",")[0].strip().lower() not in current_city.lower():
            warnings += 1
            checks.append({
                "criterion": "modality_attendance",
                "status": "WARN",
                "detail": f"In-person attendance required in {req_city}; travel/visa logistics needed from {current_city}.",
            })
        else:
            checks.append({
                "criterion": "modality_attendance",
                "status": "PASS",
                "detail": f"In-person attendance in {req_city or opp['location']} matches profile availability.",
            })
    else:
        checks.append({
            "criterion": "modality_attendance",
            "status": "PASS",
            "detail": f"Modality '{opp['modality']}' supports remote online participation.",
        })

    # 5. Team size constraints
    t_min = int(rules.get("team_size_min", 1))
    t_max = int(rules.get("team_size_max", 5))
    if team_size < t_min:
        warnings += 1
        checks.append({
            "criterion": "team_size",
            "status": "WARN",
            "detail": f"Current team size ({team_size}) is below minimum ({t_min}); recruit {t_min - team_size} teammate(s) or co-sponsor before deadline.",
        })
    elif team_size > t_max:
        hard_fails += 1
        checks.append({
            "criterion": "team_size",
            "status": "FAIL",
            "detail": f"Team size ({team_size}) exceeds maximum allowed ({t_max}).",
        })
    else:
        checks.append({
            "criterion": "team_size",
            "status": "PASS",
            "detail": f"Team size ({team_size}) is within [{t_min}, {t_max}].",
        })

    # 6. Hardware constraints
    req_hw = [str(h).lower() for h in rules.get("requires_hardware", [])]
    missing_hw = [h for h in req_hw if h not in available_hardware]
    if missing_hw:
        warnings += 1
        checks.append({
            "criterion": "hardware_requirements",
            "status": "WARN",
            "detail": f"Missing recommended hardware: {', '.join(missing_hw)}.",
        })
    else:
        checks.append({
            "criterion": "hardware_requirements",
            "status": "PASS",
            "detail": "No blocking physical hardware required (cloud/emulator/datasets sufficient).",
        })

    if hard_fails > 0:
        verdict = "INELIGIBLE"
        score = max(0, 40 - hard_fails * 20)
    elif warnings > 0:
        verdict = "CONDITIONAL"
        score = max(60, 90 - warnings * 12)
    else:
        verdict = "ELIGIBLE"
        score = 100

    remediation = [c["detail"] for c in checks if c["status"] in {"FAIL", "WARN"}]
    if not remediation:
        remediation = [
            f"Register early at {opp['official_url']} and claim perks ({len(opp['perks_and_credits'])} available)."
        ]

    return {
        "ok": True,
        "opportunity_id": opp["id"],
        "title": opp["title"],
        "deadline_utc": opp["deadline_utc"],
        "verdict": verdict,
        "compatibility_score": score,
        "checks": checks,
        "policy_notes": rules.get("notes", ""),
        "remediation_steps": remediation,
        "sha256_digest": opp["sha256_digest"],
    }


def _expand_blackout_dates(
    blackout_dates: list[Any] | str | None,
) -> tuple[set[date], list[dict[str, str]]]:
    """Support ISO date strings, 'YYYY-MM-DD..YYYY-MM-DD' ranges, or {start, end, reason} dicts."""
    blocked: set[date] = set()
    windows: list[dict[str, str]] = []
    if not blackout_dates:
        return blocked, windows

    raw_list: list[Any]
    if isinstance(blackout_dates, str):
        stripped = blackout_dates.strip()
        if not stripped:
            return blocked, windows
        if stripped.startswith("["):
            raw_list = json.loads(stripped)
        else:
            raw_list = [part.strip() for part in stripped.split(",") if part.strip()]
    else:
        raw_list = list(blackout_dates)

    for entry in raw_list:
        if isinstance(entry, dict):
            s_date = _parse_iso_date(str(entry["start"]))
            e_date = _parse_iso_date(str(entry.get("end", entry["start"])))
            reason = str(entry.get("reason", "Blackout window"))
        else:
            text = str(entry).strip()
            if ".." in text:
                left, right = text.split("..", 1)
                s_date, e_date = _parse_iso_date(left), _parse_iso_date(right)
            elif " to " in text:
                left, right = text.split(" to ", 1)
                s_date, e_date = _parse_iso_date(left), _parse_iso_date(right)
            else:
                s_date = e_date = _parse_iso_date(text)
            reason = "Blackout date"

        if e_date < s_date:
            s_date, e_date = e_date, s_date
        windows.append({"start": s_date.isoformat(), "end": e_date.isoformat(), "reason": reason})
        cur = s_date
        while cur <= e_date:
            blocked.add(cur)
            cur += timedelta(days=1)

    return blocked, windows


def plan_parallel_schedule(
    opportunity_ids: list[str] | str,
    blackout_dates: list[Any] | str | None = None,
    weekly_hours: float | int = 20,
    reference_date: str = "2026-12-14",
) -> dict[str, Any]:
    """Detect deadline collisions, travel blackout conflicts, and compute staggered sprint blocks."""
    if isinstance(opportunity_ids, str):
        s = opportunity_ids.strip()
        ids = json.loads(s) if s.startswith("[") else [x.strip() for x in s.split(",") if x.strip()]
    else:
        ids = [str(x).strip() for x in opportunity_ids if str(x).strip()]

    if not ids:
        return {"ok": False, "error": "Provide at least one opportunity_id in opportunity_ids."}

    unknown = [oid for oid in ids if oid not in OPPORTUNITIES_BY_ID]
    if unknown:
        return {
            "ok": False,
            "error": f"Unknown opportunity_ids: {', '.join(unknown)}",
        }

    weekly_cap = max(2.0, float(weekly_hours))
    daily_cap = weekly_cap / 7.0
    ref_day = _parse_iso_date(reference_date)
    blocked_days, blackout_windows = _expand_blackout_dates(blackout_dates)

    selected = [OPPORTUNITIES_BY_ID[oid] for oid in dict.fromkeys(ids)]
    selected.sort(key=lambda r: _parse_iso_datetime(r["deadline_utc"]))

    # 1. Detect deadline collisions (<= 3 days = HIGH, <= 7 days = MEDIUM)
    collisions: list[dict[str, Any]] = []
    for i in range(len(selected)):
        dt_a = _parse_iso_datetime(selected[i]["deadline_utc"])
        for j in range(i + 1, len(selected)):
            dt_b = _parse_iso_datetime(selected[j]["deadline_utc"])
            gap_hours = round((dt_b - dt_a).total_seconds() / 3600.0, 1)
            if gap_hours <= 72:
                collisions.append({
                    "severity": "HIGH",
                    "opportunity_a": selected[i]["id"],
                    "opportunity_b": selected[j]["id"],
                    "gap_hours": gap_hours,
                    "advisory": (
                        f"Deadlines for '{selected[i]['title']}' and '{selected[j]['title']}' "
                        f"are only {gap_hours}h apart. Finish '{selected[i]['id']}' 48h early to prevent submission crunch."
                    ),
                })
            elif gap_hours <= 168:
                collisions.append({
                    "severity": "MEDIUM",
                    "opportunity_a": selected[i]["id"],
                    "opportunity_b": selected[j]["id"],
                    "gap_hours": gap_hours,
                    "advisory": (
                        f"Same-week deadline cluster ({gap_hours}h apart). Stagger video & QA blocks."
                    ),
                })

    # 2. Detect offline in-person event vs blackout conflicts + build staggered blocks
    blackout_conflicts: list[dict[str, str]] = []
    execution_blocks: list[dict[str, Any]] = []
    total_required_hours = 0.0
    latest_deadline_day = ref_day

    for idx, opp in enumerate(selected):
        est_hours = float(opp["estimated_hours"])
        total_required_hours += est_hours
        deadline_dt = _parse_iso_datetime(opp["deadline_utc"])
        deadline_day = deadline_dt.date()
        if deadline_day > latest_deadline_day:
            latest_deadline_day = deadline_day

        event_start_day = _parse_iso_date(opp["start_date"])
        if opp["modality"] == "in_person" and event_start_day in blocked_days:
            blackout_conflicts.append({
                "opportunity_id": opp["id"],
                "title": opp["title"],
                "event_date": event_start_day.isoformat(),
                "severity": "BLOCKING",
                "reason": f"In-person event in {opp['location']} falls on a declared blackout date ({event_start_day.isoformat()}).",
            })

        # Stagger target freeze date backward when collisions occur
        early_buffer_days = 1 + max(0, (len(selected) - 1 - idx) if len(selected) <= 3 else (1 if idx == 0 else 0))
        target_submit_day = max(ref_day, deadline_day - timedelta(days=early_buffer_days))

        # Walk backward over non-blackout working days to place effort
        needed_work_days = max(3, math.ceil(est_hours / max(1.5, daily_cap * 0.85)))
        work_days: list[date] = []
        cursor = target_submit_day
        guard = 0
        while len(work_days) < needed_work_days and cursor >= ref_day and guard < 365:
            if cursor not in blocked_days:
                work_days.append(cursor)
            cursor -= timedelta(days=1)
            guard += 1

        work_days.reverse()
        if not work_days:
            work_days = [ref_day]

        span_start = work_days[0]
        span_mid_1 = work_days[min(len(work_days) - 1, max(0, len(work_days) // 3))]
        span_mid_2 = work_days[min(len(work_days) - 1, max(0, (2 * len(work_days)) // 3))]
        span_end = work_days[-1]

        execution_blocks.append({
            "opportunity_id": opp["id"],
            "title": opp["title"],
            "deadline_utc": opp["deadline_utc"],
            "estimated_hours": est_hours,
            "available_non_blackout_days": len(work_days),
            "recommended_freeze_date": target_submit_day.isoformat(),
            "phases": [
                {
                    "phase": "1. Spec, Onboarding & Credits",
                    "start": span_start.isoformat(),
                    "end": span_mid_1.isoformat(),
                    "hours": round(est_hours * 0.2, 1),
                },
                {
                    "phase": "2. Core Architecture & Automated Tests",
                    "start": span_mid_1.isoformat(),
                    "end": span_mid_2.isoformat(),
                    "hours": round(est_hours * 0.55, 1),
                },
                {
                    "phase": "3. Demo Video, Compliance & 24h-Early Submit",
                    "start": span_mid_2.isoformat(),
                    "end": span_end.isoformat(),
                    "hours": round(est_hours * 0.25, 1),
                },
            ],
        })

    # Compute total non-blackout capacity across the horizon
    horizon_days = max(1, (latest_deadline_day - ref_day).days + 1)
    active_days = sum(
        1 for offset in range(horizon_days) if (ref_day + timedelta(days=offset)) not in blocked_days
    )
    available_capacity_hours = round(active_days * daily_cap, 1)
    utilization_pct = round(
        (total_required_hours / max(1.0, available_capacity_hours)) * 100.0, 1
    )

    feasible = utilization_pct <= 95.0 and len(blackout_conflicts) == 0
    if blackout_conflicts:
        risk_level = "CRITICAL_BLACKOUT_CONFLICT"
    elif utilization_pct > 100.0:
        risk_level = "OVER_CAPACITY"
    elif utilization_pct > 80.0 or any(c["severity"] == "HIGH" for c in collisions):
        risk_level = "ELEVATED_COLLISION_CLUSTER"
    else:
        risk_level = "HEALTHY"

    recommendations: list[str] = []
    if blackout_conflicts:
        for bc in blackout_conflicts:
            recommendations.append(
                f"Drop or switch to online track for '{bc['opportunity_id']}': {bc['reason']}"
            )
    if utilization_pct > 95.0:
        recommendations.append(
            f"Total effort ({total_required_hours}h) exceeds safe capacity ({available_capacity_hours}h at {weekly_cap}h/wk). "
            f"Increase weekly_hours to >= {math.ceil((total_required_hours / max(1, active_days)) * 7)}h/wk or defer the lowest-leverage track."
        )
    for col in collisions:
        if col["severity"] == "HIGH":
            recommendations.append(col["advisory"])
    if not recommendations:
        recommendations.append(
            "Schedule is well-paced with 24h+ submission buffers and zero blackout collisions."
        )

    return {
        "ok": True,
        "feasible": feasible,
        "risk_level": risk_level,
        "reference_date": ref_day.isoformat(),
        "horizon_end_date": latest_deadline_day.isoformat(),
        "weekly_hours_budget": weekly_cap,
        "active_non_blackout_days": active_days,
        "blocked_days_count": horizon_days - active_days,
        "blackout_windows": blackout_windows,
        "total_required_hours": round(total_required_hours, 1),
        "available_capacity_hours": available_capacity_hours,
        "utilization_pct": utilization_pct,
        "deadline_collisions": collisions,
        "blackout_conflicts": blackout_conflicts,
        "execution_blocks": execution_blocks,
        "recommendations": recommendations,
    }


def verify_opportunity_freshness(
    opportunity_id: str,
    reference_time: str = "2026-12-13T23:30:00Z",
) -> dict[str, Any]:
    """Return cryptographic verification receipt, bot-gate warnings, and perk breakdown."""
    opp = OPPORTUNITIES_BY_ID.get(opportunity_id)
    if opp is None:
        return {
            "ok": False,
            "error": f"Unknown opportunity_id '{opportunity_id}'.",
        }

    ref_dt = _parse_iso_datetime(reference_time)
    ver_dt = _parse_iso_datetime(opp["freshness"]["verified_at"])
    deadline_dt = _parse_iso_datetime(opp["deadline_utc"])

    age_hours = max(0.0, round((ref_dt - ver_dt).total_seconds() / 3600.0, 2))
    hours_until_deadline = round((deadline_dt - ref_dt).total_seconds() / 3600.0, 1)

    gate_code = opp["freshness"]["bot_gate_warning"]
    if "cloudflare" in gate_code or "captcha" in gate_code:
        gate_guidance = (
            "Public rules and OpportunityNode metadata are 100% agent-readable without auth. "
            "Final submission on Devpost may present anti-bot gates: autonomous agents MUST NOT bypass CAPTCHAs "
            "and must hand off final form review/submit to the human user."
        )
    elif "sso" in gate_code or "oauth" in gate_code or "otp" in gate_code or "token" in gate_code:
        gate_guidance = (
            "Overview metadata is public, but dataset/portal actions require authenticated user OAuth/SSO or API token."
        )
    else:
        gate_guidance = "Clean public HTML/API surface; safe for direct read-only agentic retrieval."

    return {
        "ok": True,
        "opportunity_id": opp["id"],
        "title": opp["title"],
        "official_url": opp["official_url"],
        "spec_url": opp["spec_url"],
        "submission_platform": opp["submission_platform"],
        "status": "expired" if hours_until_deadline < 0 else opp["freshness"]["status"],
        "verified_at": opp["freshness"]["verified_at"],
        "freshness_age_hours": age_hours,
        "hours_until_deadline": hours_until_deadline,
        "deadline_utc": opp["deadline_utc"],
        "agent_readability": opp["freshness"]["agent_readability"],
        "auth_required_for_info": opp["freshness"]["auth_required_for_info"],
        "bot_gate_warning": gate_code,
        "bot_gate_guidance": gate_guidance,
        "has_free_credits": opp["has_free_credits"],
        "perks_and_credits": opp["perks_and_credits"],
        "sha256_digest": opp["sha256_digest"],
        "dataset_sha256": DATASET_SHA256,
    }


def answer_agentic_ask(ask: str, goal: str = "") -> dict[str, Any]:
    """Natural-language GitBook-style agentic query engine returning structured Markdown + JSON citations."""
    q_text = f"{ask} {goal}".lower()

    inferred_scope: str | None = None
    if any(w in q_text for w in ["london", "uk", "ucl", "imperial", "oxford", "cambridge", "bristol", "british"]):
        inferred_scope = "uk"
    elif any(w in q_text for w in ["korea", "korean", "apac", "kr", "lg aimers"]):
        inferred_scope = "apac_kr_online"
    elif "global" in q_text:
        inferred_scope = "global_online"

    inferred_modality: str | None = None
    if any(w in q_text for w in ["online", "remote", "virtual"]):
        inferred_modality = "online"
    elif any(w in q_text for w in ["in-person", "in person", "offline", "onsite"]):
        inferred_modality = "in_person"

    tag_map = {
        "ai_agents": ["agent", "agentic", "mcp", "otari", "nanda", "a2a", "llm", "autonomous"],
        "bci_neurotech": ["bci", "neuro", "eeg", "brain", "neural", "biosignal", "psychology", "cognitive"],
        "sports_analytics": ["sport", "nfl", "football", "soccer", "esports", "valorant", "cloud9", "tracking"],
        "spatial_xr": ["xr", "vr", "ar", "spatial", "pico", "headset"],
        "open_source": ["open source", "open-source", "oss", "gsoc", "fellowship", "stipend", "lfx", "outreachy"],
        "health_bio": ["health", "clinical", "medical", "biomedical", "medtech", "hsil", "wellcome"],
        "fintech_quant": ["quant", "fintech", "market", "finance"],
        "climate_civic": ["climate", "sustainability", "carbon", "civic"],
        "creative_video": ["video", "film", "shorts", "9:16", "mp4"],
        "research_fellowship": ["research", "grant", "scholarship", "placement", "paper"],
    }
    matched_tags: list[str] = []
    for tag, keywords in tag_map.items():
        if any(kw in q_text for kw in keywords):
            matched_tags.append(tag)

    wants_credits = any(w in q_text for w in ["credit", "voucher", "perk", "free api", "gpu", "otari"])

    # Score every opportunity against question + goal
    tokens = [t for t in re.split(r"\W+", q_text) if len(t) > 2 and t not in {
        "what", "which", "are", "the", "for", "and", "with", "can", "find", "show", "best", "student", "hackathons", "hackathon", "opportunities", "2026", "2027"
    }]

    scored: list[tuple[float, dict[str, Any]]] = []
    for opp in OPPORTUNITIES:
        score = 0.0
        if inferred_scope == "uk" and opp["scope"] in ("uk_london", "university_research"):
            score += 4.0
        elif inferred_scope and opp["scope"] == inferred_scope:
            score += 4.0

        if inferred_modality and opp["modality"] == inferred_modality:
            score += 2.5

        opp_tags = set(opp["domain_tags"])
        tag_hits = len(opp_tags.intersection(matched_tags))
        score += tag_hits * 3.5

        if wants_credits and opp["has_free_credits"]:
            score += 2.5

        haystack = " ".join([
            opp["id"],
            opp["title"],
            opp["organizer"],
            opp["location"],
            opp["summary"],
            " ".join(opp["domain_tags"]),
            " ".join(opp["perks_and_credits"]),
        ]).lower()
        for tok in tokens:
            if tok in haystack:
                score += 1.2

        # Slight boost for higher prize & imminent open opportunities when ties occur
        score += min(1.5, math.log10(max(10.0, float(opp["prize_usd"]))) * 0.25)
        scored.append((score, opp))

    scored.sort(key=lambda pair: (-pair[0], _parse_iso_datetime(pair[1]["deadline_utc"])))
    top_items = [pair[1] for pair in scored[:6]]

    citations = [
        {
            "id": item["id"],
            "title": item["title"],
            "organizer": item["organizer"],
            "official_url": item["official_url"],
            "deadline_utc": item["deadline_utc"],
            "prize_usd": item["prize_usd"],
            "modality": item["modality"],
            "scope": item["scope"],
            "verified_at": item["freshness"]["verified_at"],
            "sha256_digest": item["sha256_digest"],
        }
        for item in top_items
    ]

    goal_line = f"**Agent Goal Alignment:** Tailored for `{goal}`.\n\n" if goal.strip() else ""
    md_lines = [
        f"# OpportunityNode Agentic Answer",
        "",
        f"**Query (`ask`):** {ask}",
    ]
    if goal.strip():
        md_lines.append(f"**Goal (`goal`):** {goal}")
    md_lines.extend([
        f"**Dataset Provenance:** `{DATASET_VERSION}` (`sha256:{DATASET_SHA256[:16]}…` · 45 verified records)",
        "",
        goal_line.strip(),
        "## Top Matched Verified Opportunities",
        "",
    ])
    for idx, item in enumerate(top_items, start=1):
        perks_str = "; ".join(item["perks_and_credits"][:2]) if item["perks_and_credits"] else "Standard awards"
        md_lines.append(
            f"{idx}. **[{item['title']}]({item['official_url']})** (`{item['id']}`)\n"
            f"   - **Deadline:** `{item['deadline_utc']}` | **Modality:** `{item['modality']}` (`{item['location']}`)\n"
            f"   - **Prize / Stipend:** {item['prize_summary']} (`${item['prize_usd']:,}` eq.) | **Est. Effort:** `{item['estimated_hours']}h`\n"
            f"   - **Perks & Credits:** {perks_str}\n"
            f"   - **Eligibility Note:** {item['eligibility']['notes']}"
        )

    md_lines.extend([
        "",
        "## Recommended Next MCP Tool Calls (`/mcp`)",
        f"- `check_eligibility` on `{top_items[0]['id']}` with your student profile JSON.",
        f"- `plan_parallel_schedule` across `{json.dumps([x['id'] for x in top_items[:3]])}` to verify zero deadline collisions.",
        f"- `verify_opportunity_freshness` on `{top_items[0]['id']}` to inspect bot-gate warnings and SHA-256 record integrity.",
    ])

    markdown_body = "\n".join(line for line in md_lines if line is not None)

    return {
        "ok": True,
        "ask": ask,
        "goal": goal,
        "inferred_intent": {
            "scope": inferred_scope,
            "modality": inferred_modality,
            "domain_tags": matched_tags,
            "wants_free_credits": wants_credits,
        },
        "markdown": markdown_body,
        "citations": citations,
        "recommended_mcp_calls": [
            {
                "tool": "check_eligibility",
                "arguments": {
                    "opportunity_id": top_items[0]["id"],
                    "student_profile_json": json.dumps({
                        "degree_level": "undergrad",
                        "is_student": True,
                        "country": "GB",
                        "uk_university": True,
                        "team_size": 1,
                    }),
                },
            },
            {
                "tool": "plan_parallel_schedule",
                "arguments": {
                    "opportunity_ids": [x["id"] for x in top_items[:3]],
                    "blackout_dates": ["2026-12-16..2026-12-23"],
                    "weekly_hours": 20,
                },
            },
        ],
        "provenance": {
            "dataset_version": DATASET_VERSION,
            "dataset_sha256": DATASET_SHA256,
            "total_catalog_size": len(OPPORTUNITIES),
        },
    }


MCP_TOOLS_SCHEMA: list[dict[str, Any]] = [
    {
        "name": "search_opportunities",
        "description": (
            "Search and filter 45+ verified 2026-2027 global/UK/online hackathons, AI fellowships, "
            "university build workshops, and student research grants."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "scope": {
                    "type": "string",
                    "description": "Geographic scope: 'global_online', 'uk_london', 'university_research', 'europe', 'apac_kr_online', 'uk', or 'all'.",
                },
                "modality": {
                    "type": "string",
                    "description": "Participation mode: 'online', 'in_person', 'hybrid', or 'all'.",
                },
                "domain_tags": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Domain filters e.g. ['ai_agents', 'mcp', 'bci_neurotech', 'sports_analytics', 'spatial_xr', 'open_source', 'health_bio'].",
                },
                "deadline_before": {
                    "type": "string",
                    "description": "ISO-8601 UTC cutoff timestamp or YYYY-MM-DD date (e.g. '2027-02-01').",
                },
                "min_prize_usd": {
                    "type": "number",
                    "description": "Minimum cash/stipend pool in USD.",
                },
                "query": {
                    "type": "string",
                    "description": "Optional free-text keyword search.",
                },
                "free_credits_only": {
                    "type": "boolean",
                    "description": "When true, return only opportunities offering free API, LLM, GPU, or cloud credits.",
                },
            },
        },
    },
    {
        "name": "check_eligibility",
        "description": (
            "Deterministically check whether a student or builder profile satisfies an opportunity's "
            "degree level, country/UK university rules, in-person attendance, team-size, and hardware rules."
        ),
        "inputSchema": {
            "type": "object",
            "required": ["opportunity_id", "student_profile_json"],
            "properties": {
                "opportunity_id": {
                    "type": "string",
                    "description": "Exact opportunity ID from search_opportunities (e.g. 'open-agentic-web-2027').",
                },
                "student_profile_json": {
                    "type": "string",
                    "description": (
                        "JSON string encoding student profile: {\"degree_level\":\"undergrad\",\"is_student\":true,"
                        "\"country\":\"GB\",\"uk_university\":true,\"university\":\"University College London\","
                        "\"can_attend_in_person\":true,\"remote_only\":false,\"team_size\":1,\"age\":20}"
                    ),
                },
            },
        },
    },
    {
        "name": "plan_parallel_schedule",
        "description": (
            "Detect deadline collisions, flag travel blackout conflicts with in-person events, "
            "verify weekly hour capacity, and generate staggered 3-phase execution blocks."
        ),
        "inputSchema": {
            "type": "object",
            "required": ["opportunity_ids"],
            "properties": {
                "opportunity_ids": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of opportunity IDs to execute in parallel.",
                },
                "blackout_dates": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "ISO dates or 'YYYY-MM-DD..YYYY-MM-DD' travel/exam blackout ranges.",
                },
                "weekly_hours": {
                    "type": "number",
                    "description": "Available build hours per week (default 20).",
                },
                "reference_date": {
                    "type": "string",
                    "description": "Planning start date YYYY-MM-DD (default '2026-12-14').",
                },
            },
        },
    },
    {
        "name": "verify_opportunity_freshness",
        "description": (
            "Return verification timestamp, official URL, bot-gate/CAPTCHA warnings, "
            "free API credit/perk breakdown, and canonical SHA-256 record digest."
        ),
        "inputSchema": {
            "type": "object",
            "required": ["opportunity_id"],
            "properties": {
                "opportunity_id": {
                    "type": "string",
                    "description": "Exact opportunity ID to audit.",
                },
            },
        },
    },
]


def build_well_known_agent_manifest(base_url: str) -> dict[str, Any]:
    root = base_url.rstrip("/")
    return {
        "schema_version": "open-agentic-web-agent/1.0",
        "wwaw_mvp_profile": "0.3",
        "name": "OpportunityNode",
        "slug": "opportunity_node",
        "version": "1.0.0",
        "description": (
            "Open Agentic Hackathon, Research & Student Career Opportunity Radar across UK/London & Global Online. "
            "Provides browser-executed Neuro SAN multi-agent networks, Mozilla Otari BYOK gateway routing, "
            "Streamable HTTP MCP tools, /ask natural-language citations, and /llms.txt."
        ),
        "url": f"{root}/",
        "endpoints": {
            "agent_manifest": f"{root}/agent-manifest.json",
            "agent_network_hocon_json": f"{root}/opportunity_node.network.json",
            "agent_network_peer_url": f"{root}/opportunity_node",
            "action_bridge": f"{root}/bridge/action-bridge.html",
            "a2a_agent_card": f"{root}/.well-known/agent-card.json",
            "mcp_streamable_http": f"{root}/mcp",
            "agentic_ask": f"{root}/ask?ask={{question}}&goal={{agent_goal}}",
            "llms_txt": f"{root}/llms.txt",
            "llms_full_txt": f"{root}/llms-full.txt",
            "opportunities_api": f"{root}/api/opportunities.json",
            "otari_snippets_api": f"{root}/api/otari/snippets",
        },
        "authentication": {
            "public_read": True,
            "schemes": ["none"],
            "browser_inference": "Mozilla Otari OAuth PKCE / BYOK (visitor key stays in browser, never sent to host)",
        },
        "rate_limits": {
            "public_read_rpm": 120,
            "mcp_jsonrpc_rpm": 60,
            "ask_endpoint_rpm": 60,
            "burst": 20,
        },
        "capabilities": {
            "streaming": True,
            "mcp_protocol_version": "2025-06-18",
            "a2a_discovery": True,
            "wwaw_browser_runtime": True,
            "cross_origin_action_bridge": True,
            "otari_gateway_compatible": True,
            "deny_by_default_sly_data": True,
            "static_github_pages_fallback": True,
        },
        "tools": MCP_TOOLS_SCHEMA,
        "provenance": {
            "dataset_version": DATASET_VERSION,
            "verified_at": DATASET_VERIFIED_BASE,
            "total_opportunities": len(OPPORTUNITIES),
            "dataset_sha256": DATASET_SHA256,
            "pii_sanitized": True,
            "captcha_policy": "fail_closed_human_handoff_only",
            "license": "MIT",
        },
        "nanda_agent_facts": {
            "registry_target": "https://nandaindex.org/",
            "agent_id": "nanda:opportunity-node.open-agentic-web.2027",
            "jurisdiction": "UK / Global Open Web",
            "verification_method": "SHA-256 deterministic artifact digest",
            "artifact_sha256": DATASET_SHA256,
        },
    }


def build_a2a_agent_card(base_url: str) -> dict[str, Any]:
    root = base_url.rstrip("/")
    return {
        "protocolVersion": "0.3.0",
        "name": "OpportunityNode",
        "description": (
            "Open Agentic Web & MCP Hub for discovering, eligibility-checking, freshness-auditing, "
            "and parallel-scheduling 45+ verified UK/London & Global Online hackathons, AI fellowships, and student grants."
        ),
        "url": f"{root}/",
        "preferredTransport": "MCP-Streamable-HTTP",
        "additionalInterfaces": [
            {"transport": "MCP-JSONRPC-HTTP", "url": f"{root}/mcp"},
            {"transport": "WWAW-NeuroSAN-Browser-Network", "url": f"{root}/opportunity_node"},
            {"transport": "Agentic-Ask-GET", "url": f"{root}/ask"},
        ],
        "provider": {
            "organization": "OpportunityNode Open Agentic Web Project",
            "url": f"{root}/",
        },
        "version": "1.0.0",
        "documentationUrl": f"{root}/llms.txt",
        "capabilities": {
            "streaming": True,
            "pushNotifications": False,
            "stateTransitionHistory": False,
        },
        "authentication": {
            "schemes": ["none"],
            "credentials": "Public read requires zero authentication.",
        },
        "defaultInputModes": ["text/plain", "application/json"],
        "defaultOutputModes": ["text/markdown", "application/json"],
        "skills": [
            {
                "id": "opportunity-discovery",
                "name": "Verified Hackathon & Grant Discovery",
                "description": "Filter 45+ 2026-2027 global/UK hackathons, society build sprints, and fellowships by scope, modality, prize, and free API credits.",
                "tags": ["hackathons", "grants", "uk-london", "ai-agents", "credits"],
                "examples": [
                    "Find online AI agent hackathons in January 2027 offering free LLM credits.",
                    "List London in-person university hackathons and BCI/neurotech competitions.",
                ],
            },
            {
                "id": "eligibility-verification",
                "name": "Deterministic Student Eligibility Audit",
                "description": "Evaluate degree level, UK/institution rules, team size, visa/in-person rules, and hardware needs without leaking private student PII.",
                "tags": ["eligibility", "privacy", "students", "visa"],
                "examples": [
                    "Check if a solo UK undergraduate can enter Imperial AI Ventures or Open Agentic Web.",
                ],
            },
            {
                "id": "parallel-sprint-scheduling",
                "name": "Deadline Collision & Blackout Schedule Solver",
                "description": "Detect 72h deadline clusters, travel blackout conflicts, and compute staggered 3-phase execution blocks.",
                "tags": ["scheduling", "collision-solver", "planning"],
                "examples": [
                    "Plan parallel execution for NFL BDB, Open Agentic Web, and Cloud9 with Dec 16-Jan 10 travel blackout.",
                ],
            },
            {
                "id": "freshness-and-provenance",
                "name": "Freshness, Bot-Gate & SHA-256 Provenance Check",
                "description": "Verify last-checked timestamp, bot-gate warnings, API credit perks, and SHA-256 record hashes.",
                "tags": ["provenance", "sha256", "bot-gates", "perks"],
                "examples": [
                    "Verify freshness and perks for open-agentic-web-2027.",
                ],
            },
        ],
        "rateLimits": {
            "publicReadRpm": 120,
            "mcpRpm": 60,
        },
        "provenance": {
            "datasetVersion": DATASET_VERSION,
            "datasetSha256": DATASET_SHA256,
        },
    }


def build_llms_txt(base_url: str, full: bool = False) -> str:
    root = base_url.rstrip("/")
    lines = [
        "# OpportunityNode — Open Agentic Hackathon, Research & Student Career Opportunity Radar",
        "",
        "> Public open-agentic-web hub & Streamable HTTP MCP server enabling both human students and autonomous AI agents (Mozilla Otari, Claude Code, Cursor, Hermes, Codex, LangGraph, NANDA/A2A, and Open Agentic Web browser networks) to discover, eligibility-check, freshness-audit, and schedule-match 45 verified 2026-2027 UK/London & Global Online hackathons, build workshops, and research grants.",
        "",
        "## Agentic Query Interface (`/ask`)",
        "",
        "Query OpportunityNode dynamically in natural language with structured Markdown + JSON citations:",
        "",
        "```",
        f"GET {root}/ask?ask=<question>&goal=<agent_goal>",
        "```",
        "",
        "## Machine-Readable Discovery & Protocol Endpoints",
        "",
        f"- [Open Agentic Web & NANDA Capability Manifest]({root}/.well-known/agent.json): Tools, JSON schemas, auth=none policy, rate limits, and SHA-256 dataset provenance.",
        f"- [A2A Protocol Agent Card]({root}/.well-known/agent-card.json): A2A v0.3 skills, transports, and discovery metadata.",
        f"- [Worldwide Agentic Web MVP 0.3 Site Manifest]({root}/agent-manifest.json): Browser-executable Neuro SAN network manifest routed via Mozilla Otari (`alibaba/qwen3.8-flash`).",
        f"- [Resolved Neuro SAN Multi-Agent Network]({root}/opportunity_node.network.json): Portable 2-agent JSON graph (`opportunity_concierge` + `sprint_commitment_desk`) with deny-by-default `sly_data`.",
        f"- [Streamable HTTP / JSON-RPC 2.0 MCP Server]({root}/mcp): Exposes `search_opportunities`, `check_eligibility`, `plan_parallel_schedule`, and `verify_opportunity_freshness`.",
        f"- [Static JSON Catalog]({root}/api/opportunities.json): Full 45-record curated dataset (`{DATASET_VERSION}`, `sha256:{DATASET_SHA256}`).",
        f"- [Full Corpus for LLMs]({root}/llms-full.txt): Complete opportunity catalog + MCP JSON-RPC & Mozilla Otari 30-second integration guide.",
        "",
        "## MCP Server Tools (`POST /mcp`)",
        "",
        "- `search_opportunities(scope, modality, domain_tags, deadline_before, min_prize_usd, query, free_credits_only)`",
        "- `check_eligibility(opportunity_id, student_profile_json)`",
        "- `plan_parallel_schedule(opportunity_ids, blackout_dates, weekly_hours, reference_date)`",
        "- `verify_opportunity_freshness(opportunity_id)`",
        "",
        "## Quick Connect (30 Seconds)",
        "",
        "```bash",
        f"claude mcp add --transport http opportunity-node {root}/mcp",
        "```",
    ]

    if full:
        lines.extend([
            "",
            "---",
            "",
            f"## Complete Verified Opportunity Catalog ({len(OPPORTUNITIES)} Records · `{DATASET_VERSION}`)",
            "",
        ])
        for opp in sorted(OPPORTUNITIES, key=lambda x: _parse_iso_datetime(x["deadline_utc"])):
            lines.extend([
                f"### {opp['title']} (`{opp['id']}`)",
                f"- **Organizer:** {opp['organizer']}",
                f"- **Scope / Modality:** `{opp['scope']}` · `{opp['modality']}` ({opp['location']})",
                f"- **Deadline (UTC):** `{opp['deadline_utc']}` | **Est. Effort:** `{opp['estimated_hours']}h`",
                f"- **Prize / Stipend:** {opp['prize_summary']} (`${opp['prize_usd']:,}` USD eq.)",
                f"- **Domain Tags:** {', '.join(opp['domain_tags'])}",
                f"- **Perks & Free Credits:** {'; '.join(opp['perks_and_credits']) if opp['perks_and_credits'] else 'None listed'}",
                f"- **Eligibility Rules:** degrees={opp['eligibility']['degree_levels']}, student_only={opp['eligibility']['student_only']}, team=[{opp['eligibility']['team_size_min']}..{opp['eligibility']['team_size_max']}]. {opp['eligibility']['notes']}",
                f"- **Official URL:** {opp['official_url']}",
                f"- **Freshness & Bot-Gate:** verified `{opp['freshness']['verified_at']}`, gate=`{opp['freshness']['bot_gate_warning']}`, sha256=`{opp['sha256_digest']}`",
                f"- **Summary:** {opp['summary']}",
                "",
            ])

    return "\n".join(lines) + "\n"
