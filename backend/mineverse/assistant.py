"""
Ask MINEVERSE — Natural-language Environmental Investigation Assistant.
Uses Gemini 2.5 Flash when GEMINI_API_KEY is available, with a grounded
deterministic investigation engine fallback over live site & PDF report data.
"""

from __future__ import annotations

import os
from typing import Any

try:
    from google import genai
    from google.genai import types
except Exception:  # pragma: no cover
    genai = None
    types = None


def _grounded_fallback_answer(
    question: str,
    sites_bundle: list[dict[str, Any]],
    selected_site_id: str | None,
    latest_analyses: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    q = question.lower()
    sorted_by_risk = sorted(
        sites_bundle,
        key=lambda s: s["governance"]["risk_score"],
        reverse=True,
    )
    highest = sorted_by_risk[0]
    target = next(
        (s for s in sites_bundle if s["id"] == selected_site_id),
        highest,
    )

    # Check if user asked about a specific site by name
    for s in sites_bundle:
        first_word = s["name"].split()[0].lower()
        if first_word in q or s["id"] in q:
            target = s
            break

    gov = target["governance"]
    met = target["metrics"]
    sar = gov["sentinel1_sar"]
    leg = gov["legality"]
    analysis = latest_analyses.get(target["id"])

    if any(k in q for k in ["which", "attention", "worst", "priority", "highest", "most risk"]):
        top = sorted_by_risk[0]
        t_gov = top["governance"]
        t_met = top["metrics"]
        answer = (
            f"**{top['name']}** ({top['state']}) requires the highest immediate attention "
            f"with a **{t_gov['risk_level']} Risk** score of **{t_gov['risk_score']}/100** "
            f"({t_gov['legality']['label']}). "
            f"TerraDiff detected **{t_met['vegetation_loss_ha']} ha** vegetation loss, "
            f"**{t_met['outside_boundary_ha']} ha** outside the lease boundary, and a "
            f"Sentinel-1 radar drop of **{t_gov['sentinel1_sar']['vv_change_db']} dB**."
        )
        referenced = [top["id"]]
    elif any(k in q for k in ["why", "flag", "discrepanc", "report", "mismatch", "claim"]):
        if analysis:
            flagged = [c for c in analysis.get("claims", []) if c.get("status") == "Inconsistent"]
            details = "; ".join(f"{c['claim']} ({c['evidence']})" for c in flagged[:2])
            answer = (
                f"**{target['name']}** scored **{analysis['compliance_score']}/100** in the AI Evidence Check "
                f"for `{analysis['report_filename']}`. "
                f"{len(flagged)} claim(s) conflicted with satellite findings"
                + (f": {details}." if details else ".")
            )
        else:
            reasons = " ".join(gov["risk_reasons"][:3])
            answer = (
                f"**{target['name']}** is classified as **{gov['risk_level']} Risk ({gov['risk_score']}/100)** "
                f"and **{leg['label']}**. Key drivers: {reasons}"
            )
        referenced = [target["id"]]
    elif any(k in q for k in ["boundary", "legal", "illegal", "encroach", "outside"]):
        answer = (
            f"For **{target['name']}**, legal boundary overlay shows **{leg['inside_lease_ha']} ha** "
            f"inside the sanctioned lease and **{leg['outside_boundary_ha']} ha** outside the boundary "
            f"(status: **{leg['label']}**). Nearest water buffer is **{leg['water_buffer_m']} m** "
            f"near {leg['protected_zone']}."
        )
        referenced = [target["id"]]
    elif any(k in q for k in ["community", "village", "water", "people", "river", "farm"]):
        assets = gov.get("community_assets", [])
        summary = "; ".join(
            f"{a['name']} ({a['category']}, {a['distance_km']} km — {a['concern']})"
            for a in assets[:3]
        )
        answer = (
            f"Nearby receptors around **{target['name']}**: {summary}. "
            f"Total NDWI water-surface change detected is **{met['water_change_ha']} ha**."
        )
        referenced = [target["id"]]
    elif any(k in q for k in ["extract", "volume", "ton", "production", "mineral", "depth"]):
        intel = target.get("intelligence", {})
        ext = intel.get("extraction", {})
        answer = (
            f"For **{target['name']}**, the estimated extracted volume is "
            f"**{ext.get('estimated_volume_m3', 0):,} m3** (~**{ext.get('estimated_tonnage_mt', 0)} Mt**, "
            f"estimated from the satellite pit footprint) across **{ext.get('active_benches', 5)} benches** "
            f"reaching **{ext.get('pit_max_depth_m', 90)} m** max depth ({ext.get('ore_grade_summary', target['mineral'])})."
        )
        referenced = [target["id"]]
    elif any(k in q for k in ["temp", "iot", "sensor", "dust", "vibrat", "slope", "stability", "anomal"]):
        intel = target.get("intelligence", {})
        slp = intel.get("slope_stability", {})
        sensors = intel.get("iot_sensors", {}).get("readings", [])
        top_sens = ", ".join(f"{r['name']}: {r['value']} {r['unit']} ({r['status']})" for r in sensors[:3])
        answer = (
            f"Smart mining telemetry for **{target['name']}** — Slope Stability: "
            f"**{slp.get('overall_status', 'Watch')}** (FoS **{slp.get('overall_fos', 1.2)}**, "
            f"**{slp.get('max_displacement_mm_wk', 5.0)} mm/wk**). "
            f"Simulated IoT readings: {top_sens}."
        )
        referenced = [target["id"]]
    elif any(k in q for k in ["next", "recommend", "do", "action", "checklist", "inspect"]):
        steps = " ".join(f"({i+1}) {step}" for i, step in enumerate(gov["inspection_checklist"][:3]))
        answer = f"Recommended next steps for **{target['name']}**: {steps}"
        referenced = [target["id"]]
    else:
        answer = (
            f"**{target['name']}** ({target['state']}) currently holds a **{gov['risk_level']} Risk "
            f"({gov['risk_score']}/100)** rating ({leg['label']}). "
            f"Detected changes (2020→2026): **{met['vegetation_loss_ha']} ha** vegetation loss, "
            f"**{met['water_change_ha']} ha** water shift, **{met['new_bare_land_ha']} ha** bare land, "
            f"**{leg['outside_boundary_ha']} ha** outside lease, and Sentinel-1 VV drop of **{sar['vv_change_db']} dB**."
        )
        referenced = [target["id"]]

    return {
        "answer": answer,
        "mode": "grounded_investigation_engine",
        "referenced_sites": referenced,
        "suggested_questions": [
            "Which mining location needs attention?",
            f"Why was {target['name']} flagged?",
            f"Is there encroachment outside {target['name']}'s legal boundary?",
            f"What nearby communities are affected around {target['name']}?",
        ],
    }


def answer_investigation_question(
    question: str,
    sites_bundle: list[dict[str, Any]],
    selected_site_id: str | None = None,
    latest_analyses: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    latest_analyses = latest_analyses or {}
    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not api_key or api_key == "your_gemini_api_key_here" or genai is None:
        return _grounded_fallback_answer(
            question, sites_bundle, selected_site_id, latest_analyses
        )

    context_lines = []
    for s in sites_bundle:
        g = s["governance"]
        m = s["metrics"]
        context_lines.append(
            f"- {s['name']} (id={s['id']}, {s['state']}): Risk={g['risk_level']} ({g['risk_score']}/100), "
            f"Legality={g['legality']['label']}, VegLoss={m['vegetation_loss_ha']}ha, "
            f"WaterChange={m['water_change_ha']}ha, BareLand={m['new_bare_land_ha']}ha, "
            f"OutsideLease={g['legality']['outside_boundary_ha']}ha, S1_VV={g['sentinel1_sar']['vv_change_db']}dB, "
            f"EstVolM3={s.get('intelligence', {}).get('extraction', {}).get('estimated_volume_m3', 0)}, "
            f"SlopeFoS={s.get('intelligence', {}).get('slope_stability', {}).get('overall_fos', 1.2)}"
        )

    prompt = (
        "You are Ask MINEVERSE, an environmental investigation assistant.\n"
        "Answer the user's question concisely in 2-4 plain-English sentences using ONLY the live data below.\n"
        "Always frame findings as decision support for human field verification.\n\n"
        f"SELECTED SITE ID: {selected_site_id or 'korba_east'}\n"
        "LIVE SITE METRICS:\n"
        + "\n".join(context_lines)
        + f"\n\nUSER QUESTION: {question}"
    )

    try:
        client = genai.Client(api_key=api_key)
        resp = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.2),
        )
        text = (resp.text or "").strip()
        if not text:
            raise ValueError("Empty Gemini answer")
        return {
            "answer": text,
            "mode": "gemini-2.5-flash",
            "referenced_sites": [selected_site_id or "korba_east"],
            "suggested_questions": [
                "Which mining location needs attention?",
                "What environmental changes were detected?",
                "What are the recommended next steps?",
            ],
        }
    except Exception:
        return _grounded_fallback_answer(
            question, sites_bundle, selected_site_id, latest_analyses
        )
