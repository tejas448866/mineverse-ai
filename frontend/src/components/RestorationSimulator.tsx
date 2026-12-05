import { useEffect, useState } from "react";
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
import { Droplets, Info, Sprout, Trees } from "lucide-react";
import { runSimulation } from "../lib/api";
import type { SimulationResponse, SiteInfo } from "../types";
import SpecularButton from "./reactbits/SpecularButton";

interface RestorationSimulatorProps {
  site: SiteInfo;
  userEmail: string;
  onToast: (type: "success" | "error" | "info", text: string) => void;
}

type StrategyKey = "afforestation" | "water_restoration" | "land_rehabilitation";

const STRATEGIES: { key: StrategyKey; label: string; desc: string }[] = [
  {
    key: "afforestation",
    label: "Native Afforestation",
    desc: "Overburden stabilization & dense native canopy planting",
  },
  {
    key: "water_restoration",
    label: "Water Restoration",
    desc: "Check-dam desilting, riparian buffer & runoff filtration",
  },
  {
    key: "land_rehabilitation",
    label: "Land Rehabilitation",
    desc: "Full topsoil grading, revegetation & drainage repair",
  },
];

export function RestorationSimulator({
  site,
  userEmail,
  onToast,
}: RestorationSimulatorProps) {
  const [strategy, setStrategy] = useState<StrategyKey>("afforestation");
  const [areaHa, setAreaHa] = useState(
    Math.max(10, Math.round(site.metrics?.vegetation_loss_ha || 25))
  );
  const [density, setDensity] = useState(1100);
  const [years, setYears] = useState(8);
  const [sim, setSim] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const executeSimulation = async (
    a = areaHa,
    d = density,
    y = years,
    strat = strategy
  ) => {
    setLoading(true);
    try {
      const res = await runSimulation({
        site_id: site.id,
        reclaimed_area_ha: a,
        plantation_density_per_ha: d,
        years: y,
        strategy: strat,
        user_email: userEmail,
      });
      setSim(res);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Simulation failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialArea = Math.max(10, Math.round(site.metrics?.vegetation_loss_ha || 25));
    setAreaHa(initialArea);
    void executeSimulation(initialArea, density, years, strategy);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.id]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#F5EFE6]">
              <Sprout className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
              Restoration Lab — {site.name}
            </h3>
            <p className="mt-1 text-xs text-[#CBBBAE]">
              Choose a recovery strategy and adjust area to compare vegetation &amp; water restoration vs. doing nothing.
            </p>
          </div>
          <span className="rounded-full border border-[#F5EFE6]/30 bg-[#9E1B32]/25 px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
            ESTIMATE ONLY
          </span>
        </div>

        {/* Strategy Selector */}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {STRATEGIES.map((s) => {
            const active = strategy === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  setStrategy(s.key);
                  void executeSimulation(areaHa, density, years, s.key);
                }}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-[#C93B52] bg-[#9E1B32]/28"
                    : "border-[#F5EFE6]/12 bg-[#16070B]/80 hover:border-[#C93B52]/55"
                }`}
              >
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#F5EFE6]">
                  {s.key === "water_restoration" ? (
                    <Droplets className="h-3.5 w-3.5 text-[#C93B52]" aria-hidden="true" />
                  ) : (
                    <Trees className="h-3.5 w-3.5 text-[#C93B52]" aria-hidden="true" />
                  )}
                  {s.label}
                </p>
                <p className="mt-1 text-[11px] text-[#CBBBAE]">{s.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Sliders */}
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-[#F5EFE6]/12 bg-[#16070B]/85 p-4">
            <div className="flex justify-between text-xs">
              <label htmlFor="sim-area" className="font-medium text-[#F5EFE6]">
                Reclaimed Area
              </label>
              <span className="font-mono font-bold text-[#C93B52]">{areaHa} ha</span>
            </div>
            <input
              id="sim-area"
              type="range"
              min={5}
              max={150}
              value={areaHa}
              onChange={(e) => setAreaHa(Number(e.target.value))}
              className="mt-3 h-2 w-full cursor-pointer accent-[#C93B52]"
            />
          </div>

          <div className="rounded-xl border border-[#F5EFE6]/12 bg-[#16070B]/85 p-4">
            <div className="flex justify-between text-xs">
              <label htmlFor="sim-density" className="font-medium text-[#F5EFE6]">
                Plantation Density
              </label>
              <span className="font-mono font-bold text-[#C93B52]">{density} stems/ha</span>
            </div>
            <input
              id="sim-density"
              type="range"
              min={400}
              max={2200}
              step={100}
              value={density}
              onChange={(e) => setDensity(Number(e.target.value))}
              className="mt-3 h-2 w-full cursor-pointer accent-[#C93B52]"
            />
          </div>

          <div className="rounded-xl border border-[#F5EFE6]/12 bg-[#16070B]/85 p-4">
            <div className="flex justify-between text-xs">
              <label htmlFor="sim-years" className="font-medium text-[#F5EFE6]">
                Projection Horizon
              </label>
              <span className="font-mono font-bold text-[#C93B52]">{years} years</span>
            </div>
            <input
              id="sim-years"
              type="range"
              min={3}
              max={15}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="mt-3 h-2 w-full cursor-pointer accent-[#C93B52]"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <SpecularButton
            size="md"
            radius={12}
            tint="#9E1B32"
            tintOpacity={0.38}
            textColor="#F5EFE6"
            lineColor="#F5EFE6"
            baseColor="#5C1324"
            intensity={1}
            idleIntensity={0.42}
            disabled={loading}
            onClick={() => void executeSimulation()}
            className="font-semibold"
          >
            {loading ? "Simulating..." : "Update Projection"}
          </SpecularButton>
        </div>
      </div>

      {/* Chart + Summary (strictly Burgundy & Cream) */}
      {sim && (
        <div className="space-y-5 rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45">
          <div className="grid gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-[#C93B52]/40 bg-[#16070B]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#CBBBAE]">
                Vegetation (Yr {years})
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#C93B52]">
                {sim.summary_metrics.final_vegetation_pct}%
              </p>
            </div>
            <div className="rounded-xl border border-[#F5EFE6]/25 bg-[#16070B]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#CBBBAE]">
                Water Index (Yr {years})
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#F5EFE6]">
                {sim.summary_metrics.final_water_pct ?? 74}%
              </p>
            </div>
            <div className="rounded-xl border border-[#F5EFE6]/15 bg-[#16070B]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#CBBBAE]">
                Do-Nothing Baseline
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#CBBBAE]">
                {sim.summary_metrics.do_nothing_final_pct}%
              </p>
            </div>
            <div className="rounded-xl border border-[#C93B52]/40 bg-[#16070B]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#CBBBAE]">
                Est. CO2 Sequestered
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#F5EFE6]">
                {sim.summary_metrics.total_co2_tons.toLocaleString()} t
              </p>
            </div>
            <div className="rounded-xl border border-[#F5EFE6]/15 bg-[#16070B]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#CBBBAE]">
                Est. Cost
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#F5EFE6]">
                ₹{sim.summary_metrics.estimated_cost_lakhs} L
              </p>
            </div>
          </div>

          <div className="h-72 w-full" aria-label="Projected vegetation and water recovery line chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sim.projection}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(245, 239, 230, 0.09)" />
                <XAxis dataKey="year" stroke="#CBBBAE" fontSize={12} />
                <YAxis stroke="#CBBBAE" fontSize={12} domain={[0, 100]} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#16070B",
                    borderColor: "rgba(201, 59, 82, 0.55)",
                    borderRadius: "0.75rem",
                    color: "#F5EFE6",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="projected_recovery_pct"
                  name="Vegetation Recovery (ESTIMATE)"
                  stroke="#C93B52"
                  strokeWidth={3}
                  dot={{ r: 3, fill: "#C93B52" }}
                />
                <Line
                  type="monotone"
                  dataKey="projected_water_pct"
                  name="Water Health Index (ESTIMATE)"
                  stroke="#F5EFE6"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#F5EFE6" }}
                />
                <Line
                  type="monotone"
                  dataKey="do_nothing_pct"
                  name="Do-Nothing Baseline (ESTIMATE)"
                  stroke="#CBBBAE"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={{ r: 2, fill: "#CBBBAE" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl border border-[#C93B52]/40 bg-[#9E1B32]/15 p-4">
            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
              <Info className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
              {sim.label} — Model Assumptions
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#F5EFE6]/85">
              {sim.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
