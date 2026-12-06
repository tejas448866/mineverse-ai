import {
  Activity,
  AlertTriangle,
  BarChart3,
  Cpu,
  Layers,
  Mountain,
  Pickaxe,
  ShieldAlert,
  Thermometer,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MiningIntelligence } from "../types";

interface MiningIntelligencePanelProps {
  intelligence: MiningIntelligence | null;
  loading: boolean;
}

export function MiningIntelligencePanel({
  intelligence,
  loading,
}: MiningIntelligencePanelProps) {
  if (loading || !intelligence) {
    return (
      <div className="flex h-80 items-center justify-center rounded-2xl border-2 border-[#790B13]/25 bg-[#FFF0DC] text-sm font-semibold text-[#790B13]">
        Loading extraction volumetrics, IoT telemetry, slope stability &amp; anomalies...
      </div>
    );
  }

  const {
    extraction,
    mineral_distribution,
    iot_sensors,
    slope_stability,
    anomalies,
    drone_satellite_fusion,
  } = intelligence;

  return (
    <div className="space-y-5">
      {/* Extraction Volumetrics & Production KPI Row */}
      <section className="rounded-2xl border-2 border-[#790B13]/25 bg-[#FFF0DC] p-5 text-[#790B13] shadow-lg">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[#790B13]">
              <Pickaxe className="h-4 w-4" aria-hidden="true" />
              Extraction Tracking &amp; Production Analytics — {intelligence.site_name}
            </h3>
            <p className="mt-0.5 text-xs text-[#790B13]/75">
              Estimated pit excavation volume, tonnage, stripping ratio, and multi-quarter output vs. plan.
            </p>
          </div>
          <span className="rounded-full bg-[#790B13] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#FFF0DC]">
            {extraction.data_label}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl bg-[#790B13] p-3.5 text-[#FFF0DC]">
            <p className="font-mono text-[10px] uppercase text-[#FFF0DC]/75">Est. Excavated Volume</p>
            <p className="mt-1 font-mono text-xl font-bold">
              {extraction.estimated_volume_m3.toLocaleString()} m³
            </p>
            <p className="mt-0.5 text-[11px] text-[#FFF0DC]/75">From satellite pit area × depth</p>
          </div>

          <div className="rounded-xl bg-[#790B13] p-3.5 text-[#FFF0DC]">
            <p className="font-mono text-[10px] uppercase text-[#FFF0DC]/75">Est. Extracted Mass</p>
            <p className="mt-1 font-mono text-xl font-bold">
              {extraction.estimated_tonnage_mt} Mt
            </p>
            <p className="mt-0.5 text-[11px] text-[#FFF0DC]/75">{extraction.ore_grade_summary}</p>
          </div>

          <div className="rounded-xl border border-[#790B13]/30 bg-[#FFF0DC] p-3.5 text-[#790B13]">
            <p className="font-mono text-[10px] uppercase text-[#790B13]/70">Max Pit Depth</p>
            <p className="mt-1 font-mono text-xl font-bold">
              {extraction.pit_max_depth_m} m
            </p>
            <p className="mt-0.5 text-[11px] text-[#790B13]/75">
              {extraction.active_benches} active terraced benches
            </p>
          </div>

          <div className="rounded-xl border border-[#790B13]/30 bg-[#FFF0DC] p-3.5 text-[#790B13]">
            <p className="font-mono text-[10px] uppercase text-[#790B13]/70">Excavation Progress</p>
            <p className="mt-1 font-mono text-xl font-bold">
              {extraction.excavation_progress_pct}%
            </p>
            <p className="mt-0.5 text-[11px] text-[#790B13]/75">
              Stripping ratio {extraction.stripping_ratio}
            </p>
          </div>

          <div className="rounded-xl border border-[#790B13]/30 bg-[#FFF0DC] p-3.5 text-[#790B13]">
            <p className="font-mono text-[10px] uppercase text-[#790B13]/70">Haulage Network</p>
            <p className="mt-1 font-mono text-xl font-bold">
              {extraction.haul_path_length_km} km
            </p>
            <p className="mt-0.5 text-[11px] text-[#790B13]/75">Active in-pit haul roads</p>
          </div>
        </div>

        {/* Quarterly Production Analytics Chart */}
        <div className="mt-5 rounded-xl border border-[#790B13]/20 bg-[#790B13] p-4 text-[#FFF0DC]">
          <div className="mb-2 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Quarterly Extraction vs. Sanctioned Target (kt — Estimated)
            </p>
            <span className="font-mono text-[11px] text-[#FFF0DC]/75">2024 Q3 → 2026 Q1</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={extraction.quarterly_production}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 240, 220, 0.16)" />
                <XAxis dataKey="period" stroke="#FFF0DC" fontSize={11} />
                <YAxis stroke="#FFF0DC" fontSize={11} unit=" kt" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#790B13",
                    borderColor: "#FFF0DC",
                    borderRadius: "0.75rem",
                    color: "#FFF0DC",
                  }}
                />
                <Legend wrapperStyle={{ color: "#FFF0DC" }} />
                <Bar dataKey="extracted_kt" name="Estimated Extracted (kt)" fill="#FFF0DC" radius={[6, 6, 0, 0]} />
                <Bar dataKey="target_kt" name="Sanctioned Target (kt)" fill="rgba(255, 240, 220, 0.45)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* IoT Ground Sensors + Slope Stability Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Simulated IoT Sensor Telemetry */}
        <section className="rounded-2xl border-2 border-[#790B13]/25 bg-[#FFF0DC] p-5 text-[#790B13] shadow-lg lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold">
                <Thermometer className="h-4 w-4" aria-hidden="true" />
                IoT Thermal, Dust &amp; Vibration Telemetry
              </h3>
              <p className="text-xs text-[#790B13]/75">
                Site microclimate, ground heat, blast PPV, PM2.5 particulate &amp; drainage acidity.
              </p>
            </div>
            <span className="rounded-full bg-[#790B13] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#FFF0DC]">
              {iot_sensors.data_label}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {iot_sensors.readings.map((s) => {
              const isAlert = s.status === "Alert";
              return (
                <div
                  key={s.id}
                  className={`rounded-xl border p-3.5 ${
                    isAlert
                      ? "border-[#790B13] bg-[#790B13] text-[#FFF0DC]"
                      : "border-[#790B13]/25 bg-[#FFF0DC] text-[#790B13]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase opacity-75">
                      {s.id} • {s.location}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        isAlert
                          ? "bg-[#FFF0DC] text-[#790B13]"
                          : "border border-[#790B13]/35 text-[#790B13]"
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold">{s.name}</p>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-bold">
                      {s.value} <span className="text-xs font-normal">{s.unit}</span>
                    </span>
                    <span className="font-mono text-[10px] opacity-75">Limit: {s.threshold}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Slope Stability Monitor */}
        <section className="rounded-2xl border-2 border-[#790B13]/25 bg-[#FFF0DC] p-5 text-[#790B13] shadow-lg lg:col-span-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold">
                <Mountain className="h-4 w-4" aria-hidden="true" />
                Slope Stability Monitor
              </h3>
              <p className="text-xs text-[#790B13]/75">
                Factor of Safety (FoS) &amp; bench wall movement.
              </p>
            </div>
            <span className="rounded-full bg-[#790B13] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#FFF0DC]">
              {slope_stability.overall_status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#790B13] p-3 text-[#FFF0DC]">
              <p className="font-mono text-[10px] uppercase text-[#FFF0DC]/75">Factor of Safety</p>
              <p className="mt-1 font-mono text-2xl font-bold">{slope_stability.overall_fos}</p>
            </div>
            <div className="rounded-xl border border-[#790B13]/30 p-3">
              <p className="font-mono text-[10px] uppercase text-[#790B13]/70">Max Wall Drift</p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {slope_stability.max_displacement_mm_wk} mm/wk
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {slope_stability.sectors.map((sec) => (
              <div
                key={sec.sector}
                className="flex items-center justify-between rounded-xl border border-[#790B13]/20 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#790B13]">{sec.sector}</p>
                  <p className="font-mono text-[10px] text-[#790B13]/70">
                    SAR Shift: {sec.sar_shift_db} dB • Drift: {sec.displacement_mm_wk} mm/wk
                  </p>
                </div>
                <span className="rounded-full bg-[#790B13] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFF0DC]">
                  FoS {sec.fos} ({sec.status})
                </span>
              </div>
            ))}
          </div>

          <p className="mt-3 font-mono text-[10px] text-[#790B13]/70">
            Source: {slope_stability.data_label}
          </p>
        </section>
      </div>

      {/* AI Anomaly Detection + Mineral Distribution */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#FFF0DC]/30 bg-[#790B13] p-5 text-[#FFF0DC] shadow-xl lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              AI Anomaly Detection Engine ({anomalies.length} Active Flags)
            </h3>
            <span className="rounded-full bg-[#FFF0DC] px-3 py-0.5 font-mono text-[10px] font-bold text-[#790B13]">
              Fused Satellite + Thresholds
            </span>
          </div>

          <div className="space-y-3">
            {anomalies.map((anom) => (
              <article
                key={anom.id}
                className="rounded-xl border border-[#FFF0DC]/25 bg-[#FFF0DC] p-4 text-[#790B13]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <h4 className="text-sm font-bold">{anom.title}</h4>
                  </div>
                  <span className="rounded-full bg-[#790B13] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFF0DC]">
                    {anom.severity} • {anom.confidence_pct}% Conf.
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#790B13]/85">{anom.detail}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#790B13]/15 pt-2 font-mono text-[10px]">
                  <span>Source: {anom.source}</span>
                  <span className="font-bold">Action: {anom.action}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Mineral Estimation + Drone/Satellite Fusion */}
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-2xl border-2 border-[#790B13]/25 bg-[#FFF0DC] p-5 text-[#790B13] shadow-lg">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <Activity className="h-4 w-4" aria-hidden="true" />
                Estimated Mineral Distribution
              </h3>
              <span className="rounded-full bg-[#790B13] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFF0DC]">
                Survey Est.
              </span>
            </div>

            <div className="space-y-2.5">
              {mineral_distribution.sectors.map((m) => (
                <div key={m.sector} className="rounded-xl border border-[#790B13]/20 p-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{m.sector}</span>
                    <span className="font-mono">{m.concentration_pct}% Grade</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#790B13]/15">
                    <div
                      className="h-full rounded-full bg-[#790B13]"
                      style={{ width: `${m.concentration_pct}%` }}
                    />
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[#790B13]/75">
                    {m.mineral} • Est. Reserve: {m.reserve_kt.toLocaleString()} kt • {m.status}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#FFF0DC]/30 bg-[#790B13] p-5 text-[#FFF0DC] shadow-xl">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
              <Layers className="h-4 w-4" aria-hidden="true" />
              Drone, Satellite &amp; GIS Fusion Stack
            </h3>
            <div className="space-y-2">
              {drone_satellite_fusion.map((f) => (
                <div
                  key={f.layer}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#FFF0DC]/25 bg-[#FFF0DC]/10 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold">{f.layer}</p>
                    <p className="font-mono text-[10px] text-[#FFF0DC]/75">{f.status}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FFF0DC] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#790B13]">
                    {f.resolution}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-[#FFF0DC]/75">
              <Cpu className="h-3 w-3" aria-hidden="true" />
              Real ESA Copernicus feeds fused with simulated drone survey &amp; IoT nodes.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
