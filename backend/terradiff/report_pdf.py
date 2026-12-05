"""
One-Click Environmental Investigation PDF Report Generator (PyMuPDF / fitz).
Produces an A4 evidence report containing satellite imagery, Sentinel-1/2 metrics,
legal boundary classification, AI cross-check claims, and field inspection steps.
"""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import fitz  # PyMuPDF

BASE_DIR = Path(__file__).resolve().parent.parent

# Burgundy & Cream accents for official report styling
BURGUNDY = (158 / 255, 27 / 255, 50 / 255)
DARK_BURGUNDY = (34 / 255, 11 / 255, 18 / 255)
CREAM_BG = (245 / 255, 239 / 255, 230 / 255)
TEXT_DARK = (30 / 255, 16 / 255, 20 / 255)
TEXT_MUTED = (95 / 255, 75 / 255, 80 / 255)
WHITE = (1.0, 1.0, 1.0)


def _draw_wrapped(page: fitz.Page, x: float, y: float, text: str, max_width: float, fontsize: float = 9.5, color=TEXT_DARK) -> float:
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
) -> bytes:
    """Build a downloadable A4 PDF investigation report and return raw PDF bytes."""
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)  # A4 portrait

    # Header Banner
    page.draw_rect(fitz.Rect(0, 0, 595, 76), color=DARK_BURGUNDY, fill=DARK_BURGUNDY)
    page.draw_rect(fitz.Rect(0, 72, 595, 76), color=BURGUNDY, fill=BURGUNDY)
    page.insert_text((36, 30), "MINEVERSE AI — ENVIRONMENTAL INVESTIGATION REPORT", fontsize=14, fontname="helv", color=CREAM_BG)
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    page.insert_text(
        (36, 50),
        f"Powered by TerraDiff (Sentinel-1 SAR + Sentinel-2 Optical)  |  Generated: {ts}",
        fontsize=9,
        fontname="helv",
        color=(0.88, 0.80, 0.78),
    )

    # Site Summary Box
    y = 94
    page.draw_rect(fitz.Rect(36, y, 559, y + 66), color=BURGUNDY, fill=CREAM_BG, width=0.8)
    page.insert_text((48, y + 20), f"Site: {site['name']} ({site['state']})", fontsize=12, fontname="helv", color=DARK_BURGUNDY)
    page.insert_text(
        (48, y + 36),
        f"Mineral: {site['mineral']}  |  Center: {site['center'][0]:.4f}, {site['center'][1]:.4f}  |  Data: {site['data_label']}",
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
        color=BURGUNDY,
    )

    # Satellite Imagery Row (2020 Before, 2026 After, TerraDiff Change Overlay)
    y = 178
    page.insert_text((36, y), "1. SATELLITE BEFORE / AFTER & TERRADIFF CHANGE EVIDENCE", fontsize=10.5, fontname="helv", color=BURGUNDY)
    y += 10
    site_dir = BASE_DIR / "static" / "sites" / site["id"]
    img_specs = [
        ("2020 Baseline (Sentinel-2)", site_dir / "before_rgb.png"),
        ("2026 Current (Sentinel-2)", site_dir / "after_rgb.png"),
        ("TerraDiff Change Overlay", site_dir / "overlay_combined.png"),
    ]
    box_w = 164
    gap = 15
    for idx, (caption, img_path) in enumerate(img_specs):
        x = 36 + idx * (box_w + gap)
        rect = fitz.Rect(x, y, x + box_w, y + 115)
        page.draw_rect(rect, color=BURGUNDY, fill=(0.08, 0.03, 0.05), width=0.6)
        if img_path.exists():
            if idx == 2 and (site_dir / "after_rgb.png").exists():
                page.insert_image(rect, filename=str(site_dir / "after_rgb.png"))
            page.insert_image(rect, filename=str(img_path))
        page.insert_text((x, y + 127), caption, fontsize=8.5, fontname="helv", color=TEXT_DARK)

    # Metrics & Legal Boundary Table
    y = 325
    page.insert_text((36, y), "2. SENTINEL-1 SAR, SENTINEL-2 SPECTRAL & BOUNDARY METRICS", fontsize=10.5, fontname="helv", color=BURGUNDY)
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
    for label, val in rows:
        page.draw_rect(fitz.Rect(36, y, 559, y + 19), color=(0.88, 0.84, 0.82), fill=WHITE, width=0.5)
        page.insert_text((44, y + 13), label, fontsize=8.8, fontname="helv", color=TEXT_MUTED)
        page.insert_text((275, y + 13), val, fontsize=8.8, fontname="helv", color=TEXT_DARK)
        y += 19

    # AI Evidence Comparison Centre Findings
    y += 14
    page.insert_text((36, y), "3. AI EVIDENCE COMPARISON CENTRE & RISK EXPLANATION", fontsize=10.5, fontname="helv", color=BURGUNDY)
    y += 15
    if latest_analysis:
        y = _draw_wrapped(
            page,
            36,
            y,
            f"Report Analyzed: {latest_analysis.get('report_filename', 'N/A')} | Compliance Score: {latest_analysis.get('compliance_score', 0)}/100 ({latest_analysis.get('mode', 'AI')})",
            520,
            fontsize=9.2,
            color=DARK_BURGUNDY,
        )
        y = _draw_wrapped(page, 36, y, f"Summary: {latest_analysis.get('summary', '')}", 520, fontsize=8.8, color=TEXT_DARK)
        for claim in latest_analysis.get("claims", [])[:4]:
            status = claim.get("status", "Cannot verify")
            y = _draw_wrapped(
                page,
                44,
                y + 1,
                f"[{status.upper()}] {claim.get('claim', '')} — {claim.get('evidence', '')}",
                512,
                fontsize=8.3,
                color=BURGUNDY if status == "Inconsistent" else TEXT_DARK,
            )
    else:
        for reason in governance["risk_reasons"][:4]:
            y = _draw_wrapped(page, 44, y, f"- {reason}", 512, fontsize=8.8, color=TEXT_DARK)

    # Field Inspection Checklist
    if y < 740:
        y += 10
        page.insert_text((36, y), "4. RECOMMENDED FIELD INSPECTION CHECKLIST", fontsize=10.5, fontname="helv", color=BURGUNDY)
        y += 14
        for idx, item in enumerate(governance["inspection_checklist"][:4], start=1):
            if y > 795:
                break
            y = _draw_wrapped(page, 44, y, f"{idx}. {item}", 512, fontsize=8.6, color=TEXT_DARK)

    # Footer Disclaimer
    page.draw_rect(fitz.Rect(36, 808, 559, 828), color=CREAM_BG, fill=CREAM_BG)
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
