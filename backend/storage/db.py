"""
Supabase persistence + local seeded fallback for saved analyses and analytics events.
"""

from __future__ import annotations

import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

try:
    from supabase import Client, create_client
except Exception:  # pragma: no cover
    Client = Any
    create_client = None


def _get_supabase() -> Client | None:
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key or "your-project" in url or create_client is None:
        return None
    try:
        return create_client(url, key)
    except Exception:
        return None


_LOCAL_STORE_PATH = Path(tempfile.gettempdir()) / "mineverse_ai_local_store.json"


def _load_local_store() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    if _LOCAL_STORE_PATH.exists():
        try:
            data = json.loads(_LOCAL_STORE_PATH.read_text(encoding="utf-8"))
            analyses = data.get("analyses")
            events = data.get("events")
            if isinstance(analyses, list) and isinstance(events, list):
                return analyses, events
        except Exception:
            pass
    return list(_DEFAULT_LOCAL_ANALYSES), []


def _persist_local_store() -> None:
    try:
        _LOCAL_STORE_PATH.write_text(
            json.dumps({"analyses": _LOCAL_ANALYSES, "events": _LOCAL_EVENTS}, indent=2),
            encoding="utf-8",
        )
    except Exception:
        pass


# In-memory seeded fallback (+ temp file persistence) so demo works immediately without external DB setup
_DEFAULT_LOCAL_ANALYSES: list[dict[str, Any]] = [
    {
        "id": "seed-korba-001",
        "user_email": "demo@mineverse.ai",
        "site_id": "korba_east",
        "site_name": "Korba East Coalfield",
        "report_filename": "korba_east_inspection_2026_flagged.pdf",
        "compliance_score": 41,
        "verified_count": 0,
        "inconsistent_count": 3,
        "cannot_verify_count": 1,
        "summary": "Seeded baseline: 3 claims flagged inconsistent with Sentinel-2 NDVI/NDWI change detection.",
        "mode": "seeded_demo",
        "created_at": "2026-11-28T10:15:00Z",
    },
    {
        "id": "seed-ballari-002",
        "user_email": "demo@mineverse.ai",
        "site_id": "ballari_south",
        "site_name": "Ballari South Iron Ore Belt",
        "report_filename": "ballari_south_inspection_2026_compliant.pdf",
        "compliance_score": 84,
        "verified_count": 3,
        "inconsistent_count": 0,
        "cannot_verify_count": 0,
        "summary": "Seeded baseline: Reported reclamation and pit expansion align with sample imagery.",
        "mode": "seeded_demo",
        "created_at": "2026-12-01T14:30:00Z",
    },
]

_LOCAL_ANALYSES, _LOCAL_EVENTS = _load_local_store()


def save_analysis(record: dict[str, Any]) -> dict[str, Any]:
    entry = {
        "id": str(uuid4()),
        "user_email": record.get("user_email") or "demo@mineverse.ai",
        "site_id": record["site_id"],
        "site_name": record["site_name"],
        "report_filename": record.get("report_filename", "uploaded_report.pdf"),
        "compliance_score": int(record["compliance_score"]),
        "verified_count": int(record.get("verified_count", 0)),
        "inconsistent_count": int(record.get("inconsistent_count", 0)),
        "cannot_verify_count": int(record.get("cannot_verify_count", 0)),
        "claims": record.get("claims", []),
        "summary": record.get("summary", ""),
        "mode": record.get("mode", "gemini-2.5-flash"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    sb = _get_supabase()
    if sb is not None:
        try:
            sb.table("analyses").insert(
                {
                    "user_email": entry["user_email"],
                    "site_id": entry["site_id"],
                    "site_name": entry["site_name"],
                    "report_filename": entry["report_filename"],
                    "compliance_score": entry["compliance_score"],
                    "verified_count": entry["verified_count"],
                    "inconsistent_count": entry["inconsistent_count"],
                    "cannot_verify_count": entry["cannot_verify_count"],
                    "claims": entry["claims"],
                    "summary": entry["summary"],
                    "mode": entry["mode"],
                }
            ).execute()
        except Exception:
            pass

    _LOCAL_ANALYSES.insert(0, entry)
    _persist_local_store()
    return entry


def list_analyses(user_email: str | None = None) -> list[dict[str, Any]]:
    sb = _get_supabase()
    if sb is not None:
        try:
            q = sb.table("analyses").select("*").order("created_at", desc=True).limit(25)
            if user_email:
                q = q.eq("user_email", user_email)
            res = q.execute()
            if res.data:
                return res.data
        except Exception:
            pass

    if user_email:
        filtered = [a for a in _LOCAL_ANALYSES if a.get("user_email") in (user_email, "demo@mineverse.ai")]
        return filtered[:25]
    return _LOCAL_ANALYSES[:25]


def log_analytics_event(event_name: str, user_email: str | None, metadata: dict[str, Any]) -> None:
    payload = {
        "event_name": event_name,
        "user_email": user_email or "demo@mineverse.ai",
        "metadata": metadata,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    sb = _get_supabase()
    if sb is not None:
        try:
            sb.table("analytics_events").insert(
                {
                    "event_name": payload["event_name"],
                    "user_email": payload["user_email"],
                    "metadata": payload["metadata"],
                }
            ).execute()
        except Exception:
            pass
    _LOCAL_EVENTS.append(payload)
    _persist_local_store()
