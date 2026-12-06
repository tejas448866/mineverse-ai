import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Box,
  CheckCircle2,
  Download,
  FileSearch,
  Layers,
  LogOut,
  MapPin,
  Radar,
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
    <div className="duotone-grid min-h-screen text-[#FFF0DC]">
      {/* Image-3 & Assay Inspired Clean Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#FFF0DC]/20 bg-[#790B13]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#FFF0DC]/45 bg-[#FFF0DC] text-[#790B13]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-[#FFF0DC]">
                MINEVERSE AI
              </h1>
              <p className="text-[11px] font-medium text-[#FFF0DC]/75">
                Powered by TerraDiff • ESA Copernicus + Assay Audit
              </p>
            </div>
          </div>

          {/* Clean Top Nav Links */}
          <nav aria-label="Primary sections" className="hidden items-center gap-5 text-xs font-semibold uppercase tracking-wider lg:flex">
            {(
              [
                ["map", "Satellite"],
                ["terrain3d", "3D Twin"],
                ["checker", "Evidence Audit"],
                ["simulator", "Restoration"],
                ["assistant", "Ask AI"],
              ] as const
            ).map(([tabKey, navLabel]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`transition ${
                  activeTab === tabKey
                    ? "text-[#FFF0DC] underline decoration-[#FFF0DC] decoration-2 underline-offset-8"
                    : "text-[#FFF0DC]/65 hover:text-[#FFF0DC]"
                }`}
              >
                {navLabel}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/30 bg-[#52060C] px-3 py-1 font-mono text-xs text-[#FFF0DC]">
              <span
                className={`h-2 w-2 rounded-full ${
                  backendOnline === true
                    ? "bg-[#FFF0DC] shadow-[0_0_8px_#FFF0DC]"
                    : "animate-pulse bg-[#FFF0DC]/50"
                }`}
              />
              {backendOnline === true ? "Live" : "Offline"}
            </span>

            <button
              type="button"
              onClick={() => setSwarmEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition ${
                swarmEnabled
                  ? "border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13]"
                  : "border-[#FFF0DC]/25 bg-[#52060C] text-[#FFF0DC]"
              }`}
              title="Toggle WebGL Swarm Cursor"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Swarm
            </button>

            {currentSite && (
              <a
                href={exportReportUrl(currentSite.id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC] bg-[#FFF0DC] px-4 py-1.5 text-xs font-bold text-[#790B13] transition hover:bg-[#FFF0DC]/90"
              >
                Export PDF
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/30 bg-[#52060C] px-3 py-1.5 text-xs font-medium text-[#FFF0DC] transition hover:border-[#FFF0DC]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Exit
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Image-3 Inspired Deep Crimson (#790B13) & Ivory Cream (#FFF0DC) Editorial Hero */}
        <section className="overflow-hidden rounded-3xl border border-[#FFF0DC]/28 bg-gradient-to-br from-[#790B13] via-[#680910] to-[#420408] shadow-2xl shadow-black/45">
          <SwarmCursor
            count={360}
            size={2.2}
            shape="dot"
            color="#FFF0DC"
            accentColor="#FFF0DC"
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
            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/40 bg-[#52060C]/80 px-3 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FFF0DC]">
                    NEXT-GEN ENVIRONMENTAL MONITORING
                  </span>
                  {gov && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#FFF0DC] bg-[#FFF0DC] px-3 py-0.5 font-mono text-[11px] font-bold text-[#790B13]">
                      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                      {gov.risk_level} Risk ({gov.risk_score}/100)
                    </span>
                  )}
                </div>

                <div className="mt-2 h-16 w-full max-w-2xl sm:h-20">
                  <TechText
                    text={currentSite ? currentSite.name.toUpperCase() : "MINEVERSE AI"}
                    fontFamily="'Space Grotesk', sans-serif"
                    fontWeight={700}
                    fontSize={68}
                    letterSpacing={-0.03}
                    align="left"
                    color="#FFF0DC"
                    accentColor="#FFF0DC"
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
                <p className="mt-1 text-xs text-[#FFF0DC]/80">
                  {gov
                    ? `${gov.legality.label} • ${gov.data_confidence.score_pct}% multi-sensor confidence`
                    : "Satellite-backed mine inspection & 3D pit intelligence"}
                </p>

                {/* Primary Pill CTA Pair (matching Image 3) */}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("terrain3d")}
                    className="inline-flex items-center gap-2 rounded-full border border-[#FFF0DC] bg-[#FFF0DC] px-5 py-2.5 text-sm font-bold text-[#790B13] transition hover:bg-[#FFF0DC]/90"
                  >
                    <Box className="h-4 w-4" aria-hidden="true" />
                    Explore 3D Terrain Twin
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("checker")}
                    className="inline-flex items-center gap-2 rounded-full border border-[#FFF0DC]/45 bg-[#52060C]/80 px-5 py-2.5 text-sm font-semibold text-[#FFF0DC] transition hover:border-[#FFF0DC]"
                  >
                    <FileSearch className="h-4 w-4" aria-hidden="true" />
                    Run Evidence Audit
                  </button>

                  {currentSite && (
                    <a
                      href={exportReportUrl(currentSite.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-[#FFF0DC]/30 bg-transparent px-4 py-2.5 text-sm font-medium text-[#FFF0DC] transition hover:border-[#FFF0DC]"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download Real-Satellite PDF
                    </a>
                  )}
                </div>
              </div>

              {/* Right: 3 Circular Feature Highlights (from Image 3 Wearables reference) */}
              <div className="space-y-3 border-t border-[#FFF0DC]/15 pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#FFF0DC]/45 bg-[#52060C] text-[#FFF0DC]">
                    <Satellite className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#FFF0DC]">Sentinel-2 10m Optical</p>
                    <p className="font-mono text-[11px] text-[#FFF0DC]/75">
                      {liveFeed?.sentinel2_after.scene
                        ? `Live ${liveFeed.sentinel2_after.scene.date} (${liveFeed.sentinel2_after.scene.cloud_cover_pct}% cloud)`
                        : "ESA Copernicus L2A Imagery"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#FFF0DC]/45 bg-[#52060C] text-[#FFF0DC]">
                    <Radar className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#FFF0DC]">Sentinel-1 SAR Radar</p>
                    <p className="font-mono text-[11px] text-[#FFF0DC]/75">
                      {liveFeed?.sentinel1_sar.scene
                        ? `Live ${liveFeed.sentinel1_sar.scene.date} (VV/VH IW)`
                        : "All-Weather Backscatter Penetration"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#FFF0DC]/45 bg-[#52060C] text-[#FFF0DC]">
                    <FileSearch className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#FFF0DC]">Source-Backed Audit</p>
                    <p className="font-mono text-[11px] text-[#FFF0DC]/75">
                      PyMuPDF Claim Extraction + Lease GeoJSON
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </SwarmCursor>
        </section>

        {/* Location Search + 3 Preloaded Sites Selector */}
        <section aria-label="Mining sites selector">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FFF0DC]/80">
              Select Mining Location ({filteredSites.length}/{sites.length})
            </h2>
            <div className="flex items-center gap-3">
              {loadingSites && (
                <span className="font-mono text-xs text-[#FFF0DC]">Loading sites...</span>
              )}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#FFF0DC]/70"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={siteSearch}
                  onChange={(e) => setSiteSearch(e.target.value)}
                  placeholder="Search site, state, risk..."
                  aria-label="Search mining locations"
                  className="w-56 rounded-full border border-[#FFF0DC]/25 bg-[#52060C] py-1.5 pl-8 pr-3 text-xs text-[#FFF0DC] placeholder-[#FFF0DC]/50 focus:border-[#FFF0DC] focus:outline-none"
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
                      ? "border-[#FFF0DC] bg-[#52060C] shadow-xl shadow-black/40"
                      : "border-[#FFF0DC]/20 bg-[#52060C]/65 hover:border-[#FFF0DC]/65"
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-[#FFF0DC]">
                        <MapPin className="h-3.5 w-3.5 text-[#FFF0DC]" aria-hidden="true" />
                        {site.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#FFF0DC]/75">
                        {site.state} • {site.mineral}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        selected || siteRisk === "High"
                          ? "border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13]"
                          : "border-[#FFF0DC]/35 bg-[#790B13] text-[#FFF0DC]"
                      }`}
                    >
                      {siteRisk} Risk
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-[#FFF0DC]/75">
                      Veg Loss:{" "}
                      <strong className="font-mono text-[#FFF0DC]">
                        {site.metrics?.vegetation_loss_ha ?? "—"} ha
                      </strong>
                    </span>
                    <span className="font-mono font-semibold text-[#FFF0DC]">
                      Compliance: {score}/100
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Interactive Inspector Triage KPI Strip (Fixing Image 1 — clickable & self-explanatory) */}
        {currentSite && (
          <section
            aria-label="Compliance and risk dashboard summary"
            className="grid gap-4 lg:grid-cols-12"
          >
            <div className="lg:col-span-3">
              <ScoreGauge score={displayScore} label={`${currentSite.name}`} />
            </div>

            <div className="space-y-4 rounded-2xl border border-[#FFF0DC]/22 bg-[#52060C]/90 p-5 shadow-xl shadow-black/35 lg:col-span-9">
              <div className="grid gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("checker")}
                  className="rounded-xl border border-[#FFF0DC]/25 bg-[#790B13]/75 p-4 text-left transition hover:border-[#FFF0DC]"
                  title="Operated by compliance auditors — click to inspect verified PDF claims"
                >
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#FFF0DC]">
                    <CheckCircle2 className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
                    Verified Claims
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#FFF0DC]">
                    {displayVerified}
                  </p>
                  <p className="mt-1 text-xs text-[#FFF0DC]/75">
                    Matched Sentinel-1/2 evidence • Click to audit
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("checker")}
                  className="rounded-xl border border-[#FFF0DC]/45 bg-[#790B13] p-4 text-left transition hover:border-[#FFF0DC]"
                  title="Operated by field inspectors — click to view flagged PDF vs satellite mismatches"
                >
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#FFF0DC]">
                    <AlertTriangle className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
                    Flagged Discrepancies
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#FFF0DC]">
                    {displayFlagged}
                  </p>
                  <p className="mt-1 text-xs text-[#FFF0DC]/80">
                    Prioritized for field inspection • Click to view
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("map")}
                  className="rounded-xl border border-[#FFF0DC]/25 bg-[#790B13]/75 p-4 text-left transition hover:border-[#FFF0DC]"
                  title="Operated by GIS/survey officers — click to inspect sanctioned lease polygon"
                >
                  <p className="text-xs font-medium text-[#FFF0DC]">
                    Outside Lease Boundary
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#FFF0DC]">
                    {currentSite.metrics?.outside_boundary_ha ?? 0} ha
                  </p>
                  <p className="mt-1 text-xs text-[#FFF0DC]/75">
                    {gov?.legality.label ?? "Advisory spatial check"} • View map
                  </p>
                </button>
              </div>

              {gov && gov.alerts.length > 0 && (
                <div className="border-t border-[#FFF0DC]/15 pt-3">
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FFF0DC]">
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    Active Smart Risk Alerts ({gov.alerts.length})
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {gov.alerts.slice(0, 4).map((al) => (
                      <div
                        key={al.title}
                        className="rounded-xl border border-[#FFF0DC]/22 bg-[#3D0409]/85 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-[#FFF0DC]">{al.title}</strong>
                          <span className="rounded-full bg-[#FFF0DC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#790B13]">
                            {al.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#FFF0DC]/75">{al.detail}</p>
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
          className="flex flex-wrap gap-2 border-b border-[#FFF0DC]/18 pb-3"
        >
          {(
            [
              { id: "map", label: "1. Satellite, Boundary & Community", Icon: Satellite },
              { id: "terrain3d", label: "2. 3D Terrain & Pit Twin", Icon: Box },
              { id: "checker", label: "3. Evidence Audit", Icon: FileSearch },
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
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "border border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13] shadow-lg shadow-black/30"
                    : "border border-[#FFF0DC]/25 bg-[#52060C] text-[#FFF0DC] hover:border-[#FFF0DC]"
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
