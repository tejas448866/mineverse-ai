import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  HelpCircle,
  Loader2,
  Satellite,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { API_BASE, analyzeReport, exportReportUrl } from "../lib/api";
import type { AnalysisResult, SiteInfo } from "../types";

interface ReportCheckerProps {
  site: SiteInfo;
  userEmail: string;
  latestResult: AnalysisResult | null;
  onAnalysisComplete: (result: AnalysisResult) => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
}

type RoutingDisposition = "Pending Field Inspection" | "Escalated to Regulator" | "Cleared by Inspector";

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function ReportChecker({
  site,
  userEmail,
  latestResult,
  onAnalysisComplete,
  onToast,
}: ReportCheckerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [dispositions, setDispositions] = useState<Record<string, RoutingDisposition>>({});

  // Auto-scroll smoothly to evidence claims as soon as results arrive
  useEffect(() => {
    if (latestResult && latestResult.site_id === site.id && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [latestResult, site.id]);

  const validateAndSetFile = (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      onToast("error", "Invalid file type. Please upload a PDF (.pdf) report.");
      return;
    }
    if (file.size === 0) {
      onToast("error", "The selected PDF file is empty.");
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      onToast("error", "File too large. Maximum allowed PDF size is 10 MB.");
      return;
    }
    setSelectedFile(file);
    onToast("info", `Selected "${file.name}". Click Run AI Cross-Check to analyze.`);
  };

  const handleRunUpload = async () => {
    if (!selectedFile) {
      onToast("error", "Please choose a PDF file first or use the sample report.");
      return;
    }
    setLoading(true);
    try {
      const res = await analyzeReport({
        siteId: site.id,
        userEmail,
        file: selectedFile,
      });
      onAnalysisComplete(res);
      onToast("success", `Audit complete: Score ${res.compliance_score}/100 (${res.inconsistent_count} flagged)`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to analyze PDF.");
    } finally {
      setLoading(false);
    }
  };

  const handleRunSample = async () => {
    setLoading(true);
    try {
      const res = await analyzeReport({
        siteId: site.id,
        userEmail,
        sampleReportFilename: site.sample_report_filename,
      });
      onAnalysisComplete(res);
      onToast(
        "success",
        `Sample report audited (${res.claims.length} claims extracted). Score: ${res.compliance_score}/100`
      );
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Sample analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const checklist = site.governance?.inspection_checklist ?? [];
  const activeResult = latestResult && latestResult.site_id === site.id ? latestResult : null;

  return (
    <div className="space-y-5">
      {/* Upload + Instant Sample Audit Card (Assay-inspired verification entry) */}
      <div className="rounded-2xl border border-[#FFF0DC]/22 bg-[#52060C]/90 p-5 shadow-xl shadow-black/35">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#FFF0DC]">
              <FileText className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
              Evidence Comparison &amp; Assay Audit — {site.name}
            </h3>
            <p className="mt-1 text-xs text-[#FFF0DC]/75">
              Extract claims from any inspection PDF and cross-check every statement against live Sentinel-1/2 observations with human-in-the-loop routing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`${API_BASE}/sample-reports/${encodeURIComponent(site.sample_report_filename)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC]/30 bg-[#790B13] px-3.5 py-1.5 text-xs font-medium text-[#FFF0DC] transition hover:border-[#FFF0DC]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Sample PDF
            </a>
            <a
              href={exportReportUrl(site.id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF0DC] bg-[#FFF0DC] px-4 py-1.5 text-xs font-semibold text-[#790B13] transition hover:bg-[#FFF0DC]/90"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Real-Satellite PDF
            </a>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-dashed border-[#FFF0DC]/35 bg-[#790B13]/65 p-4 transition hover:border-[#FFF0DC]">
            <div>
              <label
                htmlFor="pdf-upload"
                className="flex cursor-pointer flex-col items-center justify-center py-3 text-center"
              >
                <UploadCloud className="h-8 w-8 text-[#FFF0DC]" aria-hidden="true" />
                <span className="mt-2 text-sm font-medium text-[#FFF0DC]">
                  {selectedFile ? selectedFile.name : "Choose Inspection Report PDF"}
                </span>
                <span className="mt-0.5 font-mono text-xs text-[#FFF0DC]/70">
                  PDF only • up to 10 MB
                </span>
              </label>
              <input
                ref={fileInputRef}
                id="pdf-upload"
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(e) => validateAndSetFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <button
              type="button"
              disabled={loading || !selectedFile}
              onClick={handleRunUpload}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#FFF0DC]/40 bg-[#52060C] px-5 py-2.5 text-sm font-semibold text-[#FFF0DC] transition hover:bg-[#FFF0DC] hover:text-[#790B13] disabled:opacity-45"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Auditing Report...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Run AI Cross-Check
                </>
              )}
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#FFF0DC]/25 bg-[#790B13]/65 p-4">
            <div>
              <span className="inline-block rounded-full border border-[#FFF0DC]/40 bg-[#52060C] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FFF0DC]">
                Sample data • Instant Audit
              </span>
              <h4 className="mt-2 text-sm font-semibold text-[#FFF0DC]">
                Test with Seeded Inspection Report
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#FFF0DC]/75">
                Parses <code className="text-[#FFF0DC]">{site.sample_report_filename}</code> via PyMuPDF and cross-checks every claim against TerraDiff Sentinel-1/2 metrics below.
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleRunSample}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#FFF0DC] bg-[#FFF0DC] px-5 py-2.5 text-sm font-bold text-[#790B13] transition hover:bg-[#FFF0DC]/90 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Extracting &amp; Cross-Checking...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Analyze Sample Report Now
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Empty prompt helper if not yet run */}
      {!activeResult && (
        <div className="rounded-2xl border border-dashed border-[#FFF0DC]/25 bg-[#52060C]/70 p-6 text-center">
          <p className="text-sm font-semibold text-[#FFF0DC]">
            Ready to cross-check inspection claims for {site.name}
          </p>
          <p className="mt-1 text-xs text-[#FFF0DC]/75">
            Click <strong>Analyze Sample Report Now</strong> above (or upload a PDF) to see source-backed evidence pairs, suggested inspection actions, and reviewer routing here.
          </p>
        </div>
      )}

      {/* Side-by-Side Evidence Comparison Results (Assay Review Layout) */}
      {activeResult && (
        <div
          ref={resultsRef}
          className="space-y-4 rounded-2xl border border-[#FFF0DC]/30 bg-[#52060C]/95 p-5 shadow-xl shadow-black/40"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#FFF0DC]">
                Source-Backed Evidence Audit ({activeResult.report_filename})
              </h4>
              <p className="mt-1 text-xs text-[#FFF0DC]/80">{activeResult.summary}</p>
            </div>
            <span className="rounded-full border border-[#FFF0DC]/35 bg-[#790B13] px-3 py-1 font-mono text-[11px] font-medium text-[#FFF0DC]">
              Engine: {activeResult.mode}
            </span>
          </div>

          {/* Immediate 4-Stat Triage Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#FFF0DC]/25 bg-[#790B13]/85 p-3">
              <p className="font-mono text-[10px] uppercase text-[#FFF0DC]/70">Compliance Score</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#FFF0DC]">
                {activeResult.compliance_score}/100
              </p>
            </div>
            <div className="rounded-xl border border-[#FFF0DC]/25 bg-[#790B13]/85 p-3">
              <p className="font-mono text-[10px] uppercase text-[#FFF0DC]/70">Verified Claims</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#FFF0DC]">
                {activeResult.verified_count}
              </p>
            </div>
            <div className="rounded-xl border border-[#FFF0DC]/45 bg-[#790B13] p-3">
              <p className="font-mono text-[10px] uppercase text-[#FFF0DC]/85">Flagged Mismatches</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#FFF0DC]">
                {activeResult.inconsistent_count}
              </p>
            </div>
            <div className="rounded-xl border border-[#FFF0DC]/25 bg-[#790B13]/85 p-3">
              <p className="font-mono text-[10px] uppercase text-[#FFF0DC]/70">Cannot Verify</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#FFF0DC]">
                {activeResult.cannot_verify_count}
              </p>
            </div>
          </div>

          <div
            role="note"
            className="rounded-xl border border-[#FFF0DC]/20 bg-[#3D0409] px-3.5 py-2.5 text-xs text-[#FFF0DC]/90"
          >
            <strong className="text-[#FFF0DC]">Decision Support Notice:</strong>{" "}
            {activeResult.advisory_note}
          </div>

          {/* Claim-by-Claim Side-by-Side Comparison + Human Routing */}
          <div className="space-y-3">
            {activeResult.claims.map((c) => {
              const Icon =
                c.status === "Verified"
                  ? CheckCircle2
                  : c.status === "Inconsistent"
                  ? AlertTriangle
                  : HelpCircle;
              const currentDisp: RoutingDisposition =
                dispositions[c.id] ??
                (c.status === "Verified"
                  ? "Cleared by Inspector"
                  : "Pending Field Inspection");

              const suggestedAction =
                c.status === "Inconsistent"
                  ? "Dispatch DGPS ground-truth survey & update R&R reclamation log."
                  : c.status === "Cannot verify"
                  ? "Collect on-site PM2.5 / groundwater lab sample records."
                  : "No discrepancy — archive evidence pair for annual audit.";

              return (
                <article
                  key={c.id}
                  className="rounded-xl border border-[#FFF0DC]/22 bg-[#790B13]/75 p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#FFF0DC]/75">
                      Evidence Pair • {c.id} • Severity: {c.severity.toUpperCase()}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold ${
                          c.status === "Verified"
                            ? "border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13]"
                            : "border-[#FFF0DC]/50 bg-[#52060C] text-[#FFF0DC]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {c.status}
                      </span>
                      <select
                        aria-label={`Human routing status for ${c.id}`}
                        value={currentDisp}
                        onChange={(e) =>
                          setDispositions((prev) => ({
                            ...prev,
                            [c.id]: e.target.value as RoutingDisposition,
                          }))
                        }
                        className="rounded-full border border-[#FFF0DC]/35 bg-[#3D0409] px-2.5 py-0.5 font-mono text-[10px] text-[#FFF0DC] focus:outline-none"
                      >
                        <option value="Pending Field Inspection">Route: Pending Field Inspection</option>
                        <option value="Escalated to Regulator">Route: Escalated to Regulator</option>
                        <option value="Cleared by Inspector">Route: Cleared by Inspector</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-[#FFF0DC]/20 bg-[#52060C]/85 p-3">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FFF0DC]/75">
                        <FileText className="h-3 w-3 text-[#FFF0DC]" aria-hidden="true" />
                        Reported Inspection Claim
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-[#FFF0DC]">“{c.claim}”</p>
                    </div>

                    <div className="rounded-lg border border-[#FFF0DC]/35 bg-[#3D0409]/90 p-3">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FFF0DC]">
                        <Satellite className="h-3 w-3 text-[#FFF0DC]" aria-hidden="true" />
                        TerraDiff Satellite Ground-Truth
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-[#FFF0DC]">{c.evidence}</p>
                      <p className="mt-1 text-[11px] text-[#FFF0DC]/75">{c.reason}</p>
                      <p className="mt-2 flex items-center gap-1.5 border-t border-[#FFF0DC]/15 pt-1.5 text-[11px] text-[#FFF0DC]">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>Suggested Action:</strong> {suggestedAction}
                        </span>
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Field Inspection Checklist */}
      {checklist.length > 0 && (
        <div className="rounded-2xl border border-[#FFF0DC]/20 bg-[#52060C]/90 p-5 shadow-xl shadow-black/35">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-[#FFF0DC]">
            <ClipboardCheck className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
            Suggested Field Inspection Checklist — {site.name}
          </h4>
          <ul className="mt-3 space-y-2">
            {checklist.map((step, i) => (
              <li
                key={step}
                className="flex items-start gap-2.5 rounded-xl border border-[#FFF0DC]/15 bg-[#790B13]/65 px-3.5 py-2.5 text-xs text-[#FFF0DC]/90"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#FFF0DC] font-mono text-[10px] font-bold text-[#790B13]">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
