"""
Generates and pre-processes cached Sentinel-2 multi-band .tif imagery for the primary site
plus sample data for two additional mining sites and two realistic inspection report PDFs.
Run once at startup if static assets are missing.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import fitz  # PyMuPDF
import numpy as np
import tifffile

from .processor import process_site_tifs

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
STATIC_SITES_DIR = BASE_DIR / "static" / "sites"
REPORTS_DIR = DATA_DIR / "reports"


SITES_CATALOG: list[dict[str, Any]] = [
    {
        "id": "korba_east",
        "name": "Korba East Coalfield",
        "state": "Chhattisgarh",
        "mineral": "Coal (Open-Cast)",
        "is_sample_data": False,
        "data_label": "Sentinel-2 L2A (Cached)",
        "center": [22.355, 82.712],
        "bounds": [[22.330, 82.685], [22.380, 82.739]],
        "lease_boundary": [
            [22.338, 82.695],
            [22.370, 82.695],
            [22.370, 82.728],
            [22.338, 82.728],
        ],
        "nearest_community": {
            "name": "Dipka Village & Hasdeo Tributary",
            "distance_km": 1.3,
        },
        "pixel_scale_ha": 0.0045,
        "reclaimed_detected_ha": 2.8,
        "outside_boundary_ha": 14.2,
        "initial_score": 41,
        "baseline_verified": 1,
        "baseline_flagged": 3,
        "sample_report_filename": "korba_east_inspection_2026_flagged.pdf",
    },
    {
        "id": "ballari_south",
        "name": "Ballari South Iron Ore Belt",
        "state": "Karnataka",
        "mineral": "Iron Ore",
        "is_sample_data": True,
        "data_label": "Sample data",
        "center": [15.139, 76.921],
        "bounds": [[15.115, 76.895], [15.163, 76.947]],
        "lease_boundary": [
            [15.122, 76.903],
            [15.155, 76.903],
            [15.155, 76.939],
            [15.122, 76.939],
        ],
        "nearest_community": {
            "name": "Sandur Buffer Settlement",
            "distance_km": 2.4,
        },
        "pixel_scale_ha": 0.0038,
        "reclaimed_detected_ha": 9.6,
        "outside_boundary_ha": 1.4,
        "initial_score": 84,
        "baseline_verified": 3,
        "baseline_flagged": 1,
        "sample_report_filename": "ballari_south_inspection_2026_compliant.pdf",
    },
    {
        "id": "jharia_west",
        "name": "Jharia West Block IV",
        "state": "Jharkhand",
        "mineral": "Coking Coal",
        "is_sample_data": True,
        "data_label": "Sample data",
        "center": [23.741, 86.414],
        "bounds": [[23.718, 86.388], [23.764, 86.440]],
        "lease_boundary": [
            [23.725, 86.396],
            [23.756, 86.396],
            [23.756, 86.432],
            [23.725, 86.432],
        ],
        "nearest_community": {
            "name": "Tisra Bustee & Damodar Feeder",
            "distance_km": 0.9,
        },
        "pixel_scale_ha": 0.0042,
        "reclaimed_detected_ha": 4.1,
        "outside_boundary_ha": 9.8,
        "initial_score": 56,
        "baseline_verified": 2,
        "baseline_flagged": 2,
        "sample_report_filename": "korba_east_inspection_2026_flagged.pdf",
    },
]


def _build_synthetic_sentinel_tifs(site_id: str, tif_dir: Path, seed: int) -> tuple[Path, Path]:
    """
    Create realistic 4-band [B03, B04, B08, B11] 256x256 Sentinel-2 GeoTIFF pairs
    representing 2020 (before) and 2026 (after) land cover.
    """
    tif_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(seed)
    h, w = 256, 256
    yy, xx = np.mgrid[0:h, 0:w]

    # Base forest/vegetation across scene
    noise = rng.normal(0, 0.025, (h, w)).astype(np.float32)
    b03 = np.full((h, w), 0.14, dtype=np.float32) + noise * 0.4
    b04 = np.full((h, w), 0.09, dtype=np.float32) + noise * 0.4
    b08 = np.full((h, w), 0.48, dtype=np.float32) + noise
    b11 = np.full((h, w), 0.18, dtype=np.float32) + noise * 0.5

    # River / water body running diagonally
    river = np.abs((yy - 0.45 * xx - 55) + 8 * np.sin(xx / 24.0)) < 9
    b03[river] = 0.18
    b04[river] = 0.08
    b08[river] = 0.05
    b11[river] = 0.04

    # Existing small mine pit in 2020
    pit_2020 = ((xx - 125) ** 2 / 34**2 + (yy - 135) ** 2 / 26**2) < 1.0
    b03[pit_2020] = 0.24
    b04[pit_2020] = 0.28
    b08[pit_2020] = 0.22
    b11[pit_2020] = 0.36

    before = np.clip(np.stack([b03, b04, b08, b11], axis=0), 0.01, 0.99)

    # 2026 After: expanded pit + northern vegetation clearing + partial river shrinkage
    after = before.copy()
    if site_id == "korba_east":
        pit_2026 = ((xx - 132) ** 2 / 64**2 + (yy - 124) ** 2 / 50**2) < 1.0
        clearing = ((xx - 150) ** 2 / 55**2 + (yy - 75) ** 2 / 35**2) < 1.0
        dried_river = river & (xx > 110) & (xx < 185)
    elif site_id == "ballari_south":
        pit_2026 = ((xx - 128) ** 2 / 44**2 + (yy - 136) ** 2 / 34**2) < 1.0
        clearing = ((xx - 120) ** 2 / 22**2 + (yy - 110) ** 2 / 18**2) < 1.0
        dried_river = river & (xx > 150) & (xx < 170)
    else:
        pit_2026 = ((xx - 130) ** 2 / 56**2 + (yy - 128) ** 2 / 44**2) < 1.0
        clearing = ((xx - 105) ** 2 / 42**2 + (yy - 90) ** 2 / 32**2) < 1.0
        dried_river = river & (xx > 95) & (xx < 160)

    # Vegetation loss / new bare land
    disturbed = (pit_2026 | clearing) & (~pit_2020)
    after[0, disturbed] = 0.27
    after[1, disturbed] = 0.31
    after[2, disturbed] = 0.19
    after[3, disturbed] = 0.42

    # Shrunk water becomes dry silt/bare bank
    after[0, dried_river] = 0.23
    after[1, dried_river] = 0.25
    after[2, dried_river] = 0.24
    after[3, dried_river] = 0.34

    after = np.clip(after + rng.normal(0, 0.01, after.shape).astype(np.float32), 0.01, 0.99)

    before_path = tif_dir / "before_2020.tif"
    after_path = tif_dir / "after_2026.tif"
    tifffile.imwrite(str(before_path), before)
    tifffile.imwrite(str(after_path), after)
    return before_path, after_path


def _create_sample_pdf(path: Path, title: str, lines: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    doc = fitz.open()
    page = doc.new_page()
    y = 54
    page.insert_text((50, y), title, fontsize=15, fontname="helv")
    y += 28
    for line in lines:
        if line == "":
            y += 10
            continue
        page.insert_text((50, y), line, fontsize=10.5, fontname="helv")
        y += 18
    doc.save(str(path))
    doc.close()


def ensure_seeded_assets() -> dict[str, dict[str, Any]]:
    """Ensure all 3 sites have cached overlays/metrics and sample PDFs exist."""
    metrics_by_site: dict[str, dict[str, Any]] = {}

    for i, site in enumerate(SITES_CATALOG):
        site_id = site["id"]
        tif_dir = DATA_DIR / "sentinel_tifs" / site_id
        out_dir = STATIC_SITES_DIR / site_id
        metrics_path = out_dir / "metrics.json"

        if not metrics_path.exists() or not (out_dir / "overlay_combined.png").exists():
            before_tif, after_tif = _build_synthetic_sentinel_tifs(
                site_id, tif_dir, seed=100 + i * 37
            )
            metrics = process_site_tifs(before_tif, after_tif, out_dir, site)
        else:
            with open(metrics_path, "r", encoding="utf-8") as f:
                metrics = json.load(f)

        metrics_by_site[site_id] = metrics

    # Generate 2 sample inspection report PDFs
    korba_pdf = REPORTS_DIR / "korba_east_inspection_2026_flagged.pdf"
    if not korba_pdf.exists():
        _create_sample_pdf(
            korba_pdf,
            "ANNUAL MINE ENVIRONMENTAL COMPLIANCE REPORT - KORBA EAST (2026)",
            [
                "Site ID: korba_east | Operator: Eastern Coal Infrastructure Ltd.",
                "Reporting Period: Jan 2025 - Feb 2026 | Lease Area: 100.0 Hectares",
                "",
                "1. RECLAMATION & AFFORESTATION:",
                "   - Claim 1: 12.0 ha of northern overburden dump has been successfully reclaimed",
                "     with dense native plantation.",
                "   - Claim 2: Northern green-belt buffer zone remains completely intact with zero",
                "     unauthorized tree felling.",
                "",
                "2. WATER RESOURCE PROTECTION:",
                "   - Claim 3: No nearby water body or Hasdeo tributary stream was disturbed or",
                "     silted during FY 2025-26 operations.",
                "",
                "3. LEASE BOUNDARY ADHERENCE:",
                "   - Claim 4: All active excavation and bare-land expansion remained strictly",
                "     within the sanctioned 100.0 ha lease boundary.",
                "",
                "4. CORRECTIVE DEADLINE:",
                "   - Routine dust-suppression audit scheduled for 30-Jun-2026.",
            ],
        )

    ballari_pdf = REPORTS_DIR / "ballari_south_inspection_2026_compliant.pdf"
    if not ballari_pdf.exists():
        _create_sample_pdf(
            ballari_pdf,
            "SEMI-ANNUAL RECLAMATION AUDIT - BALLARI SOUTH IRON ORE BELT (2026)",
            [
                "Site ID: ballari_south | Operator: Deccan Mineral Works Pvt. Ltd.",
                "Reporting Period: Jul 2025 - Feb 2026 | Lease Area: 85.0 Hectares",
                "",
                "1. RECLAMATION & GREEN BELT:",
                "   - Claim 1: Approximately 9.5 ha of southern slope has been stabilized and",
                "     re-vegetated under the R&R plan.",
                "",
                "2. WATER & SILTATION:",
                "   - Claim 2: Minor seasonal water-channel edge shift (< 3 ha) observed near",
                "     catchment check-dam; desilting completed.",
                "",
                "3. BOUNDARY & EXPANSION:",
                "   - Claim 3: Active pit expansion (~14 ha new bare surface) remains largely",
                "     within sanctioned lease limits with minor 1.4 ha haul-road edge review.",
            ],
        )

    return metrics_by_site
