import { useEffect, useState } from "react";
import {
  CircleMarker,
  ImageOverlay,
  MapContainer,
  Polygon,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Eye,
  Layers,
  Radar,
  RefreshCw,
  Satellite,
  SlidersHorizontal,
  TrendingDown,
  Users,
} from "lucide-react";
import { assetUrl } from "../lib/api";
import type { ChangeMapResponse, LiveSatelliteFeed } from "../types";

interface SatelliteChangeMapProps {
  data: ChangeMapResponse | null;
  loading: boolean;
  liveFeed: LiveSatelliteFeed | null;
  loadingLive: boolean;
  onRefreshLive: () => void;
}

type OverlayMode = "combined" | "vegetation" | "water" | "bare" | "none";
type ImagerySourceMode = "live_s2" | "live_s1" | "terradiff";

function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 13, { animate: true });
  }, [center, map]);
  return null;
}

export function SatelliteChangeMap({
  data,
  loading,
  liveFeed,
  loadingLive,
  onRefreshLive,
}: SatelliteChangeMapProps) {
  const [swipePct, setSwipePct] = useState(55);
  const [overlayMode, setOverlayMode] = useState<OverlayMode>("combined");
  const [showOverlayOnMap, setShowOverlayOnMap] = useState(true);
  const [showCommunity, setShowCommunity] = useState(true);
  const [imageryMode, setImageryMode] = useState<ImagerySourceMode>("live_s2");

  if (loading || !data) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-[#FFF0DC]/20 bg-[#52060C]/90">
        <p className="font-mono text-sm text-[#FFF0DC]/75">
          Loading Sentinel-1 SAR &amp; Sentinel-2 layers...
        </p>
      </div>
    );
  }

  const { site, metrics, governance, legend } = data;
  const activeOverlayUrl =
    overlayMode === "none" ? null : assetUrl(metrics.overlays[overlayMode]);
  const sar = governance?.sentinel1_sar;
  const legality = governance?.legality;
  const community = governance?.community_assets ?? [];
  const timeline = governance?.timeline ?? [];

  const liveReady =
    liveFeed?.status === "live" &&
    Boolean(liveFeed.images.s2_before && liveFeed.images.s2_after);
  const effectiveMode: ImagerySourceMode =
    imageryMode === "live_s2" && liveReady
      ? "live_s2"
      : imageryMode === "live_s1" && liveFeed?.images.s1_vv
      ? "live_s1"
      : "terradiff";

  const beforeImgUrl =
    effectiveMode === "live_s2" && liveFeed?.images.s2_before
      ? assetUrl(liveFeed.images.s2_before)
      : effectiveMode === "live_s1" && liveFeed?.images.s2_after
      ? assetUrl(liveFeed.images.s2_after)
      : assetUrl(metrics.before_image);

  const afterImgUrl =
    effectiveMode === "live_s2" && liveFeed?.images.s2_after
      ? assetUrl(liveFeed.images.s2_after)
      : effectiveMode === "live_s1" && liveFeed?.images.s1_vv
      ? assetUrl(liveFeed.images.s1_vv)
      : assetUrl(metrics.after_image);

  const leftBadge =
    effectiveMode === "live_s2" && liveFeed?.sentinel2_before.scene
      ? `Sentinel-2 • ${liveFeed.sentinel2_before.scene.date} (${liveFeed.sentinel2_before.scene.cloud_cover_pct}% cloud)`
      : effectiveMode === "live_s1" && liveFeed?.sentinel2_after.scene
      ? `Sentinel-2 Optical • ${liveFeed.sentinel2_after.scene.date}`
      : "2020 Baseline";

  const rightBadge =
    effectiveMode === "live_s2" && liveFeed?.sentinel2_after.scene
      ? `Sentinel-2 • ${liveFeed.sentinel2_after.scene.date} (${liveFeed.sentinel2_after.scene.cloud_cover_pct}% cloud)`
      : effectiveMode === "live_s1" && liveFeed?.sentinel1_sar.scene
      ? `Sentinel-1 SAR VV • ${liveFeed.sentinel1_sar.scene.date}`
      : "2026 + TerraDiff";

  const s2BeforeScene = liveFeed?.sentinel2_before.scene;
  const s2AfterScene = liveFeed?.sentinel2_after.scene;
  const s1Scene = liveFeed?.sentinel1_sar.scene;

  return (
    <div className="space-y-4">
      {/* Sentinel-1 Radar + Legal Boundary Strip */}
      {(sar || legality) && (
        <div className="grid gap-3 md:grid-cols-3">
          {sar && (
            <div className="rounded-xl border border-[#FFF0DC]/22 bg-[#52060C]/90 p-3.5">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#FFF0DC]/75">
                <Radar className="h-3.5 w-3.5 text-[#FFF0DC]" aria-hidden="true" />
                Sentinel-1 Cloud-Free SAR
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#FFF0DC]">
                VV {sar.vv_change_db} dB • VH {sar.vh_change_db} dB
              </p>
              <p className="mt-0.5 text-[11px] text-[#FFF0DC]/75">
                {sar.clearing_confirmed
                  ? "Exceeds -2.0 dB structural clearing threshold"
                  : "Below -2.0 dB clearing threshold"}
              </p>
            </div>
          )}

          {legality && (
            <div className="rounded-xl border border-[#FFF0DC]/35 bg-[#52060C]/90 p-3.5">
              <p className="font-mono text-[11px] font-semibold uppercase text-[#FFF0DC]/75">
                Legal Lease Boundary Overlay
              </p>
              <p className="mt-1 text-sm font-bold text-[#FFF0DC]">{legality.label}</p>
              <p className="mt-0.5 font-mono text-[11px] text-[#FFF0DC]/75">
                Inside: {legality.inside_lease_ha} ha • Outside: {legality.outside_boundary_ha} ha
              </p>
            </div>
          )}

          {governance?.data_confidence && (
            <div className="rounded-xl border border-[#FFF0DC]/22 bg-[#52060C]/90 p-3.5">
              <p className="font-mono text-[11px] font-semibold uppercase text-[#FFF0DC]/75">
                Multi-Sensor Confidence
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#FFF0DC]">
                {governance.data_confidence.score_pct}% ({governance.data_confidence.label})
              </p>
              <p className="mt-0.5 text-[11px] text-[#FFF0DC]/75">
                Fused Sentinel-1 SAR + Sentinel-2 L2A + Lease GeoJSON
              </p>
            </div>
          )}
        </div>
      )}

      {/* Community Proximity Advisory */}
      {site.nearest_community.distance_km <= 2.5 && (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FFF0DC]/40 bg-[#52060C] px-4 py-2.5 text-xs text-[#FFF0DC]"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
            Community Proximity Note: {site.nearest_community.name} is{" "}
            <strong className="font-mono text-[#FFF0DC]">
              {site.nearest_community.distance_km} km
            </strong>{" "}
            from detected disturbance.
          </span>
          <span className="rounded-full border border-[#FFF0DC]/40 bg-[#790B13] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FFF0DC]">
            {site.data_label}
          </span>
        </div>
      )}

      {/* Before / After Swipe Comparison */}
      <div className="rounded-2xl border border-[#FFF0DC]/22 bg-[#52060C]/90 p-4 shadow-xl shadow-black/35">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#FFF0DC]">
              <SlidersHorizontal className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
              Before / After Satellite Swipe (2020 vs. 2026)
            </h3>
            <p className="text-xs text-[#FFF0DC]/75">
              Drag the slider to compare historical baseline (left) with recent satellite imagery &amp; change mask (right).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setImageryMode("live_s2")}
              disabled={!liveReady}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                effectiveMode === "live_s2"
                  ? "border border-[#FFF0DC] bg-[#FFF0DC] font-semibold text-[#790B13]"
                  : "border border-[#FFF0DC]/25 bg-[#790B13]/80 text-[#FFF0DC] hover:border-[#FFF0DC] disabled:opacity-45"
              }`}
            >
              Live Sentinel-2
            </button>
            <button
              type="button"
              onClick={() => setImageryMode("live_s1")}
              disabled={!liveFeed?.images.s1_vv}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                effectiveMode === "live_s1"
                  ? "border border-[#FFF0DC] bg-[#FFF0DC] font-semibold text-[#790B13]"
                  : "border border-[#FFF0DC]/25 bg-[#790B13]/80 text-[#FFF0DC] hover:border-[#FFF0DC] disabled:opacity-45"
              }`}
            >
              Live Sentinel-1 SAR
            </button>
            <button
              type="button"
              onClick={() => setImageryMode("terradiff")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                effectiveMode === "terradiff"
                  ? "border border-[#FFF0DC] bg-[#FFF0DC] font-semibold text-[#790B13]"
                  : "border border-[#FFF0DC]/25 bg-[#790B13]/80 text-[#FFF0DC] hover:border-[#FFF0DC]"
              }`}
            >
              TerraDiff Mask
            </button>
            <span className="rounded-full border border-[#FFF0DC]/25 bg-[#3D0409] px-3 py-1 font-mono text-xs font-medium text-[#FFF0DC]">
              Split: {swipePct}%
            </span>
          </div>
        </div>

        <div className="relative mx-auto h-64 w-full overflow-hidden rounded-xl border border-[#FFF0DC]/25 bg-[#3D0409] sm:h-72">
          <img
            src={afterImgUrl}
            alt={`Recent satellite view of ${site.name}`}
            className="h-full w-full object-cover"
          />
          {overlayMode !== "none" && activeOverlayUrl && effectiveMode === "terradiff" && (
            <img
              src={activeOverlayUrl}
              alt="TerraDiff change detection overlay"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
            />
          )}

          <div
            className="pointer-events-none absolute inset-0"
            style={{ clipPath: `inset(0 ${100 - swipePct}% 0 0)` }}
          >
            <img
              src={beforeImgUrl}
              alt={`Baseline satellite view of ${site.name}`}
              className="h-full w-full object-cover"
            />
          </div>

          <div
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#FFF0DC] shadow-[0_0_12px_#FFF0DC]"
            style={{ left: `${swipePct}%` }}
          />

          <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-[#FFF0DC]/35 bg-[#52060C]/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FFF0DC]">
            {leftBadge}
          </span>
          <span className="pointer-events-none absolute right-3 top-3 rounded-full border border-[#FFF0DC] bg-[#FFF0DC] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#790B13]">
            {rightBadge}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <label htmlFor="swipe-slider" className="text-xs font-medium text-[#FFF0DC]/85">
            Swipe:
          </label>
          <input
            id="swipe-slider"
            type="range"
            min={5}
            max={95}
            value={swipePct}
            onChange={(e) => setSwipePct(Number(e.target.value))}
            aria-label="Before and after satellite comparison slider"
            className="h-2 w-full cursor-pointer accent-[#FFF0DC]"
          />
        </div>
      </div>

      {/* Live Copernicus STAC Telemetry Strip */}
      <div className="rounded-2xl border border-[#FFF0DC]/22 bg-[#52060C]/90 p-4 shadow-xl shadow-black/35">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Satellite className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#FFF0DC]">
              Live Copernicus Sentinel-1 &amp; Sentinel-2 Feed
            </h3>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                liveFeed?.status === "live"
                  ? "border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13]"
                  : "border-[#FFF0DC]/25 bg-[#790B13] text-[#FFF0DC]"
              }`}
            >
              {loadingLive
                ? "Querying STAC..."
                : liveFeed?.status === "live"
                ? "Live ESA STAC Connected"
                : "TerraDiff Cached Mode"}
            </span>
          </div>
          <button
            type="button"
            onClick={onRefreshLive}
            disabled={loadingLive}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/30 bg-[#790B13] px-3 py-1 text-xs font-medium text-[#FFF0DC] transition hover:border-[#FFF0DC] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingLive ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh Live Pass
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-[#FFF0DC]/18 bg-[#790B13]/70 p-3">
            <p className="font-mono text-[10px] font-semibold uppercase text-[#FFF0DC]/75">
              Sentinel-2 Optical (2020 Baseline)
            </p>
            {s2BeforeScene ? (
              <>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-[#FFF0DC]" title={s2BeforeScene.id}>
                  {s2BeforeScene.id}
                </p>
                <p className="mt-1 text-[11px] text-[#FFF0DC]/80">
                  Date: <span className="font-mono text-[#FFF0DC]">{s2BeforeScene.date}</span> • Cloud:{" "}
                  <span className="font-mono text-[#FFF0DC]">{s2BeforeScene.cloud_cover_pct}%</span>
                </p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-[#FFF0DC]/65">
                  {liveFeed?.sentinel2_before.count} scenes • Bands: {s2BeforeScene.bands.slice(0, 6).join(", ")}
                </p>
              </>
            ) : (
              <p className="mt-1 text-xs text-[#FFF0DC]/75">
                {loadingLive ? "Fetching 2020 baseline scene..." : "Using cached TerraDiff baseline."}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#FFF0DC]/18 bg-[#790B13]/70 p-3">
            <p className="font-mono text-[10px] font-semibold uppercase text-[#FFF0DC]/75">
              Sentinel-2 Optical (Latest Pass)
            </p>
            {s2AfterScene ? (
              <>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-[#FFF0DC]" title={s2AfterScene.id}>
                  {s2AfterScene.id}
                </p>
                <p className="mt-1 text-[11px] text-[#FFF0DC]/80">
                  Date: <span className="font-mono text-[#FFF0DC]">{s2AfterScene.date}</span> • Cloud:{" "}
                  <span className="font-mono text-[#FFF0DC]">{s2AfterScene.cloud_cover_pct}%</span>
                </p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-[#FFF0DC]/65">
                  {liveFeed?.sentinel2_after.count} scenes • Tile {s2AfterScene.mgrs_tile || "MGRS"}
                </p>
              </>
            ) : (
              <p className="mt-1 text-xs text-[#FFF0DC]/75">
                {loadingLive ? "Fetching recent Sentinel-2 scene..." : "Using cached TerraDiff scene."}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#FFF0DC]/18 bg-[#790B13]/70 p-3">
            <p className="font-mono text-[10px] font-semibold uppercase text-[#FFF0DC]/75">
              Sentinel-1 SAR Radar (All-Weather)
            </p>
            {s1Scene ? (
              <>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-[#FFF0DC]" title={s1Scene.id}>
                  {s1Scene.id}
                </p>
                <p className="mt-1 text-[11px] text-[#FFF0DC]/80">
                  Date: <span className="font-mono text-[#FFF0DC]">{s1Scene.date}</span> • Mode:{" "}
                  <span className="font-mono text-[#FFF0DC]">{s1Scene.instrument_mode}</span>
                </p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-[#FFF0DC]/65">
                  {liveFeed?.sentinel1_sar.count} scenes • Pols: {s1Scene.polarizations.join(", ")}
                </p>
              </>
            ) : (
              <p className="mt-1 text-xs text-[#FFF0DC]/75">
                {loadingLive ? "Fetching Sentinel-1 radar pass..." : "Using cached SAR backscatter metrics."}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Geospatial Legal Boundary + Community Impact Map */}
      <div className="rounded-2xl border border-[#FFF0DC]/22 bg-[#52060C]/90 p-4 shadow-xl shadow-black/35">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#FFF0DC]">
            <Layers className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
            Legal Lease Boundary &amp; Community Impact Map
          </h3>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Map overlay selector">
            {(
              [
                ["combined", "All Changes"],
                ["vegetation", "Veg Loss"],
                ["water", "Water"],
                ["bare", "Bare Land"],
                ["none", "Hide Mask"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setOverlayMode(key);
                  setShowOverlayOnMap(key !== "none");
                }}
                aria-pressed={overlayMode === key}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  overlayMode === key
                    ? "border border-[#FFF0DC] bg-[#FFF0DC] font-semibold text-[#790B13]"
                    : "border border-[#FFF0DC]/25 bg-[#790B13]/80 text-[#FFF0DC] hover:border-[#FFF0DC]"
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowOverlayOnMap((v) => !v)}
              className="ml-1 inline-flex items-center gap-1 rounded-full border border-[#FFF0DC]/25 bg-[#3D0409] px-3 py-1 text-xs text-[#FFF0DC] hover:border-[#FFF0DC]"
              aria-pressed={showOverlayOnMap}
            >
              <Eye className="h-3.5 w-3.5 text-[#FFF0DC]" aria-hidden="true" />
              {showOverlayOnMap ? "Mask On" : "Mask Off"}
            </button>
            <button
              type="button"
              onClick={() => setShowCommunity((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-[#FFF0DC]/25 bg-[#3D0409] px-3 py-1 text-xs text-[#FFF0DC] hover:border-[#FFF0DC]"
              aria-pressed={showCommunity}
            >
              <Users className="h-3.5 w-3.5 text-[#FFF0DC]" aria-hidden="true" />
              {showCommunity ? "Communities On" : "Communities Off"}
            </button>
          </div>
        </div>

        <div className="h-80 w-full overflow-hidden rounded-xl border border-[#FFF0DC]/25">
          <MapContainer
            center={site.center}
            zoom={13}
            scrollWheelZoom={false}
            className="h-full w-full"
          >
            <MapRecenter center={site.center} />
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ImageOverlay
              url={afterImgUrl}
              bounds={site.bounds}
              opacity={0.8}
            />
            {showOverlayOnMap && activeOverlayUrl && (
              <ImageOverlay url={activeOverlayUrl} bounds={site.bounds} opacity={0.78} />
            )}
            <Polygon
              positions={site.lease_boundary}
              pathOptions={{
                color: "#790B13",
                weight: 3,
                dashArray: "6 4",
                fillColor: "#FFF0DC",
                fillOpacity: 0.08,
              }}
            >
              <Popup>
                <strong>{site.name}</strong>
                <br />
                Sanctioned Legal Lease Boundary
                <br />
                Outside boundary: {metrics.outside_boundary_ha} ha
              </Popup>
            </Polygon>

            {showCommunity &&
              community.map((asset) => (
                <CircleMarker
                  key={asset.id}
                  center={asset.coords}
                  radius={9}
                  pathOptions={{
                    color: "#FFF0DC",
                    weight: 2,
                    fillColor: asset.needs_assessment ? "#790B13" : "#3D0409",
                    fillOpacity: 0.92,
                  }}
                >
                  <Popup>
                    <strong>
                      {asset.name} ({asset.category})
                    </strong>
                    <br />
                    Distance: {asset.distance_km} km
                    <br />
                    {asset.concern}
                  </Popup>
                </CircleMarker>
              ))}
          </MapContainer>
        </div>

        {/* Accessible Legend */}
        <div
          className="mt-4 grid gap-3 sm:grid-cols-3"
          role="list"
          aria-label="Land change legend"
        >
          {legend.map((item) => {
            const swatchClass =
              item.key === "vegetation"
                ? "swatch-veg"
                : item.key === "water"
                ? "swatch-water"
                : "swatch-bare";
            return (
              <div
                key={item.key}
                role="listitem"
                className="flex items-center gap-3 rounded-xl border border-[#FFF0DC]/18 bg-[#790B13]/70 p-3"
              >
                <span
                  className={`h-8 w-8 shrink-0 rounded-lg border border-[#FFF0DC]/40 ${swatchClass}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#FFF0DC]">{item.label}</p>
                  <p className="text-[11px] text-[#FFF0DC]/75">
                    Pattern: {item.pattern} •{" "}
                    <span className="font-mono font-semibold text-[#FFF0DC]">
                      {item.hectares} ha
                    </span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Nearby Community Impact Cards */}
        {community.length > 0 && (
          <div className="mt-4 border-t border-[#FFF0DC]/15 pt-4">
            <h4 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FFF0DC]/75">
              <Users className="h-3.5 w-3.5 text-[#FFF0DC]" aria-hidden="true" />
              Nearby Community, Water &amp; Farmland Receptors
            </h4>
            <div className="grid gap-3 sm:grid-cols-3">
              {community.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#FFF0DC]/18 bg-[#790B13]/65 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FFF0DC]">{c.name}</span>
                    <span className="rounded-full border border-[#FFF0DC]/35 bg-[#52060C] px-2 py-0.5 font-mono text-[10px] text-[#FFF0DC]">
                      {c.category} • {c.distance_km} km
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#FFF0DC]/75">{c.concern}</p>
                  {c.needs_assessment && (
                    <p className="mt-1.5 font-mono text-[10px] font-semibold text-[#FFF0DC]">
                      Priority Environmental Assessment
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Multi-Year Environmental History Timeline */}
      {timeline.length > 0 && (
        <div className="rounded-2xl border border-[#FFF0DC]/22 bg-[#52060C]/90 p-4 shadow-xl shadow-black/35">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#FFF0DC]">
                <TrendingDown className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
                Environmental History Timeline (2020 → 2026)
              </h3>
              <p className="text-xs text-[#FFF0DC]/75">
                Multi-year trajectory of Sentinel-2 NDVI canopy health vs. newly exposed bare land (ha).
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#FFF0DC]/75">7-Year Trajectory</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 240, 220, 0.14)" />
                <XAxis dataKey="year" stroke="#FFF0DC" fontSize={12} />
                <YAxis yAxisId="left" stroke="#FFF0DC" fontSize={11} domain={[0, 0.8]} />
                <YAxis yAxisId="right" orientation="right" stroke="rgba(255, 240, 220, 0.72)" fontSize={11} unit=" ha" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#4D060B",
                    borderColor: "rgba(255, 240, 220, 0.45)",
                    borderRadius: "0.75rem",
                    color: "#FFF0DC",
                  }}
                />
                <Legend wrapperStyle={{ color: "#FFF0DC" }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="ndvi_index"
                  name="NDVI Vegetation Index"
                  stroke="#FFF0DC"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#FFF0DC" }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="bare_land_ha"
                  name="Bare / Excavated Land (ha)"
                  stroke="rgba(255, 240, 220, 0.65)"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={{ r: 3, fill: "#FFF0DC" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
