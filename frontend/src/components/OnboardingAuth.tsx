import { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Box,
  FileSearch,
  Mountain,
  Satellite,
  ShieldCheck,
  Thermometer,
} from "lucide-react";
import { supabase } from "../lib/supabase";

interface OnboardingAuthProps {
  onEnterApp: (email: string, isDemo: boolean) => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
  backendOnline: boolean | null;
}

const CRIMSON = "#790B13";
const IVORY = "#FFF0DC";

const NAV_LINKS = [
  { label: "Overview", href: "#hero" },
  { label: "3D Twin", href: "#capabilities" },
  { label: "Sensors & Ops", href: "#capabilities" },
  { label: "Real vs Simulated", href: "#telemetry" },
  { label: "Sign In", href: "#access" },
];

const STACK_STRIP = [
  "Sentinel-2 L2A",
  "Sentinel-1 SAR",
  "Three.js 3D Twin",
  "IoT & Slope",
  "PyMuPDF Audit",
];

const CAPABILITIES = [
  {
    icon: Box,
    title: "Interactive 3D Digital Twin",
    tag: "Three.js WebGL + Satellite Drape",
    desc: "Inspect open-pit depth, terraced benches, spiral haulage paths, geological cutaway cross-sections, and historical 2020→2026 pit stages in 360° 3D.",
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
    desc: "Upload any mining inspection PDF. Extract claims automatically, compare against satellite ground truth, and route flagged mismatches for field inspection.",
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
      {/* Monsoon-Inspired Floating Centered Frosted-Pill Navbar (#FFF0DC glass + #790B13 ink) */}
      <div
        style={{
          position: "fixed",
          top: "18px",
          left: 0,
          right: 0,
          zIndex: 50,
          display: "flex",
          justifyContent: "center",
          padding: "0 16px",
          pointerEvents: "none",
        }}
      >
        <motion.nav
          aria-label="Primary landing navigation"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{
            pointerEvents: "auto",
            display: "flex",
            alignItems: "center",
            gap: "28px",
            padding: "11px 22px",
            borderRadius: "999px",
            background: "rgba(255, 240, 220, 0.78)",
            border: "1px solid rgba(121, 11, 19, 0.22)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            boxShadow: "0 8px 28px rgba(121, 11, 19, 0.16)",
            maxWidth: "100%",
            overflowX: "auto",
          }}
        >
          <span
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "15px",
              fontWeight: 700,
              color: CRIMSON,
              letterSpacing: "-0.02em",
              whiteSpace: "nowrap",
            }}
          >
            MINEVERSE AI
          </span>

          <div
            className="hidden sm:flex"
            style={{ alignItems: "center", gap: "22px" }}
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "13px",
                  fontWeight: 500,
                  color: "rgba(121, 11, 19, 0.78)",
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                  transition: "color 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = CRIMSON;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = "rgba(121, 11, 19, 0.78)";
                }}
              >
                {link.label}
              </a>
            ))}
          </div>

          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "3px 10px",
              borderRadius: "999px",
              background: CRIMSON,
              color: IVORY,
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: "10px",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full bg-[#FFF0DC] ${
                backendOnline === true ? "" : "animate-pulse opacity-60"
              }`}
            />
            {backendOnline === true ? "Live API" : "Connecting"}
          </span>
        </motion.nav>
      </div>

      {/* SECTION 1: Monsoon-Style Full-Bleed Bright/Misty Terrain Video Hero */}
      <section
        id="hero"
        style={{
          position: "relative",
          width: "100%",
          height: "100vh",
          minHeight: "640px",
          overflow: "hidden",
        }}
      >
        <video
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
          src="/hero.mp4"
          autoPlay
          muted
          loop
          playsInline
        />

        {/* Subtle warm-ivory top readability wash + crimson lower gradient for bottom strip */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to bottom, rgba(255, 240, 220, 0.24) 0%, rgba(255, 240, 220, 0.05) 38%, rgba(121, 11, 19, 0.16) 72%, rgba(121, 11, 19, 0.56) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* Top-Anchored Hero Typography & Dual Actions (#790B13 Crimson on Bright Sky) */}
        <div
          style={{
            position: "relative",
            zIndex: 10,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            padding: "16vh 24px 0",
          }}
        >
          {/* Eyebrow Frosted Pill */}
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "6px 14px",
              borderRadius: "999px",
              background: "rgba(255, 240, 220, 0.62)",
              border: "1px solid rgba(121, 11, 19, 0.22)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              fontFamily: "'Inter', sans-serif",
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.04em",
              color: CRIMSON,
              marginBottom: "20px",
            }}
          >
            360° Smart Mining &amp; Environmental Intelligence
          </motion.span>

          {/* Hero Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.22, ease: "easeOut" }}
            style={{
              margin: 0,
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: "clamp(2.1rem, 4.8vw, 3.6rem)",
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: CRIMSON,
              textShadow: "0 2px 24px rgba(255, 240, 220, 0.6)",
            }}
          >
            See beneath every mine
          </motion.h1>

          {/* Subtext */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.36, ease: "easeOut" }}
            style={{
              margin: "16px 0 0",
              maxWidth: "520px",
              fontFamily: "'Inter', sans-serif",
              fontSize: "15px",
              lineHeight: 1.6,
              color: "rgba(121, 11, 19, 0.88)",
              fontWeight: 500,
              textShadow: "0 1px 14px rgba(255, 240, 220, 0.75)",
            }}
          >
            Interactive 3D pit models, live Copernicus Sentinel-1/2 imagery, IoT slope &amp; thermal alerts, and source-backed compliance audits in one platform.
          </motion.p>

          {/* Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: "13px",
              marginTop: "28px",
            }}
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onEnterApp("demo@mineverse.ai", true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 24px",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: 600,
                fontFamily: "'Inter', sans-serif",
                color: IVORY,
                background: CRIMSON,
                border: `1px solid ${CRIMSON}`,
                boxShadow: "0 8px 24px rgba(121, 11, 19, 0.32)",
                cursor: "pointer",
              }}
            >
              Launch Platform
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </motion.button>

            <motion.a
              href="#capabilities"
              whileHover={{ scale: 1.04, background: "rgba(255, 240, 220, 0.92)" }}
              whileTap={{ scale: 0.97 }}
              style={{
                padding: "12px 24px",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: 600,
                fontFamily: "'Inter', sans-serif",
                color: CRIMSON,
                textDecoration: "none",
                background: "rgba(255, 240, 220, 0.76)",
                border: "1px solid rgba(121, 11, 19, 0.28)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
              }}
            >
              Explore 360° Features
            </motion.a>
          </motion.div>
        </div>

        {/* Bottom Telemetry & Tech Strip (#FFF0DC Warm Ivory Cream over lower valley) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.68, ease: "easeOut" }}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 10,
            padding: "20px 24px 30px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: "0 0 14px",
              fontSize: "11px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "rgba(255, 240, 220, 0.82)",
              textShadow: "0 1px 12px rgba(121, 11, 19, 0.85)",
            }}
          >
            Fusing Real Satellite Feeds &amp; 3D Operational Twins
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "36px",
              flexWrap: "wrap",
              maxWidth: "880px",
              margin: "0 auto",
            }}
          >
            {STACK_STRIP.map((name) => (
              <span
                key={name}
                style={{
                  fontSize: "16px",
                  fontWeight: 700,
                  letterSpacing: "0.02em",
                  color: "rgba(255, 240, 220, 0.86)",
                  transition: "color 0.25s ease",
                  cursor: "default",
                  textShadow: "0 1px 14px rgba(121, 11, 19, 0.9)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = IVORY;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = "rgba(255, 240, 220, 0.86)";
                }}
              >
                {name}
              </span>
            ))}
          </div>
        </motion.div>
      </section>

      {/* SECTION 2: Warm Ivory Cream (#FFF0DC) — Scroll-Revealed 360° Smart Mining Architecture */}
      <section
        id="capabilities"
        className="ivory-grid border-b border-[#790B13]/15 py-16 text-[#790B13] sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="flex flex-wrap items-end justify-between gap-4"
          >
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
              Open Live Control Room
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <motion.article
                  key={cap.title}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.5, delay: idx * 0.06 }}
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
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: Deep Crimson Burgundy (#790B13) — Real Live Data vs Clearly Labeled Estimates */}
      <section
        id="telemetry"
        className="duotone-grid border-b border-[#FFF0DC]/20 py-16 text-[#FFF0DC] sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl"
          >
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#FFF0DC]/75">
              SCIENTIFIC TRANSPARENCY
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Live Satellite Ground-Truth + Transparently Labeled Models
            </h2>
            <p className="mt-2 text-sm text-[#FFF0DC]/85">
              Built for strict judge and inspector auditability: every real Copernicus satellite acquisition is separated cleanly from simulated IoT sensors and estimated volumetrics.
            </p>
          </motion.div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
              className="rounded-2xl border border-[#FFF0DC] bg-[#FFF0DC] p-6 text-[#790B13]"
            >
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
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="rounded-2xl border border-[#FFF0DC]/45 bg-[#790B13] p-6 text-[#FFF0DC]"
            >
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
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Warm Ivory Cream (#FFF0DC) — Enter Control Room / Sign In */}
      <section id="access" className="ivory-grid py-16 text-[#790B13] sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mx-auto grid max-w-5xl gap-8 rounded-3xl border-2 border-[#790B13] bg-[#FFF0DC] p-6 shadow-2xl sm:p-10 md:grid-cols-12"
        >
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

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onEnterApp("demo@mineverse.ai", true)}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#790B13] px-6 py-3.5 text-sm font-bold text-[#FFF0DC] transition hover:opacity-90"
              >
                Enter Demo Workspace (No Signup)
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </motion.button>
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
        </motion.div>
      </section>
    </div>
  );
}
