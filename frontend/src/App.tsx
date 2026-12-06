import { useEffect, useMemo, useState } from "react";
import {
  Activity,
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
  Pickaxe,
  Radar,
  Satellite,
  Search,
  ShieldAlert,
  Sparkles,
  Sprout,
} from "lucide-react";
import { AskMineverse } from "./components/AskMineverse";
import { HistoryPanel } from "./components/HistoryPanel";
import { MiningIntelligencePanel } from "./components/MiningIntelligencePanel";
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
  fetchMiningIntelligence,
  fetchSites,
  logEvent,
} from "./lib/api";
import { supabase } from "./lib/supabase";
import type {
  AnalysisResult,
  ChangeMapResponse,
  HistoryItem,
  LiveSatelliteFeed,
  MiningIntelligence,
  SiteInfo,
} from "./types";

type TabId = "map" | "terrain3d" | "intelligence" | "checker" | "simulator" | "assistant";

export function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  const [sites, setSites] = useState<SiteInfo[]>([]);
  const [siteSearch, setSiteSearch] = useState("");
  const [selectedSiteId, setSelectedSiteId] = useState<string>("korba_east");
  const [changeMap, setChangeMap] = useState<ChangeMapResponse | null>(null);
  const [intelligence, setIntelligence] = useState<MiningIntelligence | null>(null);
  const [loadingSites, setLoadingSites] = useState(false);
  const [loadingMap, setLoadingMap] = useState(false);
  const [loadingIntel, setLoadingIntel] = useState(false);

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

    const loadSiteData = async () => {
      setLoadingMap(true);
      setLoadingIntel(true);
      try {
        const [mapRes, intelRes] = await Promise.all([
          fetchChangeMap(selectedSiteId),
          fetchMiningIntelligence(selectedSiteId),
        ]);
        if (!cancelled) {
          setChangeMap(mapRes);
          setIntelligence(intelRes);
        }
      } catch (err) {
        if (!cancelled) {
          pushToast(
            "error",
            err instanceof Error ? err.message : "Failed to load site data."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingMap(false);
          setLoadingIntel(false);
        }
      }
    };

    void loadSiteData();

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

  const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; Icon: typeof Satellite }[] = [
    { id: "map", label: "1. Satellite & Boundary", shortLabel: "Satellite", Icon: Satellite },
    { id: "terrain3d", label: "2. 3D Digital Twin", shortLabel: "3D Twin", Icon: Box },
    { id: "intelligence", label: "3. Extraction, IoT & Slope", shortLabel: "Ops & IoT", Icon: Pickaxe },
    { id: "checker", label: "4. Evidence Audit", shortLabel: "Evidence", Icon: FileSearch },
    { id: "simulator", label: "5. Restoration Lab", shortLabel: "Restore", Icon: Sprout },
    { id: "assistant", label: "6. Ask AI & History", shortLabel: "Ask AI", Icon: Bot },
  ];

  return (
    <div className="min-h-screen bg-[#FFF0DC] text-[#790B13]">
      {/* Deep Crimson Burgundy (#790B13) Sticky Top Command Header */}
      <header className="sticky top-0 z-40 border-b border-[#FFF0DC]/25 bg-[#790B13] text-[#FFF0DC] shadow-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0DC] text-[#790B13]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-[#FFF0DC]">
                MINEVERSE AI
              </h1>
              <p className="text-[11px] font-medium text-[#FFF0DC]/75">
                360° Smart Mining Intelligence • Deep Crimson &amp; Warm Ivory
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/35 px-3 py-1 font-mono text-xs text-[#FFF0DC]">
              <span
                className={`h-2 w-2 rounded-full ${
                  backendOnline === true ? "bg-[#FFF0DC]" : "animate-pulse bg-[#FFF0DC]/45"
                }`}
              />
              {backendOnline === true ? "API Online" : "Offline"}
            </span>

            <button
              type="button"
              onClick={() => setSwarmEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                swarmEnabled
                  ? "border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13]"
                  : "border-[#FFF0DC]/35 bg-transparent text-[#FFF0DC]"
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Swarm
            </button>

            <span className="hidden rounded-full border border-[#FFF0DC]/25 px-3 py-1 font-mono text-xs text-[#FFF0DC]/90 sm:inline-block">
              {isDemo ? "Demo Inspector" : userEmail}
            </span>

            {currentSite && (
              <a
                href={exportReportUrl(currentSite.id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0DC] px-4 py-1.5 text-xs font-bold text-[#790B13] transition hover:bg-[#FFF0DC]/90"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export PDF
              </a>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/35 px-3 py-1.5 text-xs font-medium text-[#FFF0DC] transition hover:border-[#FFF0DC]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Front Page
            </button>
          </div>
        </div>
      </header>

      {/* Main Structured Dashboard Shell: Left Crimson Sidebar + Warm Ivory Analytical Canvas */}
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* LEFT CONTROL SIDEBAR (#790B13 Deep Crimson Burgundy) */}
        <aside className="space-y-5 lg:col-span-3">
          {/* Site Switcher Panel */}
          <div className="rounded-2xl bg-[#790B13] p-4 text-[#FFF0DC] shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#FFF0DC]">
                Mine Sites ({filteredSites.length}/{sites.length})
              </h2>
              {loadingSites && (
                <span className="font-mono text-[10px] text-[#FFF0DC]/80">Syncing...</span>
              )}
            </div>

            <div className="relative mb-3">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#FFF0DC]/70"
                aria-hidden="true"
              />
              <input
                type="search"
                value={siteSearch}
                onChange={(e) => setSiteSearch(e.target.value)}
                placeholder="Filter site or mineral..."
                aria-label="Search mining locations"
                className="w-full rounded-full border border-[#FFF0DC]/35 bg-[#FFF0DC]/10 py-1.5 pl-8 pr-3 text-xs text-[#FFF0DC] placeholder-[#FFF0DC]/55 focus:border-[#FFF0DC] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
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
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13] shadow-md"
                        : "border-[#FFF0DC]/25 bg-[#FFF0DC]/10 text-[#FFF0DC] hover:border-[#FFF0DC]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {site.name}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-75">
                          {site.state} • {site.mineral}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                          selected
                            ? "bg-[#790B13] text-[#FFF0DC]"
                            : "border border-[#FFF0DC]/40 text-[#FFF0DC]"
                        }`}
                      >
                        {siteRisk}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] opacity-85">
                      <span>Veg Loss: {site.metrics?.vegetation_loss_ha ?? "—"} ha</span>
                      <span>Score: {score}/100</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Left Workspace Navigation Rail */}
          <nav
            aria-label="Smart mining modules"
            className="rounded-2xl bg-[#790B13] p-4 text-[#FFF0DC] shadow-xl"
          >
            <p className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-[#FFF0DC]/80">
              Platform Modules
            </p>
            <div className="space-y-1.5">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-[#FFF0DC] text-[#790B13] shadow-sm"
                        : "text-[#FFF0DC]/90 hover:bg-[#FFF0DC]/15"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Smart Risk Alerts Sidebar Card */}
          {gov && gov.alerts.length > 0 && (
            <div className="rounded-2xl border-2 border-[#790B13]/25 bg-[#FFF0DC] p-4 text-[#790B13] shadow-sm">
              <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider">
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Active Risk Alerts ({gov.alerts.length})
              </p>
              <div className="space-y-2">
                {gov.alerts.slice(0, 3).map((al) => (
                  <div
                    key={al.title}
                    className="rounded-xl border border-[#790B13]/25 bg-[#FFF0DC] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[#790B13]">{al.title}</strong>
                      <span className="rounded-full bg-[#790B13] px-2 py-0.5 font-mono text-[9px] font-bold text-[#FFF0DC]">
                        {al.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#790B13]/75">{al.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT MAIN ANALYTICAL CANVAS (#FFF0DC Warm Ivory + #790B13 Crimson Contrast) */}
        <main className="min-w-0 space-y-6 lg:col-span-9">
          {/* Interactive Site Hero Banner (#790B13 Deep Crimson Burgundy) */}
          <section className="overflow-hidden rounded-3xl bg-[#790B13] text-[#FFF0DC] shadow-xl">
            <SwarmCursor
              count={320}
              size={2.1}
              shape="dot"
              color="#FFF0DC"
              accentColor="#FFF0DC"
              spread={80}
              speed={0.85}
              swirl={0.6}
              tail={0.5}
              trail={0.6}
              wander={0.4}
              depth={0.6}
              targets="a, button, [data-swarm-target]"
              idle="roam"
              clickEffect="burst"
              enabled={swarmEnabled}
              className="w-full"
            >
              <div className="grid gap-5 p-6 lg:grid-cols-12 lg:items-center">
                <div className="min-w-0 lg:col-span-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#FFF0DC]/40 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FFF0DC]">
                      ACTIVE INVESTIGATION
                    </span>
                    {gov && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0DC] px-3 py-0.5 font-mono text-[10px] font-bold text-[#790B13]">
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        {gov.risk_level} Risk ({gov.risk_score}/100)
                      </span>
                    )}
                  </div>

                  <div className="mt-2 h-14 w-full max-w-xl sm:h-16">
                    <TechText
                      text={currentSite ? currentSite.name.toUpperCase() : "MINEVERSE AI"}
                      fontFamily="'Space Grotesk', sans-serif"
                      fontWeight={700}
                      fontSize={62}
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
                      : "Smart Mining Operations & Environmental Twin"}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("terrain3d")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0DC] px-4 py-2 text-xs font-bold text-[#790B13] transition hover:bg-[#FFF0DC]/90"
                    >
                      <Box className="h-3.5 w-3.5" aria-hidden="true" />
                      3D Digital Twin
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("intelligence")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/45 px-4 py-2 text-xs font-semibold text-[#FFF0DC] transition hover:border-[#FFF0DC]"
                    >
                      <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                      Extraction &amp; IoT Sensors
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("checker")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/45 px-4 py-2 text-xs font-semibold text-[#FFF0DC] transition hover:border-[#FFF0DC]"
                    >
                      <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                      Evidence Audit
                    </button>
                  </div>
                </div>

                {/* Right: 3 Compact Live Indicators */}
                <div className="space-y-2.5 border-t border-[#FFF0DC]/20 pt-4 text-xs lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#FFF0DC]/80">
                      <Satellite className="h-3.5 w-3.5" aria-hidden="true" /> Sentinel-2 Pass
                    </span>
                    <span className="font-mono font-bold text-[#FFF0DC]">
                      {liveFeed?.sentinel2_after.scene?.date ?? "2026-11"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#FFF0DC]/80">
                      <Radar className="h-3.5 w-3.5" aria-hidden="true" /> Sentinel-1 SAR
                    </span>
                    <span className="font-mono font-bold text-[#FFF0DC]">
                      {liveFeed?.sentinel1_sar.scene?.date ?? "IW VV/VH"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#FFF0DC]/80">
                      <Pickaxe className="h-3.5 w-3.5" aria-hidden="true" /> Est. Extracted
                    </span>
                    <span className="font-mono font-bold text-[#FFF0DC]">
                      {intelligence ? `${intelligence.extraction.estimated_tonnage_mt} Mt` : "—"}
                    </span>
                  </div>
                </div>
              </div>
            </SwarmCursor>
          </section>

          {/* Unified Compliance + Extraction + Stability KPI Strip */}
          {currentSite && (
            <section
              aria-label="Site compliance and extraction summary"
              className="grid gap-4 md:grid-cols-12"
            >
              <div className="md:col-span-3">
                <ScoreGauge score={displayScore} label="Compliance Score" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 md:col-span-9">
                <button
                  type="button"
                  onClick={() => setActiveTab("checker")}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#790B13]/20 bg-[#FFF0DC] p-4 text-left shadow-sm transition hover:border-[#790B13]"
                >
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#790B13]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Verified Claims
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#790B13]">
                    {displayVerified}
                  </p>
                  <p className="mt-1 text-[11px] text-[#790B13]/75">
                    Matched Sentinel-1/2 • Audit
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("checker")}
                  className="flex flex-col justify-between rounded-2xl bg-[#790B13] p-4 text-left text-[#FFF0DC] shadow-md transition hover:opacity-95"
                >
                  <p className="flex items-center gap-1.5 text-xs font-bold">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    Flagged Mismatches
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold">{displayFlagged}</p>
                  <p className="mt-1 text-[11px] text-[#FFF0DC]/80">
                    Prioritized for inspection
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("map")}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#790B13]/20 bg-[#FFF0DC] p-4 text-left shadow-sm transition hover:border-[#790B13]"
                >
                  <p className="text-xs font-bold text-[#790B13]">Outside Lease</p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#790B13]">
                    {currentSite.metrics?.outside_boundary_ha ?? 0} ha
                  </p>
                  <p className="mt-1 text-[11px] text-[#790B13]/75">
                    {gov?.legality.label ?? "Boundary Check"}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("intelligence")}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#790B13]/20 bg-[#FFF0DC] p-4 text-left shadow-sm transition hover:border-[#790B13]"
                >
                  <p className="text-xs font-bold text-[#790B13]">Pit Temp / Slope FoS</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#790B13]">
                    {intelligence
                      ? `${intelligence.iot_sensors.readings[0]?.value}°C / ${intelligence.slope_stability.overall_fos}`
                      : "—"}
                  </p>
                  <p className="mt-1 text-[11px] text-[#790B13]/75">
                    Simulated IoT &amp; Slope Status
                  </p>
                </button>
              </div>
            </section>
          )}

          {/* Mobile Compact Tabs */}
          <nav aria-label="Mobile workspace tabs" className="flex flex-wrap gap-2 lg:hidden">
            {NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-[#790B13] text-[#FFF0DC]"
                      : "border border-[#790B13]/30 bg-[#FFF0DC] text-[#790B13]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {shortLabel}
                </button>
              );
            })}
          </nav>

          {/* Active Workspace Content */}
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
                intelligence={intelligence}
              />
            )}

            {activeTab === "intelligence" && (
              <MiningIntelligencePanel
                intelligence={intelligence}
                loading={loadingIntel}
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
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default App;
