import { Clock, FileCheck2 } from "lucide-react";
import type { HistoryItem } from "../types";

interface HistoryPanelProps {
  items: HistoryItem[];
  loading: boolean;
}

export function HistoryPanel({ items, loading }: HistoryPanelProps) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-6 text-sm text-[#CBBBAE]">
        Loading saved compliance analyses...
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-semibold text-[#F5EFE6]">
          <Clock className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
          Saved Analyses History
        </h3>
        <span className="font-mono text-xs text-[#CBBBAE]">{items.length} record(s)</span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[#CBBBAE]">
          No analyses saved yet. Run a report check to save it here.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const scoreStyle =
              item.compliance_score >= 75
                ? "border-[#F5EFE6]/45 bg-[#F5EFE6]/15 text-[#F5EFE6]"
                : item.compliance_score >= 50
                ? "border-[#C93B52]/50 bg-[#9E1B32]/20 text-[#F5EFE6]"
                : "border-[#C93B52]/70 bg-[#9E1B32]/35 text-[#F5EFE6]";

            return (
              <article
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5EFE6]/12 bg-[#16070B]/85 p-4 transition hover:border-[#C93B52]/55"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-[#F5EFE6]">{item.site_name}</h4>
                    <span className="font-mono text-xs text-[#CBBBAE]">({item.report_filename})</span>
                  </div>
                  <p className="mt-1 text-xs text-[#F5EFE6]/85">{item.summary}</p>
                  <p className="mt-1 font-mono text-[11px] text-[#CBBBAE]">
                    {new Date(item.created_at).toLocaleString()} • Verified:{" "}
                    {item.verified_count} • Flagged: {item.inconsistent_count}
                  </p>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 font-mono text-xs font-bold ${scoreStyle}`}
                >
                  Score: {item.compliance_score}/100
                </span>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
