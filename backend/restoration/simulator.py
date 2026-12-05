"""
Smart Land Restoration Simulator:
Transparent, heuristic projection of vegetation & water recovery vs. do-nothing baseline
across Afforestation, Water Restoration, and Land Rehabilitation strategies.
Explicitly labeled as an ESTIMATE with stated assumptions.
"""

from __future__ import annotations

from typing import Any

STRATEGY_PROFILES: dict[str, dict[str, Any]] = {
    "afforestation": {
        "label": "Native Afforestation",
        "veg_mult": 1.0,
        "water_mult": 0.78,
        "co2_mult": 1.05,
        "cost_mult": 1.0,
        "note": "Prioritizes mixed native tree canopy & overburden stabilization.",
    },
    "water_restoration": {
        "label": "Water & Riparian Restoration",
        "veg_mult": 0.82,
        "water_mult": 1.28,
        "co2_mult": 0.78,
        "cost_mult": 1.15,
        "note": "Prioritizes check-dam desilting, riparian buffers & runoff filtration.",
    },
    "land_rehabilitation": {
        "label": "Full Land Rehabilitation",
        "veg_mult": 1.14,
        "water_mult": 1.08,
        "co2_mult": 1.15,
        "cost_mult": 1.3,
        "note": "Combines topsoil remediation, bench grading, native seeding & drainage.",
    },
}


def simulate_restoration(
    reclaimed_area_ha: float,
    plantation_density_per_ha: int,
    years: int,
    base_vegetation_pct: float = 28.0,
    strategy: str = "afforestation",
) -> dict[str, Any]:
    """
    Compute year-by-year vegetation recovery (%), water health index (%), and CO2 estimates.
    """
    reclaimed_area_ha = max(1.0, min(500.0, float(reclaimed_area_ha)))
    plantation_density_per_ha = max(200, min(2500, int(plantation_density_per_ha)))
    years = max(2, min(20, int(years)))
    prof = STRATEGY_PROFILES.get(strategy, STRATEGY_PROFILES["afforestation"])

    density_factor = min(1.35, plantation_density_per_ha / 1100.0)
    area_weight = min(1.0, reclaimed_area_ha / 50.0)
    base_water_pct = max(22.0, min(68.0, base_vegetation_pct + 8.0))

    projection: list[dict[str, Any]] = []
    cumulative_co2 = 0.0

    for yr in range(0, years + 1):
        if yr == 0:
            restored_pct = round(base_vegetation_pct, 1)
            do_nothing_pct = round(base_vegetation_pct, 1)
            water_pct = round(base_water_pct, 1)
        else:
            growth = (88.0 - base_vegetation_pct) * (
                1.0 - pow(2.71828, -0.26 * density_factor * prof["veg_mult"] * yr)
            )
            restored_pct = round(
                min(94.0, base_vegetation_pct + growth * (0.45 + 0.55 * area_weight)),
                1,
            )
            do_nothing_pct = round(max(10.0, base_vegetation_pct - yr * 1.4), 1)
            water_growth = (90.0 - base_water_pct) * (
                1.0 - pow(2.71828, -0.24 * prof["water_mult"] * yr)
            )
            water_pct = round(
                min(95.0, base_water_pct + water_growth * (0.5 + 0.5 * area_weight)),
                1,
            )
            maturity = min(1.0, yr / 4.0)
            cumulative_co2 += reclaimed_area_ha * 4.2 * density_factor * prof["co2_mult"] * maturity

        projection.append(
            {
                "year": f"Year {yr}",
                "year_num": yr,
                "projected_recovery_pct": restored_pct,
                "projected_water_pct": water_pct,
                "do_nothing_pct": do_nothing_pct,
                "cumulative_co2_tons": round(cumulative_co2, 1),
            }
        )

    estimated_cost_lakhs = round(
        reclaimed_area_ha * (0.75 + 0.45 * density_factor) * prof["cost_mult"], 1
    )
    water_retention_ml_yr = round(reclaimed_area_ha * 0.28 * density_factor * prof["water_mult"], 1)

    return {
        "is_estimate": True,
        "label": f"ESTIMATE — {prof['label']} Projection",
        "strategy": strategy if strategy in STRATEGY_PROFILES else "afforestation",
        "strategy_label": prof["label"],
        "inputs": {
            "reclaimed_area_ha": reclaimed_area_ha,
            "plantation_density_per_ha": plantation_density_per_ha,
            "years": years,
            "strategy": strategy,
        },
        "summary_metrics": {
            "final_vegetation_pct": projection[-1]["projected_recovery_pct"],
            "final_water_pct": projection[-1]["projected_water_pct"],
            "do_nothing_final_pct": projection[-1]["do_nothing_pct"],
            "total_co2_tons": round(cumulative_co2, 1),
            "estimated_cost_lakhs": estimated_cost_lakhs,
            "water_retention_ml_yr": water_retention_ml_yr,
        },
        "assumptions": [
            f"Strategy Focus: {prof['note']}",
            "ESTIMATE ONLY: Assumes 1,100 native stems/ha baseline survival rate (~72% after Year 2).",
            "Assumes 4.2 tonnes CO2/ha/year average sequestration at canopy maturity.",
            "Do-nothing curve assumes -1.4%/year passive degradation from topsoil erosion & runoff.",
        ],
        "projection": projection,
    }
