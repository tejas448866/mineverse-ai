import { useState } from "react";
import {
  ArrowRight,
  FileSearch,
  Layers,
  Satellite,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import SpecularButton from "./reactbits/SpecularButton";
import SwarmCursor from "./reactbits/SwarmCursor";
import TechText from "./reactbits/TechText";

interface OnboardingAuthProps {
  onEnterApp: (email: string, isDemo: boolean) => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
  backendOnline: boolean | null;
}

const STEPS = [
  {
    title: "1. TerraDiff Satellite Detection",
    desc: "Compare 2020 vs. 2026 Sentinel-2 imagery to spot vegetation loss (NDVI), water change (NDWI), and new bare land.",
    icon: Satellite,
  },
  {
    title: "2. Mineverse AI Report Check",
    desc: "Upload a self-reported inspection PDF. Gemini 2.5 Flash cross-checks every claim against satellite numbers.",
    icon: FileSearch,
  },
  {
    title: "3. Simulate Land Restoration",
    desc: "Project native tree recovery vs. doing nothing with transparent assumptions for sustainable mine closure.",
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
      count={750}
      size={2.5}
      shape="dot"
      color="#F5EFE6"
      accentColor="#C93B52"
      spread={95}
      speed={0.9}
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
          className="grid w-full max-w-6xl gap-8 rounded-3xl border border-[#F5EFE6]/16 bg-[#220B12]/88 p-6 shadow-2xl shadow-black/75 backdrop-blur-xl md:grid-cols-12 md:p-10"
        >
          {/* Left: Interactive TechText Hero + 3-Step Intro */}
          <section
            aria-label="Platform introduction"
            className="flex flex-col justify-between md:col-span-7"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#F5EFE6]/25 bg-[#9E1B32]/25 px-3 py-1 text-xs font-semibold text-[#F5EFE6]">
                  <Layers className="h-3.5 w-3.5 text-[#F5EFE6]" aria-hidden="true" />
                  Sustainability • Sentinel-2 + Gemini AI
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5EFE6]/20 bg-[#16070B]/90 px-3 py-1 font-mono text-[11px] text-[#F5EFE6]">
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
                    ? "API Connected"
                    : backendOnline === false
                    ? "API Offline"
                    : "Connecting API..."}
                </span>
              </div>

              {/* React Bits TechText Dual-Color Interactive Wordmark */}
              <div className="mt-4 h-24 w-full sm:h-32">
                <TechText
                  text="MINEVERSE AI"
                  fontFamily="'Space Grotesk', sans-serif"
                  fontWeight={700}
                  fontSize={110}
                  letterSpacing={-0.04}
                  align="left"
                  color="#F5EFE6"
                  accentColor="#C93B52"
                  reveal="letter"
                  dashLength={4}
                  dashGap={2}
                  strokeWidth={1.6}
                  specks={15}
                  intro="metrics"
                  introDuration={1.8}
                  clickKick
                  guides={false}
                />
              </div>

              <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-widest text-[#C93B52]">
                Powered by TerraDiff Intelligence • Hover or drag letters
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#F5EFE6]/85">
                Verify self-reported mining inspection PDFs against satellite reality and
                simulate long-term land restoration.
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
                          ? "border-[#F5EFE6]/55 bg-[#9E1B32]/30"
                          : "border-[#F5EFE6]/12 bg-[#16070B]/70 hover:border-[#C93B52]/60"
                      }`}
                    >
                      <div
                        className={`mt-0.5 rounded-lg p-2 ${
                          active
                            ? "bg-[#F5EFE6] text-[#16070B]"
                            : "bg-[#9E1B32]/30 text-[#F5EFE6]"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="text-sm font-semibold text-[#F5EFE6]">{s.title}</h2>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#CBBBAE]">{s.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-6 flex items-center gap-2 text-xs text-[#CBBBAE]">
              <ShieldCheck className="h-4 w-4 text-[#F5EFE6]" aria-hidden="true" />
              Decision-support tool only — flags discrepancies for human inspection.
            </p>
          </section>

          {/* Right: Login + SpecularButton 1-Click Demo */}
          <section
            aria-label="Sign in or launch demo"
            className="flex flex-col justify-center rounded-2xl border border-[#F5EFE6]/14 bg-[#16070B]/90 p-6 md:col-span-5"
          >
            <div className="rounded-2xl border border-[#C93B52]/50 bg-[#9E1B32]/20 p-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F5EFE6]">
                Instant Workspace Access
              </p>
              <p className="mt-1 text-sm text-[#F5EFE6]/85">
                Skip signup and explore pre-cached Sentinel-2 imagery + sample reports.
              </p>
              <div className="mt-4">
                <SpecularButton
                  size="lg"
                  radius={14}
                  tint="#9E1B32"
                  tintOpacity={0.42}
                  textColor="#F5EFE6"
                  lineColor="#F5EFE6"
                  baseColor="#5C1324"
                  intensity={1.1}
                  idleIntensity={0.45}
                  shineSize={12}
                  shineFade={36}
                  thickness={1.4}
                  glow={1.1}
                  autoAnimate
                  followMouse
                  proximity={260}
                  onClick={() => onEnterApp("demo@mineverse.ai", true)}
                  className="w-full font-semibold"
                >
                  Try Demo (No Signup)
                  <ArrowRight className="h-4 w-4 text-[#F5EFE6]" aria-hidden="true" />
                </SpecularButton>
              </div>
            </div>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#F5EFE6]/14" />
              <span className="text-xs text-[#CBBBAE]">or sign in with email</span>
              <div className="h-px flex-1 bg-[#F5EFE6]/14" />
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#F5EFE6]/90">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reviewer@environment.gov.in"
                  className="mt-1 w-full rounded-xl border border-[#F5EFE6]/18 bg-[#220B12] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder-[#CBBBAE]/55 focus:border-[#C93B52] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#F5EFE6]/90">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-xl border border-[#F5EFE6]/18 bg-[#220B12] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder-[#CBBBAE]/55 focus:border-[#C93B52] focus:outline-none"
                />
              </div>

              <SpecularButton
                type="submit"
                size="md"
                radius={12}
                tint="#F5EFE6"
                tintOpacity={0.08}
                textColor="#F5EFE6"
                lineColor="#C93B52"
                baseColor="#4A1220"
                intensity={1}
                idleIntensity={0.35}
                thickness={1.2}
                glow={0.9}
                disabled={loading}
                className="w-full"
              >
                {loading
                  ? "Signing in..."
                  : isSignUp
                  ? "Create Account"
                  : "Sign In with Supabase"}
              </SpecularButton>
            </form>

            <button
              type="button"
              onClick={() => setIsSignUp((v) => !v)}
              className="mt-4 text-center text-xs text-[#CBBBAE] underline-offset-2 hover:text-[#F5EFE6] hover:underline"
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
