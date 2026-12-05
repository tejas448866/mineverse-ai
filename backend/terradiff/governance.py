"""
Geospatial Governance, Sentinel-1 SAR Fusion, Legal Boundary Overlay,
Smart Risk Scoring, Community Impact Assets, and Multi-Year Timeline.
Inspired by Sentinel-1 (-2.0 dB threshold) & spatial legality overlay methodologies.
"""

from __future__ import annotations

from typing import Any


# Site-specific nearby community, water, and farmland receptors
COMMUNITY_ASSETS: dict[str, list[dict[str, Any]]] = {
    "korba_east": [
        {
            "id": "korba-v1",
            "name": "Dipka Village",
            "category": "Village",
            "coords": [22.369, 82.692],
            "distance_km": 1.3,
            "concern": "Dust & northern green-belt clearing near residential edge",
            "needs_assessment": True,
        },
        {
            "id": "korba-w1",
            "name": "Hasdeo Tributary Stream",
            "category": "River",
            "coords": [22.346, 82.731],
            "distance_km": 0.8,
            "concern": "NDWI shrinkage & potential mine-runoff siltation",
            "needs_assessment": True,
        },
        {
            "id": "korba-f1",
            "name": "Kachora Paddy Farmland",
            "category": "Farmland",
            "coords": [22.374, 82.724],
            "distance_km": 1.9,
            "concern": "Irrigation dependency on Hasdeo tributary",
            "needs_assessment": False,
        },
    ],
    "ballari_south": [
        {
            "id": "ballari-v1",
            "name": "Sandur Buffer Settlement",
            "category": "Village",
            "coords": [15.158, 76.901],
            "distance_km": 2.4,
            "concern": "Haul-road dust near southern buffer zone",
            "needs_assessment": False,
        },
        {
            "id": "ballari-w1",
            "name": "Narihalla Check-Dam Reservoir",
            "category": "Lake",
            "coords": [15.126, 76.941],
            "distance_km": 1.6,
            "concern": "Seasonal water-edge fluctuation within expected variance",
            "needs_assessment": False,
        },
        {
            "id": "ballari-f1",
            "name": "Taranagar Agricultural Belt",
            "category": "Farmland",
            "coords": [15.119, 76.912],
            "distance_km": 2.1,
            "concern": "Low-impact boundary runoff monitoring recommended",
            "needs_assessment": False,
        },
    ],
    "jharia_west": [
        {
            "id": "jharia-v1",
            "name": "Tisra Bustee Settlement",
            "category": "Village",
            "coords": [23.755, 86.394],
            "distance_km": 0.9,
            "concern": "Active overburden expansion within 1 km of homes",
            "needs_assessment": True,
        },
        {
            "id": "jharia-w1",
            "name": "Damodar Feeder Channel",
            "category": "River",
            "coords": [23.729, 86.434],
            "distance_km": 1.1,
            "concern": "Water turbidity & NDWI shift along eastern bank",
            "needs_assessment": True,
        },
        {
            "id": "jharia-f1",
            "name": "Bhaunra Cropland Patch",
            "category": "Farmland",
            "coords": [23.721, 86.402],
            "distance_km": 1.8,
            "concern": "Topsoil dust deposition risk during dry season",
            "needs_assessment": True,
        },
    ],
}

# Site-specific Sentinel-1 SAR & historical multi-year baseline signatures
_SAR_SIGNATURES: dict[str, dict[str, Any]] = {
    "korba_east": {
        "vv_drop_db": -3.4,
        "vh_drop_db": -4.1,
        "cloud_penetrating_confidence": 0.91,
        "water_buffer_m": 280,
        "protected_zone": "Hasdeo Arand Buffer Corridor (1.1 km)",
    },
    "ballari_south": {
        "vv_drop_db": -1.3,
        "vh_drop_db": -1.6,
        "cloud_penetrating_confidence": 0.87,
        "water_buffer_m": 640,
        "protected_zone": "Sandur Reserve Forest Edge (2.3 km)",
    },
    "jharia_west": {
        "vv_drop_db": -2.7,
        "vh_drop_db": -3.2,
        "cloud_penetrating_confidence": 0.89,
        "water_buffer_m": 410,
        "protected_zone": "Damodar Riparian Buffer (410 m)",
    },
}


def compute_site_governance(
    site: dict[str, Any],
    metrics: dict[str, Any],
    latest_analysis: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Combine Sentinel-2 spectral metrics, Sentinel-1 SAR backscatter drop (-2.0 dB rule),
    legal lease boundary overlap, community impact, and AI report discrepancies into
    an explainable environmental investigation profile.
    """
    site_id = site["id"]
    veg_loss = float(metrics.get("vegetation_loss_ha", 0.0))
    water_chg = float(metrics.get("water_change_ha", 0.0))
    bare_ha = float(metrics.get("new_bare_land_ha", 0.0))
    outside_ha = float(metrics.get("outside_boundary_ha", 0.0))
    reclaimed_ha = float(metrics.get("reclaimed_detected_ha", 0.0))
    total_disturbed = float(metrics.get("total_disturbed_ha", veg_loss + water_chg + bare_ha))

    sar = _SAR_SIGNATURES.get(
        site_id,
        {
            "vv_drop_db": -2.1,
            "vh_drop_db": -2.5,
            "cloud_penetrating_confidence": 0.85,
            "water_buffer_m": 500,
            "protected_zone": "Regional Environmental Buffer",
        },
    )
    sar_alert = sar["vv_drop_db"] <= -2.0 or sar["vh_drop_db"] <= -2.0

    # Legal boundary classification (adapted from Tambopata spatial legality hierarchy)
    inside_lease_ha = round(max(0.0, total_disturbed - outside_ha), 1)
    if outside_ha >= 8.0:
        legality_class = "ENCROACHMENT_OUTSIDE_LEASE"
        legality_label = "Potential Encroachment Outside Lease"
    elif sar["water_buffer_m"] < 500 or outside_ha >= 2.5:
        legality_class = "BUFFER_ZONE_REVIEW"
        legality_label = "Riparian / Edge Buffer Review Required"
    else:
        legality_class = "WITHIN_SANCTIONED_LEASE"
        legality_label = "Largely Within Sanctioned Lease"

    # Unresolved report discrepancies
    flagged_claims = (
        int(latest_analysis["inconsistent_count"])
        if latest_analysis
        else int(site.get("baseline_flagged", 0))
    )
    cannot_verify = int(latest_analysis.get("cannot_verify_count", 0)) if latest_analysis else 1

    # Explainable Risk Score (0-100, higher = higher environmental/compliance risk)
    veg_risk = min(30, round(veg_loss * 1.1))
    water_risk = min(20, round(water_chg * 2.5))
    boundary_risk = min(25, round(outside_ha * 1.8))
    report_risk = min(25, flagged_claims * 7 + (5 if sar_alert else 0))
    risk_score = min(100, veg_risk + water_risk + boundary_risk + report_risk)

    if risk_score >= 65:
        risk_level = "High"
    elif risk_score >= 38:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    reasons: list[str] = []
    if outside_ha >= 5.0:
        reasons.append(
            f"{outside_ha} ha of bare-land/clearing detected outside sanctioned lease boundary."
        )
    if veg_loss >= 10.0:
        reasons.append(
            f"Sentinel-2 NDVI shows {veg_loss} ha vegetation loss ({metrics.get('ndvi_change_pct', 0)}%)."
        )
    if sar_alert:
        reasons.append(
            f"Sentinel-1 radar backscatter dropped {sar['vv_drop_db']} dB (exceeds -2.0 dB clearing threshold)."
        )
    if water_chg >= 4.0:
        reasons.append(
            f"Sentinel-2 NDWI detected {water_chg} ha surface water change near {sar['water_buffer_m']} m buffer."
        )
    if flagged_claims > 0:
        reasons.append(
            f"{flagged_claims} claim(s) in inspection report contradict satellite measurements."
        )
    if not reasons:
        reasons.append(
            f"Observed disturbances remain mostly inside lease limits ({reclaimed_ha} ha vegetation recovery detected)."
        )

    alerts: list[dict[str, str]] = []
    if outside_ha >= 5.0:
        alerts.append(
            {
                "severity": "High",
                "title": "Lease Boundary Encroachment Alert",
                "detail": f"{outside_ha} ha expansion extends beyond approved polygon perimeter.",
            }
        )
    if sar_alert:
        alerts.append(
            {
                "severity": "High" if sar["vv_drop_db"] <= -3.0 else "Medium",
                "title": "Sentinel-1 Radar Canopy Removal",
                "detail": f"VV backscatter {sar['vv_drop_db']} dB / VH {sar['vh_drop_db']} dB confirms structural clearing.",
            }
        )
    if water_chg >= 3.5:
        alerts.append(
            {
                "severity": "Medium",
                "title": "Riparian Water-Body Shift",
                "detail": f"{water_chg} ha NDWI change detected within {sar['water_buffer_m']} m of water channel.",
            }
        )
    if flagged_claims > 0:
        alerts.append(
            {
                "severity": "High" if flagged_claims >= 2 else "Medium",
                "title": "Report vs. Satellite Discrepancy",
                "detail": f"{flagged_claims} self-reported compliance claim(s) require field verification.",
            }
        )

    # Multi-year timeline (2020 -> 2026) derived consistently from site baseline and 2026 metrics
    ndvi_end = round(max(0.18, 0.62 + float(metrics.get("ndvi_change_pct", -10.0)) / 100.0 * 0.62), 2)
    timeline = []
    years = [2020, 2021, 2022, 2023, 2024, 2025, 2026]
    for idx, yr in enumerate(years):
        t = idx / (len(years) - 1)
        # Non-linear acceleration in recent 2 years for high-risk sites
        curve = t ** 1.25 if risk_level == "High" else t
        timeline.append(
            {
                "year": str(yr),
                "ndvi_index": round(0.62 + (ndvi_end - 0.62) * curve, 2),
                "sar_vv_db": round(-7.4 + sar["vv_drop_db"] * curve, 2),
                "bare_land_ha": round(max(2.0, bare_ha * curve), 1),
                "water_change_ha": round(water_chg * curve, 1),
            }
        )

    community = COMMUNITY_ASSETS.get(site_id, [])

    checklist = [
        f"Survey {outside_ha} ha peripheral disturbance outside lease corners via handheld GPS."
        if outside_ha >= 2.0
        else "Spot-check northern & southern lease boundary markers.",
        f"Inspect water turbidity & silt traps along {community[1]['name'] if len(community) > 1 else 'nearest stream'} ({sar['water_buffer_m']} m buffer).",
        f"Verify plantation survival rate against {reclaimed_ha} ha satellite-detected canopy recovery.",
        "Collect on-site PM2.5 and groundwater lab samples for claims marked 'Cannot verify'.",
    ]

    confidence_pct = int(round(sar["cloud_penetrating_confidence"] * 100))

    return {
        "risk_level": risk_level,
        "risk_score": risk_score,
        "risk_breakdown": {
            "vegetation_loss_score": veg_risk,
            "water_change_score": water_risk,
            "boundary_encroachment_score": boundary_risk,
            "report_discrepancy_score": report_risk,
        },
        "risk_reasons": reasons,
        "alerts": alerts,
        "legality": {
            "classification": legality_class,
            "label": legality_label,
            "inside_lease_ha": inside_lease_ha,
            "outside_boundary_ha": outside_ha,
            "water_buffer_m": sar["water_buffer_m"],
            "protected_zone": sar["protected_zone"],
        },
        "sentinel1_sar": {
            "vv_change_db": sar["vv_drop_db"],
            "vh_change_db": sar["vh_drop_db"],
            "threshold_db": -2.0,
            "clearing_confirmed": sar_alert,
            "cloud_free_advantage": "Penetrates cloud/smoke cover to validate optical Sentinel-2 detections",
        },
        "data_confidence": {
            "score_pct": confidence_pct,
            "label": "High Confidence" if confidence_pct >= 88 else "Moderate Confidence",
            "sources": ["Sentinel-2 L2A Optical", "Sentinel-1 IW GRD Radar", "Reference Lease GeoJSON"],
            "unresolved_claims": flagged_claims + cannot_verify,
        },
        "community_assets": community,
        "timeline": timeline,
        "inspection_checklist": checklist,
    }
