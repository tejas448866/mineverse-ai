"""
Quick verification script for MINEVERSE AI public Copernicus Sentinel-1 & Sentinel-2 STAC access.
Run: python test_satellites.py
"""

from satellite.stac_client import fetch_live_satellite_feed
from terradiff.seed_data import SITES_CATALOG


def main() -> None:
    print("========== MINEVERSE AI — LIVE SATELLITE TEST ==========")
    for site in SITES_CATALOG:
        feed = fetch_live_satellite_feed(site, refresh=True)
        s2_b = feed["sentinel2_before"]
        s2_a = feed["sentinel2_after"]
        s1 = feed["sentinel1_sar"]
        print(f"\nSite: {site['name']} ({site['id']}) — status: {feed['status']}")
        if s2_b["scene"]:
            print(
                f"  Sentinel-2 2020 ({s2_b['count']} scenes): {s2_b['scene']['id']} "
                f"| date={s2_b['scene']['date']} | cloud={s2_b['scene']['cloud_cover_pct']}% "
                f"| bands={s2_b['scene']['bands']}"
            )
        if s2_a["scene"]:
            print(
                f"  Sentinel-2 Recent ({s2_a['count']} scenes): {s2_a['scene']['id']} "
                f"| date={s2_a['scene']['date']} | cloud={s2_a['scene']['cloud_cover_pct']}% "
                f"| bands={s2_a['scene']['bands']}"
            )
        if s1["scene"]:
            print(
                f"  Sentinel-1 SAR ({s1['count']} scenes): {s1['scene']['id']} "
                f"| date={s1['scene']['date']} | pols={s1['scene']['polarizations']} "
                f"| bands={s1['scene']['bands']}"
            )
    print("\nSatellite STAC connection test completed!")


if __name__ == "__main__":
    main()
