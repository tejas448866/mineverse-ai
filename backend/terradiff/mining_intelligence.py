"""
Smart Mining Intelligence Engine for MINEVERSE AI.
Combines real TerraDiff Sentinel-1/2 metrics with clearly labeled estimated volumetrics,
geological survey mineral distributions, simulated IoT ground telemetry, slope stability,
and automated AI anomaly detection.
"""

from __future__ import annotations

from typing import Any


def compute_mining_intelligence(
    site: dict[str, Any],
    metrics: dict[str, Any],
    governance: dict[str, Any],
) -> dict[str, Any]:
    """Compute a 360-degree operational + environmental mining intelligence profile."""
    site_id = site["id"]
    bare_ha = float(metrics.get("new_bare_land_ha", 10.0))
    outside_ha = float(metrics.get("outside_boundary_ha", 0.0))
    veg_loss = float(metrics.get("vegetation_loss_ha", 10.0))
    water_chg = float(metrics.get("water_change_ha", 2.0))
    sar = governance.get("sentinel1_sar", {})
    vv_db = abs(float(sar.get("vv_change_db", -2.1)))

    # Profile baselines tailored to each site's geology & risk profile
    profiles = {
        "korba_east": {
            "pit_max_depth_m": 118.4,
            "active_benches": 7,
            "stripping_ratio": "3.4 : 1",
            "haul_km": 4.8,
            "progress_pct": 78,
            "density_t_m3": 1.48,
            "temp_ground_c": 41.8,
            "temp_pit_c": 44.2,
            "humidity_pct": 38,
            "vibration_mms": 7.6,
            "dust_pm25": 92.0,
            "water_ph": 5.4,
            "fos": 1.18,
            "disp_mm_wk": 11.4,
            "ore_grade": "61.4% Carbon (G4 Thermal Coal)",
        },
        "ballari_south": {
            "pit_max_depth_m": 86.2,
            "active_benches": 5,
            "stripping_ratio": "2.1 : 1",
            "haul_km": 3.4,
            "progress_pct": 64,
            "density_t_m3": 3.15,
            "temp_ground_c": 35.4,
            "temp_pit_c": 36.9,
            "humidity_pct": 46,
            "vibration_mms": 4.2,
            "dust_pm25": 54.0,
            "water_ph": 6.9,
            "fos": 1.54,
            "disp_mm_wk": 3.2,
            "ore_grade": "63.8% Fe Hematite Ore",
        },
        "jharia_west": {
            "pit_max_depth_m": 142.0,
            "active_benches": 8,
            "stripping_ratio": "4.1 : 1",
            "haul_km": 5.6,
            "progress_pct": 83,
            "density_t_m3": 1.52,
            "temp_ground_c": 46.5,
            "temp_pit_c": 49.1,
            "humidity_pct": 31,
            "vibration_mms": 6.9,
            "dust_pm25": 108.0,
            "water_ph": 5.1,
            "fos": 1.21,
            "disp_mm_wk": 9.8,
            "ore_grade": "67.2% Prime Coking Coal",
        },
    }
    p = profiles.get(site_id, profiles["korba_east"])

    # Estimated volume derived from satellite bare-land + pit depth profile
    area_m2 = max(12.0, bare_ha + outside_ha * 1.4) * 10000.0
    est_volume_m3 = round(area_m2 * (p["pit_max_depth_m"] * 0.42))
    est_tonnage_mt = round((est_volume_m3 * p["density_t_m3"]) / 1_000_000.0, 2)

    extraction = {
        "data_label": "ESTIMATED FROM SATELLITE PIT FOOTPRINT",
        "estimated_volume_m3": est_volume_m3,
        "estimated_tonnage_mt": est_tonnage_mt,
        "pit_max_depth_m": p["pit_max_depth_m"],
        "active_benches": p["active_benches"],
        "stripping_ratio": p["stripping_ratio"],
        "excavation_progress_pct": p["progress_pct"],
        "haul_path_length_km": p["haul_km"],
        "ore_grade_summary": p["ore_grade"],
        "quarterly_production": [
            {"period": "2024 Q3", "extracted_kt": round(est_tonnage_mt * 145), "target_kt": round(est_tonnage_mt * 140), "pit_depth_m": round(p["pit_max_depth_m"] * 0.72, 1)},
            {"period": "2024 Q4", "extracted_kt": round(est_tonnage_mt * 162), "target_kt": round(est_tonnage_mt * 155), "pit_depth_m": round(p["pit_max_depth_m"] * 0.78, 1)},
            {"period": "2025 Q1", "extracted_kt": round(est_tonnage_mt * 178), "target_kt": round(est_tonnage_mt * 170), "pit_depth_m": round(p["pit_max_depth_m"] * 0.84, 1)},
            {"period": "2025 Q2", "extracted_kt": round(est_tonnage_mt * 195), "target_kt": round(est_tonnage_mt * 185), "pit_depth_m": round(p["pit_max_depth_m"] * 0.90, 1)},
            {"period": "2025 Q3", "extracted_kt": round(est_tonnage_mt * 214), "target_kt": round(est_tonnage_mt * 195), "pit_depth_m": round(p["pit_max_depth_m"] * 0.95, 1)},
            {"period": "2026 Q1", "extracted_kt": round(est_tonnage_mt * 238), "target_kt": round(est_tonnage_mt * 210), "pit_depth_m": p["pit_max_depth_m"]},
        ],
    }

    mineral_distribution = {
        "data_label": "GEOLOGICAL SURVEY ESTIMATE",
        "sectors": [
            {
                "sector": "Main Pit Core Seam",
                "mineral": site["mineral"],
                "concentration_pct": 64 if site_id != "korba_east" else 59,
                "reserve_kt": round(est_tonnage_mt * 420),
                "status": "Active Extraction",
            },
            {
                "sector": "North Bench Extension",
                "mineral": site["mineral"],
                "concentration_pct": 52,
                "reserve_kt": round(est_tonnage_mt * 260),
                "status": "Highwall Watch" if outside_ha > 3 else "Cleared Bench",
            },
            {
                "sector": "East Haulage Corridor",
                "mineral": "Overburden / Interburden",
                "concentration_pct": 24,
                "reserve_kt": round(est_tonnage_mt * 180),
                "status": "Waste / Reclaim",
            },
            {
                "sector": "South Transition Block",
                "mineral": site["mineral"],
                "concentration_pct": 48,
                "reserve_kt": round(est_tonnage_mt * 310),
                "status": "Planned Stage",
            },
        ],
    }

    iot_sensors = {
        "data_label": "SIMULATED IOT TELEMETRY STREAM",
        "readings": [
            {
                "id": "SNS-TEMP-01",
                "name": "Ground Surface Temp",
                "location": "Main Pit Bench L4",
                "value": p["temp_ground_c"],
                "unit": "°C",
                "threshold": "< 42.0 °C",
                "status": "Alert" if p["temp_ground_c"] >= 42.0 else "Normal",
            },
            {
                "id": "SNS-TEMP-02",
                "name": "Pit Bottom Thermal",
                "location": "Sump & Coal Seam Floor",
                "value": p["temp_pit_c"],
                "unit": "°C",
                "threshold": "< 45.0 °C",
                "status": "Alert" if p["temp_pit_c"] >= 45.0 else "Normal",
            },
            {
                "id": "SNS-HUM-03",
                "name": "Ambient Humidity",
                "location": "Haul Ramp Station",
                "value": p["humidity_pct"],
                "unit": "%",
                "threshold": "30–80 %",
                "status": "Normal",
            },
            {
                "id": "SNS-VIB-04",
                "name": "Blast Vibration (PPV)",
                "location": "North Perimeter Wall",
                "value": p["vibration_mms"],
                "unit": "mm/s",
                "threshold": "< 5.0 mm/s",
                "status": "Alert" if p["vibration_mms"] >= 5.0 else "Normal",
            },
            {
                "id": "SNS-DUST-05",
                "name": "Respirable PM2.5",
                "location": "Community Buffer Edge",
                "value": p["dust_pm25"],
                "unit": "µg/m³",
                "threshold": "< 60 µg/m³",
                "status": "Alert" if p["dust_pm25"] >= 60.0 else "Normal",
            },
            {
                "id": "SNS-PH-06",
                "name": "Pit Sump Runoff pH",
                "location": "Drainage Outlet Weir",
                "value": p["water_ph"],
                "unit": "pH",
                "threshold": "6.0–8.5 pH",
                "status": "Alert" if p["water_ph"] < 6.0 else "Normal",
            },
        ],
    }

    slope_stability = {
        "data_label": "SENTINEL-1 SAR + SIMULATED INCLINOMETER",
        "overall_fos": p["fos"],
        "max_displacement_mm_wk": p["disp_mm_wk"],
        "overall_status": (
            "Critical Watch" if p["fos"] < 1.25 else "Caution" if p["fos"] < 1.4 else "Stable"
        ),
        "sectors": [
            {
                "sector": "North Highwall Bench",
                "fos": p["fos"],
                "displacement_mm_wk": p["disp_mm_wk"],
                "status": "Watch" if p["fos"] < 1.25 else "Stable",
                "sar_shift_db": -round(vv_db, 2),
            },
            {
                "sector": "East Overburden Dump",
                "fos": round(p["fos"] + 0.14, 2),
                "displacement_mm_wk": round(p["disp_mm_wk"] * 0.65, 1),
                "status": "Stable" if p["fos"] + 0.14 >= 1.3 else "Watch",
                "sar_shift_db": -round(vv_db * 0.78, 2),
            },
            {
                "sector": "South Haulage Ramp",
                "fos": round(p["fos"] + 0.28, 2),
                "displacement_mm_wk": round(p["disp_mm_wk"] * 0.35, 1),
                "status": "Stable",
                "sar_shift_db": -round(vv_db * 0.45, 2),
            },
        ],
    }

    anomalies: list[dict[str, Any]] = []
    if outside_ha >= 3.0:
        anomalies.append(
            {
                "id": "ANOM-LEASE-01",
                "title": "Excavation Footprint Outside Sanctioned Lease",
                "severity": "High",
                "source": "Real Sentinel-2 NDBI + Lease GeoJSON",
                "confidence_pct": 94,
                "detail": f"{outside_ha} ha of bare-earth clearing detected outside sanctioned boundary polygon.",
                "action": "Verify lease corner pillars with DGPS survey.",
            }
        )
    if veg_loss >= 15.0:
        anomalies.append(
            {
                "id": "ANOM-VEG-02",
                "title": "Accelerated Canopy Loss Along Buffer Belt",
                "severity": "High" if veg_loss >= 30 else "Medium",
                "source": "Real Sentinel-2 NDVI + Sentinel-1 SAR",
                "confidence_pct": 91,
                "detail": f"{veg_loss} ha vegetation loss paired with {sar.get('vv_change_db', -2.0)} dB SAR backscatter shift.",
                "action": "Cross-check afforestation plantation survival logs.",
            }
        )
    if p["fos"] < 1.25 or p["vibration_mms"] >= 5.0:
        anomalies.append(
            {
                "id": "ANOM-SLOPE-03",
                "title": "Highwall Micro-Displacement & Blast Vibration Spike",
                "severity": "High",
                "source": "Sentinel-1 SAR + Simulated Slope/Vibration Telemetry",
                "confidence_pct": 88,
                "detail": f"North Highwall FoS at {p['fos']} ({p['disp_mm_wk']} mm/wk) with PPV {p['vibration_mms']} mm/s.",
                "action": "Inspect bench toe cracks & reduce explosive charge density.",
            }
        )
    if water_chg >= 4.0 or p["water_ph"] < 6.0:
        anomalies.append(
            {
                "id": "ANOM-WATER-04",
                "title": "Acidic Pit Runoff / Tributary Turbidity Shift",
                "severity": "Medium",
                "source": "Sentinel-2 NDWI + Simulated Runoff Sensor",
                "confidence_pct": 86,
                "detail": f"{water_chg} ha water surface shift near {site['nearest_community']['name']} (runoff pH {p['water_ph']}).",
                "action": "Sample downstream weir water & desilt check-dam.",
            }
        )

    drone_satellite_fusion = [
        {
            "layer": "Sentinel-2 L2A Optical (2020 vs 2026)",
            "resolution": "10 m",
            "status": "Live ESA Planetary Computer",
            "type": "Real Satellite",
        },
        {
            "layer": "Sentinel-1 RTC SAR Backscatter (VV/VH)",
            "resolution": "10 m All-Weather",
            "status": "Live ESA Planetary Computer",
            "type": "Real Satellite",
        },
        {
            "layer": "UAV Drone Pit Bench Mesh & Volumetrics",
            "resolution": "5 cm Digital Twin",
            "status": "Simulated Survey Estimate",
            "type": "Estimated / Simulated",
        },
        {
            "layer": "Sanctioned Lease GeoJSON Polygon",
            "resolution": "Vector Boundary",
            "status": "Active Reference Layer",
            "type": "Regulatory GIS",
        },
    ]

    return {
        "site_id": site_id,
        "site_name": site["name"],
        "extraction": extraction,
        "mineral_distribution": mineral_distribution,
        "iot_sensors": iot_sensors,
        "slope_stability": slope_stability,
        "anomalies": anomalies,
        "drone_satellite_fusion": drone_satellite_fusion,
    }
