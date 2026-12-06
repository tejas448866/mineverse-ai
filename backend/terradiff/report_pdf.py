"""
One-Click Environmental Investigation PDF Report Generator (PyMuPDF / fitz).
Produces an A4 evidence report containing LIVE ESA Copernicus Sentinel-1/2 imagery,
spectral metrics, legal boundary classification, AI cross-check claims, and field inspection steps.
Styled strictly in Deep Crimson Burgundy (#790B13) & Warm Ivory Cream (#FFF0DC).
"""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import fitz  # PyMuPDF

from satellite.stac_client import fetch_live_satellite_feed, fetch_satellite_preview_png

BASE_DIR = Path(__file__).resolve().parent.parent

# Strict Dual Palette: Deep Crimson Burgundy (#790B13) & Warm Ivory Cream (#FFF0DC)
CRIMSON = (121 / 255, 11 / 255, 19 / 255)        # #790B13
DARK_CRIMSON = (74 / 255, 6 / 255, 11 / 255)    # Deep shade of #790B13 for crisp contrast
IVORY = (255 / 255, 240 / 255, 220 / 255)       # #FFF0DC
TEXT_DARK = (55 / 255, 6 / 255, 10 / 255)
TEXT_MUTED = (105 / 255, 42 / 255, 48 / 255)
WHITE = (1.0, 1.0, 1.0)


def _draw_wrapped(
    page: fitz.Page,
    x: float,
    y: float,
    text: str,
    max_width: float,
    fontsize: float = 9.5,
    color=TEXT_DARK,
) -> float:
    words = text.split()
    line = ""
    cur_y = y
    for word in words:
        cand = f"{line} {word}".strip()
        if fitz.get_text_length(cand, fontname="helv", fontsize=fontsize) <= max_width:
            line = cand
        else:
            page.insert_text((x, cur_y), line, fontsize=fontsize, fontname="helv", color=color)
            cur_y += fontsize * 1.38
            line = word
    if line:
        page.insert_text((x, cur_y), line, fontsize=fontsize, fontname="helv", color=color)
        cur_y += fontsize * 1.38
    return cur_y


def generate_investigation_pdf(
    site: dict[str, Any],
    metrics: dict[str, Any],
    governance: dict[str, Any],
    latest_analysis: dict[str, Any] | None = None,
    intelligence: dict[str, Any] | None = None,
) -> bytes:
    """Build a downloadable A4 PDF investigation report with real Copernicus satellite imagery."""
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)  # A4 portrait

    # Fetch live Copernicus Sentinel-1 & Sentinel-2 feed + PNG streams
    live_feed = fetch_live_satellite_feed(site)
    s2_before_meta = live_feed.get("sentinel2_before", {}).get("scene")
    s2_after_meta = live_feed.get("sentinel2_after", {}).get("scene")
    s1_meta = live_feed.get("sentinel1_sar", {}).get("scene")

    s2_before_bytes = fetch_satellite_preview_png(site, "s2_before")
    s2_after_bytes = fetch_satellite_preview_png(site, "s2_after")
    s1_vv_bytes = fetch_satellite_preview_png(site, "s1_vv")

    # Header Banner (#790B13 Crimson + #FFF0DC Ivory accent stripe)
    page.draw_rect(fitz.Rect(0, 0, 595, 76), color=CRIMSON, fill=CRIMSON)
    page.draw_rect(fitz.Rect(0, 72, 595, 76), color=IVORY, fill=IVORY)
    page.insert_text(
        (36, 30),
        "MINEVERSE AI — ENVIRONMENTAL INVESTIGATION REPORT",
        fontsize=14,
        fontname="helv",
        color=IVORY,
    )
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    source_tag = (
        "Live ESA Copernicus STAC (Sentinel-1 + Sentinel-2)"
        if live_feed.get("status") == "live"
        else "TerraDiff Cached Baseline"
    )
    page.insert_text(
        (36, 50),
        f"{source_tag}  |  Generated: {ts}",
        fontsize=9,
        fontname="helv",
        color=IVORY,
    )

    # Site Summary Box (#FFF0DC fill with #790B13 border)
    y = 92
    page.draw_rect(fitz.Rect(36, y, 559, y + 66), color=CRIMSON, fill=IVORY, width=0.9)
    page.insert_text(
        (48, y + 20),
        f"Site: {site['name']} ({site['state']})",
        fontsize=12,
        fontname="helv",
        color=DARK_CRIMSON,
    )
    page.insert_text(
        (48, y + 36),
        f"Mineral: {site['mineral']}  |  Center: {site['center'][0]:.4f}, {site['center'][1]:.4f}  |  Mode: {live_feed.get('status', 'cached').upper()}",
        fontsize=9,
        fontname="helv",
        color=TEXT_MUTED,
    )
    leg = governance["legality"]
    page.insert_text(
        (48, y + 53),
        f"Risk Level: {governance['risk_level'].upper()} ({governance['risk_score']}/100)   |   Legal Boundary: {leg['label']}",
        fontsize=9.5,
        fontname="helv",
        color=CRIMSON,
    )

    # Real Satellite Imagery Row (Live Sentinel-2 2020, Sentinel-2 2026, Sentinel-1 SAR VV)
    y = 176
    page.insert_text(
        (36, y),
        "1. REAL COPERNICUS SATELLITE EVIDENCE (SENTINEL-2 OPTICAL & SENTINEL-1 SAR)",
        fontsize=10.2,
        fontname="helv",
        color=CRIMSON,
    )
    y += 10
    site_dir = BASE_DIR / "static" / "sites" / site["id"]

    cap_before = (
        f"2020 S2 ({s2_before_meta['date']} | {s2_before_meta['cloud_cover_pct']}% cloud)"
        if s2_before_meta
        else "2020 Baseline (Sentinel-2)"
    )
    cap_after = (
        f"2026 S2 ({s2_after_meta['date']} | {s2_after_meta['cloud_cover_pct']}% cloud)"
        if s2_after_meta
        else "2026 Current (Sentinel-2)"
    )
    cap_s1 = (
        f"2026 S1 SAR VV ({s1_meta['date']} | IW)"
        if s1_meta
        else "TerraDiff Change Overlay"
    )

    img_specs = [
        (cap_before, s2_before_bytes, site_dir / "before_rgb.png"),
        (cap_after, s2_after_bytes, site_dir / "after_rgb.png"),
        (cap_s1, s1_vv_bytes, site_dir / "overlay_combined.png"),
    ]
    box_w = 124
    box_h = 124
    gap = 75
    for idx, (caption, live_bytes, fallback_path) in enumerate(img_specs):
        x = 36 + idx * (box_w + gap)
        rect = fitz.Rect(x, y, x + box_w, y + box_h)
        page.draw_rect(rect, color=CRIMSON, fill=DARK_CRIMSON, width=0.9)
        if live_bytes:
            page.insert_image(rect, stream=live_bytes, keep_proportion=False)
        elif fallback_path.exists():
            if idx == 2 and (site_dir / "after_rgb.png").exists():
                page.insert_image(rect, filename=str(site_dir / "after_rgb.png"), keep_proportion=False)
            page.insert_image(rect, filename=str(fallback_path), keep_proportion=False)
        page.insert_text((x - 4, y + box_h + 12), caption, fontsize=7.6, fontname="helv", color=TEXT_DARK)

    # Metrics & Legal Boundary Table
    y = 340
    page.insert_text(
        (36, y),
        "2. SENTINEL-1 SAR, SENTINEL-2 SPECTRAL & BOUNDARY METRICS",
        fontsize=10.2,
        fontname="helv",
        color=CRIMSON,
    )
    y += 12
    sar = governance["sentinel1_sar"]
    rows = [
        ("Vegetation Loss (NDVI < -0.18)", f"{metrics.get('vegetation_loss_ha', 0)} ha ({metrics.get('ndvi_change_pct', 0)}%)"),
        ("Water Surface Shift (NDWI)", f"{metrics.get('water_change_ha', 0)} ha ({metrics.get('ndwi_change_pct', 0)}%)"),
        ("New Bare / Excavated Land (NDBI)", f"{metrics.get('new_bare_land_ha', 0)} ha"),
        ("Sentinel-1 SAR Drop (VV / VH)", f"{sar['vv_change_db']} dB / {sar['vh_change_db']} dB (Threshold: -2.0 dB)"),
        ("Inside vs. Outside Lease", f"{leg['inside_lease_ha']} ha inside  |  {leg['outside_boundary_ha']} ha outside"),
        ("Nearest Water Buffer / Community", f"{leg['water_buffer_m']} m buffer  |  {site['nearest_community']['name']} ({site['nearest_community']['distance_km']} km)"),
    ]
    if s2_after_meta:
        rows.append(("Latest Copernicus Scene ID", f"{s2_after_meta['id']} ({s2_after_meta['date']})"))
    if s1_meta:
        rows.append(("Latest SAR Radar Scene ID", f"{s1_meta['id']} ({s1_meta['date']})"))
    if intelligence:
        ext = intelligence["extraction"]
        slp = intelligence["slope_stability"]
        iot_temp = intelligence["iot_sensors"]["readings"][0]
        rows.append(("Est. Extraction Volume / Depth", f"{ext['estimated_volume_m3']:,} m3 (~{ext['estimated_tonnage_mt']} Mt) | {ext['pit_max_depth_m']} m (Estimate)"))
        rows.append(("Slope Stability & Pit Thermal", f"FoS {slp['overall_fos']} ({slp['overall_status']}) | Ground Temp {iot_temp['value']} {iot_temp['unit']} (Simulated IoT)"))

    for label, val in rows:
        page.draw_rect(fitz.Rect(36, y, 559, y + 17.5), color=IVORY, fill=WHITE, width=0.5)
        page.insert_text((44, y + 12), label, fontsize=8.3, fontname="helv", color=TEXT_MUTED)
        page.insert_text((225, y + 12), val[:64], fontsize=7.9, fontname="helv", color=TEXT_DARK)
        y += 17.5

    # AI Evidence Comparison Centre Findings
    y += 12
    page.insert_text(
        (36, y),
        "3. AI EVIDENCE COMPARISON CENTRE & RISK EXPLANATION",
        fontsize=10.2,
        fontname="helv",
        color=CRIMSON,
    )
    y += 14
    if latest_analysis:
        y = _draw_wrapped(
            page,
            36,
            y,
            f"Report Analyzed: {latest_analysis.get('report_filename', 'N/A')} | Compliance Score: {latest_analysis.get('compliance_score', 0)}/100 ({latest_analysis.get('mode', 'AI')})",
            520,
            fontsize=9.0,
            color=DARK_CRIMSON,
        )
        y = _draw_wrapped(page, 36, y, f"Summary: {latest_analysis.get('summary', '')}", 520, fontsize=8.5, color=TEXT_DARK)
        for claim in latest_analysis.get("claims", [])[:4]:
            status = claim.get("status", "Cannot verify")
            y = _draw_wrapped(
                page,
                44,
                y + 1,
                f"[{status.upper()}] {claim.get('claim', '')} — {claim.get('evidence', '')}",
                512,
                fontsize=8.1,
                color=CRIMSON if status == "Inconsistent" else TEXT_DARK,
            )
    else:
        for reason in governance["risk_reasons"][:4]:
            y = _draw_wrapped(page, 44, y, f"- {reason}", 512, fontsize=8.6, color=TEXT_DARK)

    # Field Inspection Checklist
    if y < 740:
        y += 10
        page.insert_text(
            (36, y),
            "4. RECOMMENDED FIELD INSPECTION CHECKLIST",
            fontsize=10.2,
            fontname="helv",
            color=CRIMSON,
        )
        y += 14
        for idx, item in enumerate(governance["inspection_checklist"][:4], start=1):
            if y > 795:
                break
            y = _draw_wrapped(page, 44, y, f"{idx}. {item}", 512, fontsize=8.4, color=TEXT_DARK)

    # Footer Disclaimer
    page.draw_rect(fitz.Rect(36, 808, 559, 828), color=CRIMSON, fill=IVORY, width=0.5)
    page.insert_text(
        (42, 821),
        "Advisory Decision-Support Only: Satellite indicators & AI comparisons prioritize human field verification, not legal proof.",
        fontsize=7.8,
        fontname="helv",
        color=TEXT_MUTED,
    )

    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes
