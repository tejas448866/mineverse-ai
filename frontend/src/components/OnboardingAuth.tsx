import { useState } from "react";
import {
  ArrowRight,
  FileSearch,
  Layers,
  Radar,
  Satellite,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import SwarmCursor from "./reactbits/SwarmCursor";
import TechText from "./reactbits/TechText";

interface OnboardingAuthProps {
  onEnterApp: (email: string, isDemo: boolean) => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
  backendOnline: boolean | null;
}

const STEPS = [
  {
    title: "1. Live Copernicus Satellite Detection",
    desc: "Compare real 2020 vs. 2026 Sentinel-2 optical and Sentinel-1 SAR radar imagery to spot canopy loss, water shifts, and pit expansion.",
    icon: Satellite,
  },
  {
    title: "2. Assay-Style Evidence Cross-Checker",
    desc: "Extract claims from mining inspection PDFs via PyMuPDF and cross-check every figure against satellite ground truth.",
    icon: FileSearch,
  },
  {
    title: "3. 3D Terrain Twin & Restoration Lab",
    desc: "Inspect open-pit bench excavation in interactive 3D WebGL and simulate multi-year afforestation & water recovery.",
    icon: Sprout,
  },
];

export function OnboardingAuth({
  onEnterApp,
  onToast,
  backendOnline,
}: OnboardingAuthProps) {
  const [stepIdx, setStepIdx] = useState(0);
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
        "Supabase keys not configured locally — signing you in with a local session."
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
        isSignUp ? "Account created! Entering dashboard." : "Signed in via Supabase."
      );
      onEnterApp(email.trim(), false);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SwarmCursor
      count={650}
      size={2.3}
      shape="dot"
      color="#FFF0DC"
      accentColor="#FFF0DC"
      spread={95}
      speed={0.85}
      swirl={0.62}
      tail={0.55}
      trail={0.65}
      wander={0.45}
      depth={0.7}
      targets="a, button, [data-swarm-target]"
      idle="roam"
      clickEffect="burst"
      className="duotone-grid min-h-screen"
      style={{ minHeight: "100vh", height: "auto" }}
    >
      <main className="relative flex min-h-screen items-center justify-center px-4 py-10">
        <div
          data-swarm-target
          className="grid w-full max-w-6xl gap-8 rounded-3xl border border-[#FFF0DC]/25 bg-[#52060C]/92 p-6 shadow-2xl shadow-black/55 backdrop-blur-xl md:grid-cols-12 md:p-10"
        >
          {/* Left: Dual-Color Editorial Hero */}
          <section
            aria-label="Platform introduction"
            className="flex flex-col justify-between md:col-span-7"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#FFF0DC]/35 bg-[#790B13] px-3 py-1 text-xs font-semibold text-[#FFF0DC]">
                  <Layers className="h-3.5 w-3.5 text-[#FFF0DC]" aria-hidden="true" />
                  Deep Crimson (#790B13) • Warm Ivory (#FFF0DC)
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/25 bg-[#3D0409] px-3 py-1 font-mono text-[11px] text-[#FFF0DC]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      backendOnline === true
                        ? "bg-[#FFF0DC] shadow-[0_0_8px_#FFF0DC]"
                        : backendOnline === false
                        ? "bg-[#FFF0DC]/40"
                        : "animate-pulse bg-[#FFF0DC]"
                    }`}
                  />
                  {backendOnline === true
                    ? "API Connected"
                    : backendOnline === false
                    ? "API Offline"
                    : "Connecting API..."}
                </span>
              </div>

              <div className="mt-4 h-24 w-full sm:h-32">
                <TechText
                  text="MINEVERSE AI"
                  fontFamily="'Space Grotesk', sans-serif"
                  fontWeight={700}
                  fontSize={110}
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

              <p className="mt-1 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#FFF0DC]/80">
                <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                Environmental Mining Investigation &amp; 3D Pit Intelligence
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#FFF0DC]/85">
                Audit self-reported mining compliance PDFs against real ESA Copernicus Sentinel-1 &amp; Sentinel-2 imagery, inspect open-pit relief in 3D, and project land restoration.
              </p>

              {/* Stepper */}
              <div className="mt-6 space-y-3" role="tablist" aria-label="How it works steps">
                {STEPS.map((s, idx) => {
                  const Icon = s.icon;
                  const active = idx === stepIdx;
                  return (
                    <button
                      key={s.title}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStepIdx(idx)}
                      className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? "border-[#FFF0DC] bg-[#790B13]"
                          : "border-[#FFF0DC]/18 bg-[#3D0409]/80 hover:border-[#FFF0DC]/60"
                      }`}
                    >
                      <div
                        className={`mt-0.5 rounded-lg p-2 ${
                          active
                            ? "bg-[#FFF0DC] text-[#790B13]"
                            : "bg-[#790B13] text-[#FFF0DC]"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="text-sm font-semibold text-[#FFF0DC]">{s.title}</h2>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#FFF0DC]/75">{s.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-6 flex items-center gap-2 text-xs text-[#FFF0DC]/75">
              <ShieldCheck className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
              Decision-support tool only — flags discrepancies for human field inspection.
            </p>
          </section>

          {/* Right: Login + Instant Demo Pill */}
          <section
            aria-label="Sign in or launch demo"
            className="flex flex-col justify-center rounded-2xl border border-[#FFF0DC]/22 bg-[#3D0409]/92 p-6 md:col-span-5"
          >
            <div className="rounded-2xl border border-[#FFF0DC]/35 bg-[#790B13]/85 p-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FFF0DC]">
                Instant Workspace Access
              </p>
              <p className="mt-1 text-sm text-[#FFF0DC]/85">
                Launch immediately with live Copernicus Sentinel-1/2 imagery, 3D terrain twin &amp; sample compliance audits.
              </p>
              <button
                type="button"
                onClick={() => onEnterApp("demo@mineverse.ai", true)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#FFF0DC] bg-[#FFF0DC] px-6 py-3 text-sm font-bold text-[#790B13] transition hover:bg-[#FFF0DC]/90"
              >
                Explore Dashboard (No Signup)
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#FFF0DC]/18" />
              <span className="text-xs text-[#FFF0DC]/70">or sign in with email</span>
              <div className="h-px flex-1 bg-[#FFF0DC]/18" />
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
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
                  className="mt-1 w-full rounded-xl border border-[#FFF0DC]/22 bg-[#52060C] px-3.5 py-2.5 text-sm text-[#FFF0DC] placeholder-[#FFF0DC]/50 focus:border-[#FFF0DC] focus:outline-none"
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
                  className="mt-1 w-full rounded-xl border border-[#FFF0DC]/22 bg-[#52060C] px-3.5 py-2.5 text-sm text-[#FFF0DC] placeholder-[#FFF0DC]/50 focus:border-[#FFF0DC] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full border border-[#FFF0DC]/45 bg-[#790B13] px-5 py-2.5 text-sm font-semibold text-[#FFF0DC] transition hover:bg-[#FFF0DC] hover:text-[#790B13] disabled:opacity-60"
              >
                {loading
                  ? "Signing in..."
                  : isSignUp
                  ? "Create Account"
                  : "Sign In with Supabase"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => setIsSignUp((v) => !v)}
              className="mt-4 text-center text-xs text-[#FFF0DC]/75 underline-offset-2 hover:text-[#FFF0DC] hover:underline"
            >
              {isSignUp
                ? "Already have an account? Sign in"
                : "Need an account? Register with email"}
            </button>
          </section>
        </div>
      </main>
    </SwarmCursor>
  );
}
