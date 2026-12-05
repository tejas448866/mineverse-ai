"""
Live Copernicus Sentinel-1 (SAR) & Sentinel-2 (Optical L2A) client via
Microsoft Planetary Computer public STAC & Data API (no API key required).
"""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

STAC_SEARCH_URL = "https://planetarycomputer.microsoft.com/api/stac/v1/search"
DATA_BBOX_URL = "https://planetarycomputer.microsoft.com/api/data/v1/item/bbox"
USER_AGENT = "MINEVERSE-AI-TerraDiff/1.2"

_FEED_TTL_SECONDS = 1800  # 30 minutes
_MAX_IMAGE_CACHE_ITEMS = 24

# Cache: key -> (timestamp, payload)
_FEED_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
# Cache: cache_key -> (timestamp, png_bytes)
_IMAGE_CACHE: dict[str, tuple[float, bytes]] = {}


def site_bounds_to_bbox(bounds: list[list[float]]) -> list[float]:
    """Convert Leaflet [[lat_min, lon_min], [lat_max, lon_max]] to STAC [lon_min, lat_min, lon_max, lat_max]."""
    (lat_min, lon_min), (lat_max, lon_max) = bounds
    return [float(lon_min), float(lat_min), float(lon_max), float(lat_max)]


def _post_stac(payload: dict[str, Any], timeout: int = 18) -> dict[str, Any]:
    req = urllib.request.Request(
        STAC_SEARCH_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "User-Agent": USER_AGENT,
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _fetch_url_bytes(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT}, method="GET")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def _s2_crop_url(item_id: str, bbox: list[float], width: int = 640, height: int = 640) -> str:
    params = urllib.parse.urlencode(
        {
            "collection": "sentinel-2-l2a",
            "item": item_id,
            "assets": "visual",
            "asset_bidx": "visual|1,2,3",
            "width": width,
            "height": height,
        }
    )
    return f"{DATA_BBOX_URL}/{bbox[0]},{bbox[1]},{bbox[2]},{bbox[3]}.png?{params}"


def _s1_crop_url(item_id: str, bbox: list[float], width: int = 640, height: int = 640) -> str:
    params = urllib.parse.urlencode(
        {
            "collection": "sentinel-1-rtc",
            "item": item_id,
            "assets": "vv",
            "rescale": "0,0.35",
            "colormap_name": "inferno",
            "width": width,
            "height": height,
        }
    )
    return f"{DATA_BBOX_URL}/{bbox[0]},{bbox[1]},{bbox[2]},{bbox[3]}.png?{params}"


def _format_s2_scene(feature: dict[str, Any], bbox: list[float]) -> dict[str, Any]:
    props = feature.get("properties", {})
    assets = list(feature.get("assets", {}).keys())
    spectral_bands = [b for b in ["B02", "B03", "B04", "B08", "B11", "B12", "SCL", "visual"] if b in assets]
    item_id = feature["id"]
    return {
        "id": item_id,
        "collection": "sentinel-2-l2a",
        "date": str(props.get("datetime", ""))[:10],
        "datetime": props.get("datetime", ""),
        "platform": props.get("platform", "Sentinel-2"),
        "cloud_cover_pct": round(float(props.get("eo:cloud_cover", 0.0)), 2),
        "mgrs_tile": props.get("s2:mgrs_tile") or "",
        "bands": spectral_bands or assets[:8],
        "crop_url": _s2_crop_url(item_id, bbox),
    }


def _format_s1_scene(feature: dict[str, Any], bbox: list[float]) -> dict[str, Any]:
    props = feature.get("properties", {})
    assets = list(feature.get("assets", {}).keys())
    item_id = feature["id"]
    return {
        "id": item_id,
        "collection": "sentinel-1-rtc",
        "date": str(props.get("datetime", ""))[:10],
        "datetime": props.get("datetime", ""),
        "platform": props.get("platform", "Sentinel-1"),
        "instrument_mode": props.get("sar:instrument_mode", "IW"),
        "polarizations": props.get("sar:polarizations", ["VV", "VH"]),
        "orbit_state": props.get("sat:orbit_state", ""),
        "bands": assets,
        "crop_url": _s1_crop_url(item_id, bbox),
    }


def query_sentinel2_scenes(
    bbox: list[float],
    start_date: str,
    end_date: str,
    max_cloud_pct: float = 25.0,
    limit: int = 8,
) -> dict[str, Any]:
    """Retrieve Copernicus Sentinel-2 L2A scenes from Planetary Computer STAC."""
    date_range = f"{start_date}T00:00:00Z/{end_date}T23:59:59Z"
    body: dict[str, Any] = {
        "collections": ["sentinel-2-l2a"],
        "bbox": bbox,
        "datetime": date_range,
        "query": {"eo:cloud_cover": {"lt": max_cloud_pct}},
        "limit": limit,
    }
    data = _post_stac(body)
    features = data.get("features", [])
    if not features and max_cloud_pct < 60:
        body["query"] = {"eo:cloud_cover": {"lt": 60}}
        data = _post_stac(body)
        features = data.get("features", [])

    scenes = [_format_s2_scene(f, bbox) for f in features]
    best = min(scenes, key=lambda s: s["cloud_cover_pct"]) if scenes else None
    return {
        "collection": "sentinel-2-l2a",
        "count": len(scenes),
        "best": best,
        "scenes": scenes,
    }


def query_sentinel1_scenes(
    bbox: list[float],
    start_date: str,
    end_date: str,
    limit: int = 6,
) -> dict[str, Any]:
    """Retrieve Copernicus Sentinel-1 RTC SAR radar scenes from Planetary Computer STAC."""
    date_range = f"{start_date}T00:00:00Z/{end_date}T23:59:59Z"
    body: dict[str, Any] = {
        "collections": ["sentinel-1-rtc"],
        "bbox": bbox,
        "datetime": date_range,
        "limit": limit,
    }
    data = _post_stac(body)
    features = data.get("features", [])
    scenes = [_format_s1_scene(f, bbox) for f in features]
    latest = max(scenes, key=lambda s: s["datetime"]) if scenes else None
    return {
        "collection": "sentinel-1-rtc",
        "count": len(scenes),
        "latest": latest,
        "scenes": scenes,
    }


def fetch_live_satellite_feed(
    site: dict[str, Any],
    max_cloud_pct: float = 25.0,
    refresh: bool = False,
) -> dict[str, Any]:
    """
    Fetch live Sentinel-2 baseline (2020), recent Sentinel-2 (2025-2026), and
    latest Sentinel-1 SAR scenes for the given mine site, with in-memory TTL caching.
    """
    site_id = site["id"]
    cache_key = f"{site_id}:{max_cloud_pct}"
    now = time.time()
    if not refresh and cache_key in _FEED_CACHE:
        ts, cached = _FEED_CACHE[cache_key]
        if now - ts < _FEED_TTL_SECONDS:
            return cached

    bbox = site_bounds_to_bbox(site["bounds"])
    try:
        s2_before = query_sentinel2_scenes(bbox, "2020-01-01", "2020-12-31", max_cloud_pct=max_cloud_pct)
        s2_after = query_sentinel2_scenes(bbox, "2025-11-01", "2026-12-31", max_cloud_pct=max_cloud_pct)
        s1_latest = query_sentinel1_scenes(bbox, "2025-06-01", "2026-12-31")

        payload = {
            "site_id": site_id,
            "site_name": site["name"],
            "source": "Microsoft Planetary Computer STAC (ESA Copernicus)",
            "status": "live",
            "bbox": bbox,
            "sentinel2_before": {
                "count": s2_before["count"],
                "scene": s2_before["best"],
            },
            "sentinel2_after": {
                "count": s2_after["count"],
                "scene": s2_after["best"],
            },
            "sentinel1_sar": {
                "count": s1_latest["count"],
                "scene": s1_latest["latest"],
            },
            "images": {
                "s2_before": f"/satellite/preview/{site_id}/s2_before" if s2_before["best"] else None,
                "s2_after": f"/satellite/preview/{site_id}/s2_after" if s2_after["best"] else None,
                "s1_vv": f"/satellite/preview/{site_id}/s1_vv" if s1_latest["latest"] else None,
            },
            "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now)),
        }
        _FEED_CACHE[cache_key] = (now, payload)
        return payload
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError) as exc:
        return {
            "site_id": site_id,
            "site_name": site["name"],
            "source": "TerraDiff Cached Fallback",
            "status": "fallback",
            "error": str(exc),
            "bbox": bbox,
            "sentinel2_before": {"count": 0, "scene": None},
            "sentinel2_after": {"count": 0, "scene": None},
            "sentinel1_sar": {"count": 0, "scene": None},
            "images": {"s2_before": None, "s2_after": None, "s1_vv": None},
            "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now)),
        }


def fetch_satellite_preview_png(site: dict[str, Any], layer: str) -> bytes | None:
    """
    Fetch and cache the cropped 640x640 RGBA PNG from Planetary Computer Data API
    for layer in {'s2_before', 's2_after', 's1_vv'}.
    """
    if layer not in {"s2_before", "s2_after", "s1_vv"}:
        return None

    feed = fetch_live_satellite_feed(site)
    if feed.get("status") != "live":
        return None

    scene_key = {
        "s2_before": "sentinel2_before",
        "s2_after": "sentinel2_after",
        "s1_vv": "sentinel1_sar",
    }[layer]
    scene = feed.get(scene_key, {}).get("scene")
    if not scene or not scene.get("crop_url"):
        return None

    cache_key = f"{site['id']}:{layer}:{scene['id']}"
    now = time.time()
    if cache_key in _IMAGE_CACHE:
        return _IMAGE_CACHE[cache_key][1]

    try:
        png_bytes = _fetch_url_bytes(scene["crop_url"])
    except (urllib.error.URLError, TimeoutError):
        return None

    if len(_IMAGE_CACHE) >= _MAX_IMAGE_CACHE_ITEMS:
        oldest_key = min(_IMAGE_CACHE, key=lambda k: _IMAGE_CACHE[k][0])
        _IMAGE_CACHE.pop(oldest_key, None)
    _IMAGE_CACHE[cache_key] = (now, png_bytes)
    return png_bytes


def query_custom_comparison(
    site: dict[str, Any],
    start_before: str,
    end_before: str,
    start_after: str,
    end_after: str,
    max_cloud_pct: float = 25.0,
) -> dict[str, Any]:
    """Compare Sentinel-2 & Sentinel-1 scene availability between two custom date ranges."""
    bbox = site_bounds_to_bbox(site["bounds"])
    s2_before = query_sentinel2_scenes(bbox, start_before, end_before, max_cloud_pct=max_cloud_pct)
    s2_after = query_sentinel2_scenes(bbox, start_after, end_after, max_cloud_pct=max_cloud_pct)
    s1_after = query_sentinel1_scenes(bbox, start_after, end_after)
    return {
        "site_id": site["id"],
        "bbox": bbox,
        "source": "Microsoft Planetary Computer STAC (ESA Copernicus)",
        "before": s2_before,
        "after": s2_after,
        "sentinel1_sar": s1_after,
    }
