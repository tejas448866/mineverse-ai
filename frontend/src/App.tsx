import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Bot,
  Box,
  CheckCircle2,
  Download,
  FileSearch,
  Layers,
  LogOut,
  MapPin,
  Satellite,
  Search,
  ShieldAlert,
  Sparkles,
  Sprout,
} from "lucide-react";
import { AskMineverse } from "./components/AskMineverse";
import { HistoryPanel } from "./components/HistoryPanel";
import { OnboardingAuth } from "./components/OnboardingAuth";
import { ReportChecker } from "./components/ReportChecker";
import { RestorationSimulator } from "./components/RestorationSimulator";
import { SatelliteChangeMap } from "./components/SatelliteChangeMap";
import { ScoreGauge } from "./components/ScoreGauge";
import { Terrain3DViewer } from "./components/Terrain3DViewer";
import { ToastContainer, type ToastMessage } from "./components/Toast";
import SpecularButton from "./components/reactbits/SpecularButton";
import SwarmCursor from "./components/reactbits/SwarmCursor";
import TechText from "./components/reactbits/TechText";
import {
  checkHealth,
  exportReportUrl,
  fetchChangeMap,
  fetchHistory,
  fetchLiveSatelliteFeed,
  fetchSites,
  logEvent,
} from "./lib/api";
import { supabase } from "./lib/supabase";
import type {
  AnalysisResult,
  ChangeMapResponse,
  HistoryItem,
  LiveSatelliteFeed,
  SiteInfo,
} from "./types";

type TabId = "map" | "terrain3d" | "checker" | "simulator" | "assistant";

export function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  const [sites, setSites] = useState<SiteInfo[]>([]);
  const [siteSearch, setSiteSearch] = useState("");
  const [selectedSiteId, setSelectedSiteId] = useState<string>("korba_east");
  const [changeMap, setChangeMap] = useState<ChangeMapResponse | null>(null);
  const [loadingSites, setLoadingSites] = useState(false);
  const [loadingMap, setLoadingMap] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("map");
  const [liveFeed, setLiveFeed] = useState<LiveSatelliteFeed | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [latestBySite, setLatestBySite] = useState<Record<string, AnalysisResult>>({});
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [swarmEnabled, setSwarmEnabled] = useState(true);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (type: ToastMessage["type"], text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  };

  useEffect(() => {
    let cancelled = false;
    const ping = async () => {
      try {
        const res = await checkHealth();
        if (!cancelled) setBackendOnline(res.status === "ok");
      } catch {
        if (!cancelled) setBackendOnline(false);
      }
    };
    void ping();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleEnterApp = (email: string, demoMode: boolean) => {
    setUserEmail(email);
    setIsDemo(demoMode);
    void logEvent("login", email, { demo: demoMode });
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUserEmail(null);
    setIsDemo(false);
  };

  useEffect(() => {
    if (!userEmail) return;
    let cancelled = false;

    const loadInitial = async () => {
      setLoadingSites(true);
      setLoadingHistory(true);
      try {
        const [siteList, histList] = await Promise.all([
          fetchSites(),
          fetchHistory(userEmail),
        ]);
        if (cancelled) return;
        setBackendOnline(true);
        setSites(siteList);
        setHistory(histList);
        if (siteList.length > 0 && !siteList.some((s) => s.id === selectedSiteId)) {
          setSelectedSiteId(siteList[0].id);
        }
      } catch (err) {
        if (!cancelled) {
          setBackendOnline(false);
          pushToast(
            "error",
            err instanceof Error
              ? `Backend connection issue: ${err.message}`
              : "Could not reach backend server."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingSites(false);
          setLoadingHistory(false);
        }
      }
    };

    void loadInitial();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userEmail]);

  useEffect(() => {
    if (!userEmail || !selectedSiteId) return;
    let cancelled = false;

    const loadMap = async () => {
      setLoadingMap(true);
      try {
        const res = await fetchChangeMap(selectedSiteId);
        if (!cancelled) setChangeMap(res);
      } catch (err) {
        if (!cancelled) {
          pushToast(
            "error",
            err instanceof Error ? err.message : "Failed to load change map."
          );
        }
      } finally {
        if (!cancelled) setLoadingMap(false);
      }
    };

    void loadMap();

    setLoadingLive(true);
    fetchLiveSatelliteFeed(selectedSiteId)
      .then((feed) => {
        if (!cancelled) setLiveFeed(feed);
      })
      .catch(() => {
        if (!cancelled) setLiveFeed(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingLive(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userEmail, selectedSiteId]);

  const handleRefreshLive = () => {
    if (!selectedSiteId || loadingLive) return;
    setLoadingLive(true);
    fetchLiveSatelliteFeed(selectedSiteId, true)
      .then((feed) => setLiveFeed(feed))
      .catch(() => {})
      .finally(() => setLoadingLive(false));
  };

  const filteredSites = useMemo(() => {
    const q = siteSearch.trim().toLowerCase();
    if (!q) return sites;
    return sites.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.state.toLowerCase().includes(q) ||
        s.mineral.toLowerCase().includes(q) ||
        (s.governance?.risk_level.toLowerCase().includes(q) ?? false)
    );
  }, [sites, siteSearch]);

  const currentSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId) ?? sites[0] ?? null,
    [sites, selectedSiteId]
  );

  const activeAnalysis = currentSite ? latestBySite[currentSite.id] ?? null : null;

  const displayScore = activeAnalysis
    ? activeAnalysis.compliance_score
    : currentSite?.initial_score ?? 50;
  const displayVerified = activeAnalysis
    ? activeAnalysis.verified_count
    : currentSite?.baseline_verified ?? 0;
  const displayFlagged = activeAnalysis
    ? activeAnalysis.inconsistent_count
    : currentSite?.baseline_flagged ?? 0;

  const handleAnalysisComplete = (result: AnalysisResult) => {
    setLatestBySite((prev) => ({ ...prev, [result.site_id]: result }));
    void fetchHistory(userEmail ?? undefined).then(setHistory).catch(() => {});
    void fetchSites().then(setSites).catch(() => {});
  };

  if (!userEmail) {
    return (
      <>
        <OnboardingAuth
          onEnterApp={handleEnterApp}
          onToast={pushToast}
          backendOnline={backendOnline}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const gov = changeMap?.governance ?? currentSite?.governance;

  return (
    <div className="duotone-grid min-h-screen text-[#F5EFE6]">
      {/* Sticky Burgundy & Cream Header */}
      <header className="sticky top-0 z-40 border-b border-[#F5EFE6]/14 bg-[#16070B]/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F5EFE6]/25 bg-[#9E1B32] text-[#F5EFE6] shadow-[0_0_20px_rgba(158,27,50,0.45)]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-[#F5EFE6]">
                MINEVERSE AI
              </h1>
              <p className="font-mono text-[11px] font-medium text-[#C93B52]">
                Powered by TerraDiff • Smart Environmental Investigation
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5EFE6]/20 bg-[#220B12] px-3 py-1 font-mono text-[11px] text-[#F5EFE6]">
              <span
                className={`h-2 w-2 rounded-full ${
                  backendOnline === true
                    ? "bg-[#F5EFE6] shadow-[0_0_8px_#F5EFE6]"
                    : backendOnline === false
                    ? "bg-[#C93B52]/50"
                    : "animate-pulse bg-[#C93B52]"
                }`}
              />
              {backendOnline === true
                ? "Backend Live"
                : backendOnline === false
                ? "API Offline"
                : "Checking..."}
            </span>

            <button
              type="button"
              onClick={() => setSwarmEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                swarmEnabled
                  ? "border-[#C93B52]/65 bg-[#9E1B32]/25 text-[#F5EFE6]"
                  : "border-[#F5EFE6]/15 bg-[#220B12] text-[#CBBBAE]"
              }`}
              title="Toggle WebGL Swarm Cursor on command hero"
            >
              <Sparkles className="h-3 w-3 text-[#C93B52]" aria-hidden="true" />
              Swarm {swarmEnabled ? "On" : "Off"}
            </button>

            <span className="rounded-full border border-[#F5EFE6]/15 bg-[#220B12] px-3 py-1 font-mono text-xs text-[#F5EFE6]/90">
              {isDemo ? "Demo Session" : userEmail}
            </span>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5EFE6]/20 bg-[#220B12] px-3 py-1.5 text-xs font-medium text-[#F5EFE6] transition hover:border-[#C93B52]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#C93B52]" aria-hidden="true" />
              Exit
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Interactive Burgundy & Cream Hero Banner */}
        <section className="overflow-hidden rounded-3xl border border-[#F5EFE6]/15 bg-[#220B12]/90 shadow-2xl shadow-black/55">
          <SwarmCursor
            count={420}
            size={2.3}
            shape="dot"
            color="#F5EFE6"
            accentColor="#C93B52"
            spread={85}
            speed={0.85}
            swirl={0.6}
            tail={0.5}
            trail={0.6}
            wander={0.4}
            depth={0.65}
            targets="a, button, [data-swarm-target]"
            idle="roam"
            clickEffect="burst"
            enabled={swarmEnabled}
            className="w-full"
          >
            <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5EFE6]/25 bg-[#9E1B32]/25 px-3 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F5EFE6]">
                    Sentinel-1 SAR + Sentinel-2 Optical
                  </span>
                  {gov && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#C93B52]/65 bg-[#16070B]/90 px-3 py-0.5 font-mono text-[11px] font-semibold text-[#F5EFE6]">
                      <ShieldAlert className="h-3 w-3 text-[#C93B52]" aria-hidden="true" />
                      {gov.risk_level} Risk ({gov.risk_score}/100)
                    </span>
                  )}
                </div>

                <div className="mt-2 h-16 w-full max-w-xl sm:h-20">
                  <TechText
                    text={currentSite ? currentSite.name.toUpperCase() : "MINEVERSE AI"}
                    fontFamily="'Space Grotesk', sans-serif"
                    fontWeight={700}
                    fontSize={68}
                    letterSpacing={-0.03}
                    align="left"
                    color="#F5EFE6"
                    accentColor="#C93B52"
                    reveal="letter"
                    dashLength={4}
                    dashGap={2}
                    strokeWidth={1.4}
                    specks={12}
                    intro="none"
                    clickKick
                    guides={false}
                  />
                </div>
                <p className="mt-1 text-xs text-[#CBBBAE]">
                  {gov
                    ? `${gov.legality.label} • ${gov.data_confidence.score_pct}% multi-sensor confidence`
                    : "Interactive vector wordmark • Click or drag letters"}
                </p>

                {/* Video 1/2-Inspired Precision Telemetry Strip */}
                <div className="mt-4 flex flex-wrap gap-4 border-t border-[#F5EFE6]/12 pt-3">
                  <div>
                    <p className="font-mono text-lg font-bold text-[#F5EFE6]">
                      10m <span className="text-xs font-normal text-[#C93B52]">L2A</span>
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#CBBBAE]">
                      Sentinel-2 Optical
                    </p>
                  </div>
                  <div className="border-l border-[#F5EFE6]/15 pl-4">
                    <p className="font-mono text-lg font-bold text-[#F5EFE6]">
                      IW <span className="text-xs font-normal text-[#C93B52]">VV/VH</span>
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#CBBBAE]">
                      Sentinel-1 Radar
                    </p>
                  </div>
                  <div className="border-l border-[#F5EFE6]/15 pl-4">
                    <p className="font-mono text-lg font-bold text-[#F5EFE6]">
                      {liveFeed?.sentinel2_after.scene?.date ?? "2026"}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#CBBBAE]">
                      {liveFeed?.status === "live"
                        ? `Live Pass • ${liveFeed.sentinel2_after.scene?.cloud_cover_pct ?? 0}% Cloud`
                        : "Latest Satellite Pass"}
                    </p>
                  </div>
                  <div className="border-l border-[#F5EFE6]/15 pl-4">
                    <p className="font-mono text-lg font-bold text-[#C93B52]">
                      5 Stages
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#CBBBAE]">
                      3D Pit &amp; Terrain Twin
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <SpecularButton
                  size="md"
                  radius={12}
                  tint="#9E1B32"
                  tintOpacity={0.4}
                  textColor="#F5EFE6"
                  lineColor="#F5EFE6"
                  baseColor="#5C1324"
                  intensity={1.05}
                  idleIntensity={0.42}
                  autoAnimate
                  onClick={() => setActiveTab("terrain3d")}
                  className="font-semibold"
                >
                  <Box className="h-4 w-4 text-[#F5EFE6]" aria-hidden="true" />
                  3D Terrain Twin
                </SpecularButton>

                <button
                  type="button"
                  onClick={() => setActiveTab("checker")}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#C93B52]/55 bg-[#220B12]/90 px-4 py-3 text-sm font-semibold text-[#F5EFE6] transition hover:border-[#F5EFE6]/45"
                >
                  <FileSearch className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
                  Evidence Centre
                </button>

                {currentSite && (
                  <a
                    href={exportReportUrl(currentSite.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#F5EFE6]/25 bg-[#16070B]/90 px-4 py-3 text-sm font-semibold text-[#F5EFE6] transition hover:border-[#C93B52]"
                  >
                    <Download className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
                    Export PDF
                  </a>
                )}
              </div>
            </div>
          </SwarmCursor>
        </section>

        {/* Location Search + 3 Preloaded Sites Selector */}
        <section aria-label="Mining sites selector">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#CBBBAE]">
              Select Mining Location ({filteredSites.length}/{sites.length})
            </h2>
            <div className="flex items-center gap-3">
              {loadingSites && (
                <span className="font-mono text-xs text-[#C93B52]">Loading sites...</span>
              )}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#CBBBAE]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={siteSearch}
                  onChange={(e) => setSiteSearch(e.target.value)}
                  placeholder="Search site, state, risk..."
                  aria-label="Search mining locations"
                  className="w-56 rounded-xl border border-[#F5EFE6]/18 bg-[#220B12] py-1.5 pl-8 pr-3 text-xs text-[#F5EFE6] placeholder-[#CBBBAE]/60 focus:border-[#C93B52] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {filteredSites.map((site) => {
              const selected = site.id === selectedSiteId;
              const live = latestBySite[site.id];
              const score = live ? live.compliance_score : site.initial_score;
              const siteRisk = site.governance?.risk_level ?? "Medium";
              return (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => setSelectedSiteId(site.id)}
                  aria-pressed={selected}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-[#C93B52] bg-[#9E1B32]/22 shadow-lg shadow-black/40"
                      : "border-[#F5EFE6]/14 bg-[#220B12]/85 hover:border-[#C93B52]/65"
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-[#F5EFE6]">
                        <MapPin className="h-3.5 w-3.5 text-[#C93B52]" aria-hidden="true" />
                        {site.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#CBBBAE]">
                        {site.state} • {site.mineral}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        siteRisk === "High"
                          ? "border-[#C93B52] bg-[#9E1B32]/35 text-[#F5EFE6]"
                          : "border-[#F5EFE6]/25 bg-[#16070B] text-[#F5EFE6]/85"
                      }`}
                    >
                      {siteRisk} Risk
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-[#CBBBAE]">
                      Veg Loss:{" "}
                      <strong className="font-mono text-[#F5EFE6]">
                        {site.metrics?.vegetation_loss_ha ?? "—"} ha
                      </strong>
                    </span>
                    <span className="font-mono font-semibold text-[#C93B52]">
                      Compliance: {score}/100
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Smart Risk Score & Alert Centre */}
        {currentSite && (
          <section
            aria-label="Compliance and risk dashboard summary"
            className="grid gap-4 lg:grid-cols-12"
          >
            <div className="lg:col-span-3">
              <ScoreGauge score={displayScore} label={`${currentSite.name}`} />
            </div>

            <div className="space-y-4 rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45 lg:col-span-9">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#F5EFE6]/20 bg-[#16070B]/85 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#F5EFE6]">
                    <CheckCircle2 className="h-4 w-4 text-[#F5EFE6]" aria-hidden="true" />
                    Verified Claims
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#F5EFE6]">
                    {displayVerified}
                  </p>
                  <p className="mt-1 text-xs text-[#CBBBAE]">
                    Consistent with Sentinel-1/2 metrics
                  </p>
                </div>

                <div className="rounded-xl border border-[#C93B52]/35 bg-[#16070B]/85 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#F5EFE6]">
                    <AlertTriangle className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
                    Flagged Discrepancies
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#C93B52]">
                    {displayFlagged}
                  </p>
                  <p className="mt-1 text-xs text-[#CBBBAE]">
                    Prioritized for human field inspection
                  </p>
                </div>

                <div className="rounded-xl border border-[#F5EFE6]/20 bg-[#16070B]/85 p-4">
                  <p className="text-xs font-medium text-[#F5EFE6]">
                    Outside Lease Boundary
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#F5EFE6]">
                    {currentSite.metrics?.outside_boundary_ha ?? 0} ha
                  </p>
                  <p className="mt-1 text-xs text-[#CBBBAE]">
                    {gov?.legality.label ?? "Advisory spatial boundary check"}
                  </p>
                </div>
              </div>

              {gov && gov.alerts.length > 0 && (
                <div className="border-t border-[#F5EFE6]/12 pt-3">
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C93B52]">
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    Active Smart Risk Alerts ({gov.alerts.length})
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {gov.alerts.slice(0, 4).map((al) => (
                      <div
                        key={al.title}
                        className="rounded-xl border border-[#C93B52]/35 bg-[#16070B]/85 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-[#F5EFE6]">{al.title}</strong>
                          <span className="rounded bg-[#9E1B32]/35 px-1.5 py-0.5 font-mono text-[10px] text-[#F5EFE6]">
                            {al.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#CBBBAE]">{al.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Navigation Tabs */}
        <nav
          aria-label="Workspace modules"
          className="flex flex-wrap gap-2 border-b border-[#F5EFE6]/14 pb-3"
        >
          {(
            [
              { id: "map", label: "1. Satellite, Boundary & Community", Icon: Satellite },
              { id: "terrain3d", label: "2. 3D Terrain & Pit Twin", Icon: Box },
              { id: "checker", label: "3. AI Evidence Centre", Icon: FileSearch },
              { id: "simulator", label: "4. Restoration Lab", Icon: Sprout },
              { id: "assistant", label: "5. Ask MINEVERSE & History", Icon: Bot },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "border border-[#F5EFE6]/35 bg-[#9E1B32] text-[#F5EFE6] shadow-[0_0_20px_rgba(158,27,50,0.38)]"
                    : "border border-[#F5EFE6]/15 bg-[#220B12] text-[#F5EFE6]/85 hover:border-[#C93B52]"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Active Module */}
        <section aria-live="polite">
          {activeTab === "map" && (
            <SatelliteChangeMap
              data={changeMap}
              loading={loadingMap}
              liveFeed={liveFeed}
              loadingLive={loadingLive}
              onRefreshLive={handleRefreshLive}
            />
          )}

          {activeTab === "terrain3d" && (
            <Terrain3DViewer
              data={changeMap}
              liveFeed={liveFeed}
              loadingLive={loadingLive}
            />
          )}

          {activeTab === "checker" && currentSite && (
            <ReportChecker
              site={currentSite}
              userEmail={userEmail}
              latestResult={activeAnalysis}
              onAnalysisComplete={handleAnalysisComplete}
              onToast={pushToast}
            />
          )}

          {activeTab === "simulator" && currentSite && (
            <RestorationSimulator
              site={currentSite}
              userEmail={userEmail}
              onToast={pushToast}
            />
          )}

          {activeTab === "assistant" && currentSite && (
            <div className="space-y-5">
              <AskMineverse
                site={currentSite}
                userEmail={userEmail}
                onToast={pushToast}
              />
              <HistoryPanel items={history} loading={loadingHistory} />
            </div>
          )}
        </section>
      </main>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default App;
