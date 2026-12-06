import { Clock, FileCheck2 } from "lucide-react";
import type { HistoryItem } from "../types";

interface HistoryPanelProps {
  items: HistoryItem[];
  loading: boolean;
}

export function HistoryPanel({ items, loading }: HistoryPanelProps) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-[#FFF0DC]/20 bg-[#52060C]/90 p-6 text-sm text-[#FFF0DC]/75">
        Loading saved compliance analyses...
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#FFF0DC]/20 bg-[#52060C]/90 p-5 shadow-xl shadow-black/35">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-semibold text-[#FFF0DC]">
          <Clock className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
          Saved Analyses History
        </h3>
        <span className="font-mono text-xs text-[#FFF0DC]/75">{items.length} record(s)</span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[#FFF0DC]/75">
          No analyses saved yet. Run a report check to save it here.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFF0DC]/18 bg-[#790B13]/65 p-4 transition hover:border-[#FFF0DC]/50"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
                  <h4 className="text-sm font-semibold text-[#FFF0DC]">{item.site_name}</h4>
                  <span className="font-mono text-xs text-[#FFF0DC]/75">({item.report_filename})</span>
                </div>
                <p className="mt-1 text-xs text-[#FFF0DC]/85">{item.summary}</p>
                <p className="mt-1 font-mono text-[11px] text-[#FFF0DC]/70">
                  {new Date(item.created_at).toLocaleString()} • Verified:{" "}
                  {item.verified_count} • Flagged: {item.inconsistent_count}
                </p>
              </div>

              <span
                className={`rounded-full border px-3 py-1 font-mono text-xs font-bold ${
                  item.compliance_score >= 75
                    ? "border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13]"
                    : "border-[#FFF0DC]/45 bg-[#52060C] text-[#FFF0DC]"
                }`}
              >
                Score: {item.compliance_score}/100
              </span>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
