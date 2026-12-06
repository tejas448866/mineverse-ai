interface ScoreGaugeProps {
  score: number;
  label?: string;
}

export function ScoreGauge({ score, label = "Compliance Alignment" }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const statusText =
    clamped >= 75
      ? "Low Discrepancy"
      : clamped >= 50
      ? "Needs Review"
      : "High Discrepancy";

  return (
    <div
      className="flex h-full flex-col items-center justify-center rounded-2xl border border-[#FFF0DC]/25 bg-[#52060C]/90 p-5 shadow-xl shadow-black/35"
      aria-label={`${label}: ${clamped} out of 100 (${statusText})`}
    >
      <div className="relative flex h-32 w-32 items-center justify-center">
        <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="rgba(255, 240, 220, 0.18)"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#FFF0DC"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-[#FFF0DC]">{clamped}</span>
          <span className="font-mono text-xs text-[#FFF0DC]/70">/ 100</span>
        </div>
      </div>

      <p className="mt-2 text-center text-xs font-medium uppercase tracking-wider text-[#FFF0DC]/75">
        {label}
      </p>
      <span
        className={`mt-2 rounded-full border px-3 py-0.5 text-xs font-semibold ${
          clamped >= 75
            ? "border-[#FFF0DC] bg-[#FFF0DC] text-[#790B13]"
            : "border-[#FFF0DC]/45 bg-[#790B13] text-[#FFF0DC]"
        }`}
      >
        {statusText}
      </span>
    </div>
  );
}
