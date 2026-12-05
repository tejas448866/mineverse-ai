import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  HelpCircle,
  Loader2,
  Satellite,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { API_BASE, analyzeReport, exportReportUrl } from "../lib/api";
import type { AnalysisResult, SiteInfo } from "../types";
import SpecularButton from "./reactbits/SpecularButton";

interface ReportCheckerProps {
  site: SiteInfo;
  userEmail: string;
  latestResult: AnalysisResult | null;
  onAnalysisComplete: (result: AnalysisResult) => void;
  onToast: (type: "success" | "error" | "info", text: string) => void;
}

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function ReportChecker({
  site,
  userEmail,
  latestResult,
  onAnalysisComplete,
  onToast,
}: ReportCheckerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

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
      onToast("success", `Analysis complete! Compliance score: ${res.compliance_score}/100`);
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
        `Sample report analyzed (${res.mode}). Score: ${res.compliance_score}/100`
      );
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Sample analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const checklist = site.governance?.inspection_checklist ?? [];

  return (
    <div className="space-y-5">
      {/* Upload Card */}
      <div className="rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#F5EFE6]">
              <FileText className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
              Evidence Comparison Centre — {site.name}
            </h3>
            <p className="mt-1 text-xs text-[#CBBBAE]">
              Upload a self-reported inspection PDF (max 10 MB) or run the seeded sample report
              to cross-check claims side-by-side against Sentinel-1/2 TerraDiff observations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`${API_BASE}/sample-reports/${encodeURIComponent(site.sample_report_filename)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5EFE6]/20 bg-[#16070B] px-3 py-1.5 text-xs font-medium text-[#F5EFE6] transition hover:border-[#C93B52]"
            >
              <Download className="h-3.5 w-3.5 text-[#C93B52]" aria-hidden="true" />
              Sample PDF
            </a>
            <a
              href={exportReportUrl(site.id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C93B52]/55 bg-[#9E1B32]/30 px-3 py-1.5 text-xs font-semibold text-[#F5EFE6] transition hover:bg-[#9E1B32]/50"
            >
              <Download className="h-3.5 w-3.5 text-[#F5EFE6]" aria-hidden="true" />
              Download Investigation PDF
            </a>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-dashed border-[#F5EFE6]/25 bg-[#16070B]/85 p-4 transition hover:border-[#C93B52]">
            <div>
              <label
                htmlFor="pdf-upload"
                className="flex cursor-pointer flex-col items-center justify-center py-3 text-center"
              >
                <UploadCloud className="h-8 w-8 text-[#C93B52]" aria-hidden="true" />
                <span className="mt-2 text-sm font-medium text-[#F5EFE6]">
                  {selectedFile ? selectedFile.name : "Choose Inspection Report PDF"}
                </span>
                <span className="mt-0.5 font-mono text-xs text-[#CBBBAE]">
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

            <div className="mt-3">
              <SpecularButton
                size="md"
                radius={12}
                tint="#9E1B32"
                tintOpacity={0.38}
                textColor="#F5EFE6"
                lineColor="#F5EFE6"
                baseColor="#5C1324"
                intensity={1}
                idleIntensity={0.38}
                disabled={loading || !selectedFile}
                onClick={handleRunUpload}
                className="w-full font-semibold"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#F5EFE6]" aria-hidden="true" />
                    Analyzing with Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#F5EFE6]" aria-hidden="true" />
                    Run AI Cross-Check
                  </>
                )}
              </SpecularButton>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#F5EFE6]/14 bg-[#16070B]/85 p-4">
            <div>
              <span className="inline-block rounded-full border border-[#F5EFE6]/30 bg-[#9E1B32]/25 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#F5EFE6]">
                Sample data • Instant Demo
              </span>
              <h4 className="mt-2 text-sm font-semibold text-[#F5EFE6]">
                Test with Seeded Inspection Report
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#CBBBAE]">
                Uses <code className="text-[#F5EFE6]">{site.sample_report_filename}</code>.
                Extracts text with PyMuPDF and cross-checks claims against TerraDiff Sentinel-1/2 metrics.
              </p>
            </div>
            <div className="mt-3">
              <SpecularButton
                size="md"
                radius={12}
                tint="#9E1B32"
                tintOpacity={0.28}
                textColor="#F5EFE6"
                lineColor="#F5EFE6"
                baseColor="#5C1324"
                intensity={1}
                idleIntensity={0.42}
                autoAnimate
                disabled={loading}
                onClick={handleRunSample}
                className="w-full font-semibold"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#F5EFE6]" aria-hidden="true" />
                    Running...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#F5EFE6]" aria-hidden="true" />
                    Analyze Sample Report Now
                  </>
                )}
              </SpecularButton>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Evidence Comparison Results */}
      {latestResult && latestResult.site_id === site.id && (
        <div className="space-y-4 rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#F5EFE6]">
                Side-by-Side Evidence Comparison ({latestResult.report_filename})
              </h4>
              <p className="mt-1 text-xs text-[#CBBBAE]">{latestResult.summary}</p>
            </div>
            <span className="rounded-full border border-[#F5EFE6]/25 bg-[#9E1B32]/25 px-3 py-1 font-mono text-[11px] font-medium text-[#F5EFE6]">
              Engine: {latestResult.mode}
            </span>
          </div>

          <div
            role="note"
            className="rounded-xl border border-[#F5EFE6]/15 bg-[#16070B]/85 px-3.5 py-2.5 text-xs text-[#F5EFE6]/90"
          >
            <strong className="text-[#C93B52]">Decision Support Notice:</strong>{" "}
            {latestResult.advisory_note}
          </div>

          <div className="space-y-3">
            {latestResult.claims.map((c) => {
              const cfg =
                c.status === "Verified"
                  ? {
                      badge: "border-[#F5EFE6]/45 bg-[#F5EFE6]/15 text-[#F5EFE6]",
                      Icon: CheckCircle2,
                    }
                  : c.status === "Inconsistent"
                  ? {
                      badge: "border-[#C93B52]/70 bg-[#9E1B32]/35 text-[#F5EFE6]",
                      Icon: AlertTriangle,
                    }
                  : {
                      badge: "border-[#F5EFE6]/25 bg-[#16070B] text-[#CBBBAE]",
                      Icon: HelpCircle,
                    };
              const Icon = cfg.Icon;

              return (
                <article
                  key={c.id}
                  className="rounded-xl border border-[#F5EFE6]/12 bg-[#16070B]/85 p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#CBBBAE]">
                      Evidence Pair • {c.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.badge}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {c.status}
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-[#F5EFE6]/12 bg-[#220B12]/60 p-3">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CBBBAE]">
                        <FileText className="h-3 w-3 text-[#F5EFE6]" aria-hidden="true" />
                        Inspection Report Claim
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-[#F5EFE6]">“{c.claim}”</p>
                    </div>

                    <div className="rounded-lg border border-[#C93B52]/35 bg-[#9E1B32]/12 p-3">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#C93B52]">
                        <Satellite className="h-3 w-3 text-[#C93B52]" aria-hidden="true" />
                        TerraDiff Satellite Observation
                      </p>
                      <p className="mt-1.5 text-xs text-[#F5EFE6]/90">{c.evidence}</p>
                      <p className="mt-1 text-[11px] text-[#CBBBAE]">{c.reason}</p>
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
        <div className="rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-[#F5EFE6]">
            <ClipboardCheck className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
            Suggested Field Inspection Checklist — {site.name}
          </h4>
          <ul className="mt-3 space-y-2">
            {checklist.map((step, i) => (
              <li
                key={step}
                className="flex items-start gap-2.5 rounded-xl border border-[#F5EFE6]/10 bg-[#16070B]/80 px-3.5 py-2.5 text-xs text-[#F5EFE6]/90"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#9E1B32] font-mono text-[10px] font-bold text-[#F5EFE6]">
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
