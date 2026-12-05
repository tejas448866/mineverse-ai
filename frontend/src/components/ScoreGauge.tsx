interface ScoreGaugeProps {
  score: number;
  label?: string;
}

export function ScoreGauge({ score, label = "Compliance Alignment" }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const status =
    clamped >= 75
      ? {
          text: "Low Discrepancy",
          stroke: "#F5EFE6",
          badge: "bg-[#F5EFE6]/15 text-[#F5EFE6] border-[#F5EFE6]/45",
        }
      : clamped >= 50
      ? {
          text: "Needs Review",
          stroke: "#C93B52",
          badge: "bg-[#9E1B32]/25 text-[#F5EFE6] border-[#C93B52]/55",
        }
      : {
          text: "High Discrepancy",
          stroke: "#C93B52",
          badge: "bg-[#9E1B32]/35 text-[#F5EFE6] border-[#C93B52]/65",
        };

  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45"
      aria-label={`${label}: ${clamped} out of 100 (${status.text})`}
    >
      <div className="relative flex h-32 w-32 items-center justify-center">
        <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="rgba(245, 239, 230, 0.14)"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={status.stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-[#F5EFE6]">{clamped}</span>
          <span className="font-mono text-xs text-[#CBBBAE]">/ 100</span>
        </div>
      </div>

      <p className="mt-2 text-center text-xs font-medium uppercase tracking-wider text-[#CBBBAE]">
        {label}
      </p>
      <span className={`mt-2 rounded-full border px-3 py-0.5 text-xs font-semibold ${status.badge}`}>
        {status.text}
      </span>
    </div>
  );
}
