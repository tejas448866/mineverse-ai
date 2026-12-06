"""
MINEVERSE AI - Powered by TerraDiff
FastAPI backend serving Sentinel-1/2 satellite change maps, legal boundary overlay,
AI compliance report checking, smart risk alerts, Ask MINEVERSE AI assistant,
land restoration simulation, and one-click PDF investigation reports.
"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from mineverse.analyzer import analyze_report_with_gemini
from mineverse.assistant import answer_investigation_question
from restoration.simulator import simulate_restoration
from satellite.stac_client import (
    fetch_live_satellite_feed,
    fetch_satellite_preview_png,
    query_custom_comparison,
)
from storage.db import list_analyses, log_analytics_event, save_analysis
from terradiff.governance import compute_site_governance
from terradiff.mining_intelligence import compute_mining_intelligence
from terradiff.report_pdf import generate_investigation_pdf
from terradiff.seed_data import REPORTS_DIR, SITES_CATALOG, STATIC_SITES_DIR, ensure_seeded_assets

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
MAX_PDF_BYTES = 10 * 1024 * 1024  # 10 MB

_SITE_METRICS_CACHE: dict[str, dict[str, Any]] = {}
_LATEST_ANALYSES_CACHE: dict[str, dict[str, Any]] = {}


@asynccontextmanager
async def lifespan(_: FastAPI):
    STATIC_DIR.mkdir(parents=True, exist_ok=True)
    _SITE_METRICS_CACHE.update(ensure_seeded_assets())
    yield


app = FastAPI(
    title="MINEVERSE AI - Powered by TerraDiff",
    version="1.1.0",
    lifespan=lifespan,
)

allowed_origins = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STATIC_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


def _get_site_or_404(site_id: str) -> dict[str, Any]:
    for s in SITES_CATALOG:
        if s["id"] == site_id:
            return s
    raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found.")


def _ensure_metrics() -> None:
    if not _SITE_METRICS_CACHE:
        _SITE_METRICS_CACHE.update(ensure_seeded_assets())


class SimulateRequest(BaseModel):
    site_id: str = "korba_east"
    reclaimed_area_ha: float = Field(default=25.0, ge=1.0, le=500.0)
    plantation_density_per_ha: int = Field(default=1100, ge=200, le=2500)
    years: int = Field(default=8, ge=2, le=20)
    strategy: str = "afforestation"
    user_email: str | None = None


class AnalyticsRequest(BaseModel):
    event_name: str
    user_email: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class AskRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=600)
    site_id: str | None = None
    user_email: str | None = None


class SatelliteCompareRequest(BaseModel):
    site_id: str = "korba_east"
    start_before: str = "2020-01-01"
    end_before: str = "2020-12-31"
    start_after: str = "2025-11-01"
    end_after: str = "2026-12-31"
    max_cloud_pct: float = Field(default=25.0, ge=1.0, le=100.0)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "mineverse-ai-terradiff"}


@app.get("/sites")
def get_sites() -> dict[str, Any]:
    """Return the preloaded mining sites with Sentinel-1/2 metrics, legal overlay & risk."""
    _ensure_metrics()

    enriched = []
    for s in SITES_CATALOG:
        metrics = _SITE_METRICS_CACHE.get(s["id"], {})
        governance = compute_site_governance(
            s, metrics, _LATEST_ANALYSES_CACHE.get(s["id"])
        )
        enriched.append(
            {
                "id": s["id"],
                "name": s["name"],
                "state": s["state"],
                "mineral": s["mineral"],
                "is_sample_data": s["is_sample_data"],
                "data_label": s["data_label"],
                "center": s["center"],
                "bounds": s["bounds"],
                "lease_boundary": s["lease_boundary"],
                "nearest_community": s["nearest_community"],
                "initial_score": s["initial_score"],
                "baseline_verified": s["baseline_verified"],
                "baseline_flagged": s["baseline_flagged"],
                "sample_report_filename": s["sample_report_filename"],
                "metrics": metrics,
                "governance": governance,
            }
        )
    return {"sites": enriched}


@app.get("/change-map/{site_id}")
def get_change_map(site_id: str) -> dict[str, Any]:
    """Return TerraDiff Sentinel-1/2 overlays, legal boundary metrics & community assets."""
    site = _get_site_or_404(site_id)
    _ensure_metrics()

    metrics = _SITE_METRICS_CACHE.get(site_id)
    if not metrics:
        raise HTTPException(status_code=500, detail="Cached TerraDiff metrics missing.")

    governance = compute_site_governance(
        site, metrics, _LATEST_ANALYSES_CACHE.get(site_id)
    )

    return {
        "site": {
            "id": site["id"],
            "name": site["name"],
            "state": site["state"],
            "is_sample_data": site["is_sample_data"],
            "data_label": site["data_label"],
            "center": site["center"],
            "bounds": site["bounds"],
            "lease_boundary": site["lease_boundary"],
            "nearest_community": site["nearest_community"],
        },
        "metrics": metrics,
        "governance": governance,
        "legend": [
            {
                "key": "vegetation",
                "label": "Vegetation Loss (NDVI < -0.18)",
                "color": "#ef4444",
                "pattern": "Diagonal stripes",
                "hectares": metrics["vegetation_loss_ha"],
            },
            {
                "key": "water",
                "label": "Water Body Change (NDWI shift)",
                "color": "#3b82f6",
                "pattern": "Dotted matrix",
                "hectares": metrics["water_change_ha"],
            },
            {
                "key": "bare",
                "label": "New Bare / Excavated Land (NDBI)",
                "color": "#eab308",
                "pattern": "Crosshatch grid",
                "hectares": metrics["new_bare_land_ha"],
            },
        ],
    }


@app.get("/sample-reports/{filename}")
def download_sample_report(filename: str):
    """Serve seeded sample inspection PDFs so judges can test or inspect them."""
    safe_name = Path(filename).name
    target = REPORTS_DIR / safe_name
    if not target.exists():
        raise HTTPException(status_code=404, detail="Sample report not found.")
    return FileResponse(
        path=str(target),
        media_type="application/pdf",
        filename=safe_name,
    )


@app.get("/export-report/{site_id}")
def export_investigation_report(site_id: str):
    """Generate and download a complete A4 PDF environmental investigation report."""
    site = _get_site_or_404(site_id)
    _ensure_metrics()
    metrics = _SITE_METRICS_CACHE[site_id]
    latest_analysis = _LATEST_ANALYSES_CACHE.get(site_id)
    governance = compute_site_governance(site, metrics, latest_analysis)
    intelligence = compute_mining_intelligence(site, metrics, governance)

    pdf_bytes = generate_investigation_pdf(
        site, metrics, governance, latest_analysis, intelligence
    )
    log_analytics_event("report_exported", "demo@mineverse.ai", {"site_id": site_id})

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{site_id}_investigation_report.pdf"'
        },
    )


@app.post("/analyze-report")
async def analyze_report(
    site_id: str = Form(...),
    user_email: str | None = Form(default=None),
    sample_report_filename: str | None = Form(default=None),
    file: UploadFile | None = File(default=None),
) -> dict[str, Any]:
    """
    Upload a PDF inspection report (or select a seeded sample PDF),
    extract text via PyMuPDF, and compare claims against TerraDiff metrics.
    """
    site = _get_site_or_404(site_id)
    _ensure_metrics()
    metrics = _SITE_METRICS_CACHE[site_id]

    if file is not None:
        if not file.filename or not file.filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400, detail="Only PDF files (.pdf) are supported."
            )
        pdf_bytes = await file.read()
        if len(pdf_bytes) == 0:
            raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")
        if len(pdf_bytes) > MAX_PDF_BYTES:
            raise HTTPException(
                status_code=400,
                detail="PDF exceeds the 10 MB size limit. Please upload a smaller report.",
            )
        filename = file.filename
    elif sample_report_filename:
        safe_name = Path(sample_report_filename).name
        sample_path = REPORTS_DIR / safe_name
        if not sample_path.exists():
            raise HTTPException(status_code=404, detail="Sample PDF not found.")
        pdf_bytes = sample_path.read_bytes()
        filename = safe_name
    else:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file or choose a sample inspection report.",
        )

    try:
        analysis = analyze_report_with_gemini(pdf_bytes, filename, site, metrics)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    analysis["user_email"] = user_email or "demo@mineverse.ai"
    saved = save_analysis(analysis)
    _LATEST_ANALYSES_CACHE[site_id] = analysis
    log_analytics_event(
        "analysis_run",
        analysis["user_email"],
        {
            "site_id": site_id,
            "score": analysis["compliance_score"],
            "mode": analysis["mode"],
        },
    )
    analysis["history_id"] = saved["id"]
    analysis["created_at"] = saved["created_at"]
    return analysis


@app.post("/simulate")
def run_simulation(req: SimulateRequest) -> dict[str, Any]:
    """Run land & water restoration simulation over time."""
    site = _get_site_or_404(req.site_id)
    _ensure_metrics()
    metrics = _SITE_METRICS_CACHE[req.site_id]

    base_veg = max(16.0, min(55.0, 42.0 + metrics["ndvi_change_pct"] * 0.4))
    result = simulate_restoration(
        reclaimed_area_ha=req.reclaimed_area_ha,
        plantation_density_per_ha=req.plantation_density_per_ha,
        years=req.years,
        base_vegetation_pct=base_veg,
        strategy=req.strategy,
    )
    log_analytics_event(
        "simulator_run",
        req.user_email,
        {
            "site_id": site["id"],
            "area_ha": req.reclaimed_area_ha,
            "years": req.years,
            "strategy": req.strategy,
        },
    )
    return result


@app.post("/ask")
def ask_mineverse(req: AskRequest) -> dict[str, Any]:
    """Answer natural-language questions using live site findings, mining intelligence & PDF analyses."""
    _ensure_metrics()
    bundle = []
    for s in SITES_CATALOG:
        m = _SITE_METRICS_CACHE[s["id"]]
        g = compute_site_governance(s, m, _LATEST_ANALYSES_CACHE.get(s["id"]))
        intel = compute_mining_intelligence(s, m, g)
        bundle.append({**s, "metrics": m, "governance": g, "intelligence": intel})

    result = answer_investigation_question(
        question=req.question,
        sites_bundle=bundle,
        selected_site_id=req.site_id,
        latest_analyses=_LATEST_ANALYSES_CACHE,
    )
    log_analytics_event("ask_mineverse", req.user_email, {"site_id": req.site_id})
    return result


@app.get("/history")
def get_history(user_email: str | None = None) -> dict[str, Any]:
    """Return saved analyses for the current user or demo session."""
    return {"analyses": list_analyses(user_email)}


@app.post("/analytics")
def post_analytics(req: AnalyticsRequest) -> dict[str, str]:
    log_analytics_event(req.event_name, req.user_email, req.metadata)
    return {"status": "logged"}


@app.get("/satellite/feed/{site_id}")
def get_live_satellite_feed(
    site_id: str,
    max_cloud: float = Query(default=25.0, ge=1.0, le=100.0),
    refresh: bool = Query(default=False),
) -> dict[str, Any]:
    """Fetch live Copernicus Sentinel-1 SAR & Sentinel-2 L2A scenes from Planetary Computer STAC."""
    site = _get_site_or_404(site_id)
    return fetch_live_satellite_feed(site, max_cloud_pct=max_cloud, refresh=refresh)


@app.get("/satellite/preview/{site_id}/{layer}")
def get_live_satellite_preview(site_id: str, layer: str):
    """Serve live bbox-cropped Sentinel-1/2 PNG preview with TerraDiff static fallback."""
    site = _get_site_or_404(site_id)
    if layer not in {"s2_before", "s2_after", "s1_vv"}:
        raise HTTPException(status_code=400, detail="Layer must be s2_before, s2_after, or s1_vv.")

    png_bytes = fetch_satellite_preview_png(site, layer)
    if png_bytes:
        return Response(
            content=png_bytes,
            media_type="image/png",
            headers={"Cache-Control": "public, max-age=3600"},
        )

    _ensure_metrics()
    fallback_file = "before.png" if layer == "s2_before" else "after.png"
    fallback_path = STATIC_SITES_DIR / site_id / fallback_file
    if fallback_path.exists():
        return FileResponse(str(fallback_path), media_type="image/png")
    raise HTTPException(status_code=503, detail="Live satellite preview unavailable.")


@app.post("/satellite/compare")
def post_satellite_compare(req: SatelliteCompareRequest) -> dict[str, Any]:
    """Query Copernicus Sentinel-1 & Sentinel-2 imagery across custom date windows."""
    site = _get_site_or_404(req.site_id)
    return query_custom_comparison(
        site=site,
        start_before=req.start_before,
        end_before=req.end_before,
        start_after=req.start_after,
        end_after=req.end_after,
        max_cloud_pct=req.max_cloud_pct,
    )


@app.get("/mining-intelligence/{site_id}")
def get_mining_intelligence(site_id: str) -> dict[str, Any]:
    """Return 3D extraction estimates, simulated IoT telemetry, slope stability & AI anomalies."""
    site = _get_site_or_404(site_id)
    _ensure_metrics()
    metrics = _SITE_METRICS_CACHE[site_id]
    governance = compute_site_governance(site, metrics, _LATEST_ANALYSES_CACHE.get(site_id))
    return compute_mining_intelligence(site, metrics, governance)


# Serve built React frontend if present (unified local & tunnel deployment)
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"
if (FRONTEND_DIST_DIR / "assets").exists():
    app.mount(
        "/assets",
        StaticFiles(directory=str(FRONTEND_DIST_DIR / "assets")),
        name="frontend-assets",
    )


@app.get("/")
def serve_frontend():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.exists():
        return FileResponse(str(index_file))
    return {"status": "ok", "service": "mineverse-ai-terradiff", "docs": "/docs"}
