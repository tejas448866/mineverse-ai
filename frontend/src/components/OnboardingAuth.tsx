import { useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Box,
  Cpu,
  FileSearch,
  Layers,
  Mountain,
  Radar,
  Satellite,
  ShieldCheck,
  Thermometer,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import SwarmCursor from "./reactbits/SwarmCursor";
import TechText from "./reactbits/TechText";

interface OnboardingAuthProps {
  onEnterApp: (email: string, isDemo: boolean) => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
  backendOnline: boolean | null;
}

const CAPABILITIES = [
  {
    icon: Box,
    title: "Interactive 3D Digital Twin",
    tag: "Three.js WebGL + Satellite Drape",
    desc: "Inspect open-pit depth, terraced benches, spiral haulage paths, geological cross-sections, and historical 2020→2026 pit stages in 360° 3D.",
  },
  {
    icon: Activity,
    title: "Extraction & Production Analytics",
    tag: "Estimated Volumetrics",
    desc: "Estimate excavated volume (m³), mineral tonnage (Mt), stripping ratios, and quarterly bench extraction progress across mine sectors.",
  },
  {
    icon: Thermometer,
    title: "IoT Ground & Thermal Telemetry",
    tag: "Simulated Sensor Stream",
    desc: "Monitor ground surface temperature, pit bottom heat, humidity, blast vibration (PPV), respirable PM2.5 dust, and sump water pH against safety thresholds.",
  },
  {
    icon: Mountain,
    title: "Slope Stability & AI Anomalies",
    tag: "SAR + Inclinometer",
    desc: "Detect unstable highwall benches via Sentinel-1 SAR backscatter + Factor of Safety alerts before structural slip occurs.",
  },
  {
    icon: FileSearch,
    title: "Assay-Style Evidence Audit",
    tag: "PyMuPDF + TerraDiff",
    desc: "Upload any mining inspection PDF. Extract claims automatically, compare against satellite ground truth, and route flagged mismatches for field action.",
  },
  {
    icon: Satellite,
    title: "Copernicus, Drone & Lease GIS",
    tag: "Live STAC Feed",
    desc: "Combine live ESA Copernicus Sentinel-2 (10m) & Sentinel-1 SAR scenes with UAV pit-mesh context and legal lease polygons in one PDF export.",
  },
];

export function OnboardingAuth({
  onEnterApp,
  onToast,
  backendOnline,
}: OnboardingAuthProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      onToast("error", "Please enter both email and password.");
      return;
    }

    if (!supabase) {
      onToast(
        "info",
        "Supabase keys not configured — entering with a local inspector session."
      );
      onEnterApp(email.trim(), false);
      return;
    }

    setLoading(true);
    try {
      const { error } = isSignUp
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (error) throw error;
      onToast(
        "success",
        isSignUp ? "Account created! Entering control room." : "Signed in via Supabase."
      );
      onEnterApp(email.trim(), false);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#790B13] text-[#FFF0DC]">
      {/* Sticky Top Scroll Navigation (#790B13 + #FFF0DC) */}
      <header className="sticky top-0 z-50 border-b border-[#FFF0DC]/20 bg-[#790B13]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF0DC] text-[#790B13]">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-sm font-bold tracking-wider text-[#FFF0DC]">
              MINEVERSE AI
            </span>
          </div>

          <nav aria-label="Landing navigation" className="hidden items-center gap-7 text-xs font-semibold uppercase tracking-widest text-[#FFF0DC]/80 md:flex">
            <a href="#hero" className="hover:text-[#FFF0DC]">Overview</a>
            <a href="#capabilities" className="hover:text-[#FFF0DC]">360° Features</a>
            <a href="#telemetry" className="hover:text-[#FFF0DC]">Real vs Simulated</a>
            <a href="#access" className="hover:text-[#FFF0DC]">Sign In</a>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#FFF0DC]/35 px-3 py-1 font-mono text-[11px] text-[#FFF0DC] sm:inline-flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  backendOnline === true ? "bg-[#FFF0DC]" : "animate-pulse bg-[#FFF0DC]/45"
                }`}
              />
              {backendOnline === true ? "API Online" : "Connecting..."}
            </span>
            <button
              type="button"
              onClick={() => onEnterApp("demo@mineverse.ai", true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0DC] px-4 py-2 text-xs font-bold text-[#790B13] transition hover:bg-[#FFF0DC]/90"
            >
              Launch App
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* SCROLL SECTION 1: Deep Crimson Burgundy (#790B13) Full-Bleed Editorial Hero */}
      <section id="hero" className="duotone-grid border-b border-[#FFF0DC]/20">
        <SwarmCursor
          count={620}
          size={2.3}
          shape="dot"
          color="#FFF0DC"
          accentColor="#FFF0DC"
          spread={95}
          speed={0.85}
          swirl={0.6}
          tail={0.5}
          trail={0.6}
          wander={0.42}
          depth={0.65}
          targets="a, button, [data-swarm-target]"
          idle="roam"
          clickEffect="burst"
          className="w-full"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-24">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FFF0DC]/40 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#FFF0DC]">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                360° Smart Mining Intelligence Platform
              </div>

              <div className="mt-4 h-24 w-full sm:h-32">
                <TechText
                  text="MINEVERSE AI"
                  fontFamily="'Space Grotesk', sans-serif"
                  fontWeight={700}
                  fontSize={118}
                  letterSpacing={-0.04}
                  align="left"
                  color="#FFF0DC"
                  accentColor="#FFF0DC"
                  reveal="letter"
                  dashLength={4}
                  dashGap={2}
                  strokeWidth={1.6}
                  specks={14}
                  intro="metrics"
                  introDuration={1.8}
                  clickKick
                  guides={false}
                />
              </div>

              <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#FFF0DC]/90 sm:text-lg">
                Unify <strong>3D Open-Pit Digital Twins</strong>, <strong>Extraction Volumetrics</strong>,{" "}
                <strong>IoT Thermal &amp; Slope Telemetry</strong>, and <strong>Live ESA Copernicus Satellite Audits</strong> in one inspection command center.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onEnterApp("demo@mineverse.ai", true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#FFF0DC] px-7 py-3.5 text-sm font-bold text-[#790B13] shadow-xl shadow-black/25 transition hover:bg-[#FFF0DC]/90"
                >
                  Open Live Intelligence Platform
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#capabilities"
                  className="inline-flex items-center gap-2 rounded-full border border-[#FFF0DC]/50 px-6 py-3.5 text-sm font-semibold text-[#FFF0DC] transition hover:border-[#FFF0DC]"
                >
                  Scroll Features
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Right: 3 Circular Highlights (Image 3 layout) */}
            <div className="space-y-5 border-t border-[#FFF0DC]/20 pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#FFF0DC] text-[#FFF0DC]">
                  <Box className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#FFF0DC]">3D Pit &amp; Haulage Twin</p>
                  <p className="text-xs text-[#FFF0DC]/75">
                    Depth, geological strata &amp; extraction paths
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#FFF0DC] text-[#FFF0DC]">
                  <Radar className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#FFF0DC]">Real Copernicus S1 + S2</p>
                  <p className="text-xs text-[#FFF0DC]/75">
                    Live optical &amp; all-weather SAR satellite feed
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#FFF0DC] text-[#FFF0DC]">
                  <Thermometer className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#FFF0DC]">IoT &amp; Slope Alerts</p>
                  <p className="text-xs text-[#FFF0DC]/75">
                    Ground temp, blast PPV &amp; Factor of Safety
                  </p>
                </div>
              </div>
            </div>
          </div>
        </SwarmCursor>
      </section>

      {/* SCROLL SECTION 2: Warm Ivory Cream (#FFF0DC) — 360° Platform Capabilities */}
      <section id="capabilities" className="ivory-grid border-b border-[#790B13]/15 py-16 text-[#790B13] sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#790B13]/75">
                UNIFIED INTELLIGENCE ARCHITECTURE
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#790B13] sm:text-4xl">
                Every Layer of a Modern Mine Site — In One View
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterApp("demo@mineverse.ai", true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#790B13] px-5 py-2.5 text-xs font-bold text-[#FFF0DC] transition hover:opacity-90"
            >
              Try Interactive Workspace
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <article
                  key={cap.title}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#790B13]/20 bg-[#FFF0DC] p-6 shadow-sm transition hover:border-[#790B13]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#790B13] text-[#FFF0DC]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="rounded-full border border-[#790B13]/30 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#790B13]">
                        {cap.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-[#790B13]">{cap.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#790B13]/80">{cap.desc}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SCROLL SECTION 3: Deep Crimson Burgundy (#790B13) — Real Data vs Clearly Labeled Estimates */}
      <section id="telemetry" className="duotone-grid border-b border-[#FFF0DC]/20 py-16 text-[#FFF0DC] sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#FFF0DC]/75">
              SCIENTIFIC TRANSPARENCY
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Live Satellite Ground-Truth + Transparently Labeled Models
            </h2>
            <p className="mt-2 text-sm text-[#FFF0DC]/80">
              Built for strict hackathon auditability: every real Copernicus satellite acquisition is separated cleanly from simulated IoT telemetry and geometric volume estimates.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[#FFF0DC] bg-[#FFF0DC] p-6 text-[#790B13]">
              <span className="inline-block rounded-full bg-[#790B13] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFF0DC]">
                100% REAL LIVE DATA
              </span>
              <h3 className="mt-3 text-xl font-bold">Direct Copernicus &amp; Document Pipelines</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#790B13]/85">
                <li>• <strong>Sentinel-2 L2A Optical:</strong> Real 2020 &amp; 2026 acquisitions via Planetary Computer STAC.</li>
                <li>• <strong>Sentinel-1 RTC SAR:</strong> Real cloud-free VV/VH radar backscatter crops per mine bbox.</li>
                <li>• <strong>PyMuPDF Audit Engine:</strong> Real text extraction from uploaded mine compliance PDFs.</li>
                <li>• <strong>Advanced PDF Reports:</strong> Exports real cropped satellite images &amp; claim tables.</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#FFF0DC]/45 bg-[#790B13] p-6 text-[#FFF0DC]">
              <span className="inline-block rounded-full border border-[#FFF0DC] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFF0DC]">
                CLEARLY LABELED SIMULATED / ESTIMATED
              </span>
              <h3 className="mt-3 text-xl font-bold">Operational Digital Twin Modeling</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#FFF0DC]/85">
                <li>• <strong>Extraction Volumetrics:</strong> Pit depth, m³ excavated &amp; tonnage estimated from satellite footprint.</li>
                <li>• <strong>IoT Sensor Stream:</strong> Simulated thermal, humidity, blast PPV, PM2.5 dust &amp; sump pH feeds.</li>
                <li>• <strong>Slope Stability &amp; Minerals:</strong> Factor of Safety &amp; geological survey sector distribution.</li>
                <li>• <strong>UAV Drone &amp; Restoration:</strong> Sample pit-mesh survey &amp; 8-year recovery projections.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* SCROLL SECTION 4: Warm Ivory Cream (#FFF0DC) — Enter Control Room / Sign In */}
      <section id="access" className="ivory-grid py-16 text-[#790B13] sm:py-20">
        <div className="mx-auto grid max-w-5xl gap-8 rounded-3xl border-2 border-[#790B13] bg-[#FFF0DC] p-6 shadow-2xl sm:p-10 md:grid-cols-12">
          <div className="flex flex-col justify-between md:col-span-6">
            <div>
              <span className="inline-block rounded-full bg-[#790B13] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#FFF0DC]">
                READY FOR INSPECTION
              </span>
              <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                Open the Smart Mining Control Room
              </h2>
              <p className="mt-2 text-sm text-[#790B13]/80">
                Launch instantly as a demo inspector across Korba East, Ballari South, and Jharia West — or sign in with your Supabase account.
              </p>

              <button
                type="button"
                onClick={() => onEnterApp("demo@mineverse.ai", true)}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#790B13] px-6 py-3.5 text-sm font-bold text-[#FFF0DC] transition hover:opacity-90"
              >
                Enter Demo Workspace (No Signup)
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-6 flex items-center gap-2 text-xs font-medium text-[#790B13]/75">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#790B13]" aria-hidden="true" />
              Advisory decision-support only — flags anomalies for field verification.
            </p>
          </div>

          <form
            onSubmit={handleAuth}
            className="flex flex-col justify-center space-y-4 rounded-2xl border border-[#790B13]/25 bg-[#790B13] p-6 text-[#FFF0DC] md:col-span-6"
          >
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#FFF0DC]">
              Inspector Sign In
            </h3>
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#FFF0DC]/90">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="inspector@environment.gov.in"
                className="mt-1 w-full rounded-xl border border-[#FFF0DC]/35 bg-[#FFF0DC]/10 px-3.5 py-2.5 text-sm text-[#FFF0DC] placeholder-[#FFF0DC]/50 focus:border-[#FFF0DC] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#FFF0DC]/90">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-[#FFF0DC]/35 bg-[#FFF0DC]/10 px-3.5 py-2.5 text-sm text-[#FFF0DC] placeholder-[#FFF0DC]/50 focus:border-[#FFF0DC] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#FFF0DC] px-5 py-2.5 text-sm font-bold text-[#790B13] transition hover:bg-[#FFF0DC]/90 disabled:opacity-60"
            >
              {loading
                ? "Signing in..."
                : isSignUp
                ? "Create Account"
                : "Sign In with Supabase"}
            </button>

            <button
              type="button"
              onClick={() => setIsSignUp((v) => !v)}
              className="text-center text-xs text-[#FFF0DC]/80 underline-offset-2 hover:text-[#FFF0DC] hover:underline"
            >
              {isSignUp
                ? "Already have an account? Sign in"
                : "Need an account? Register with email"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
