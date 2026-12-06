import { useState } from "react";
import { Bot, Loader2, Send, Sparkles } from "lucide-react";
import { askMineverse } from "../lib/api";
import type { SiteInfo } from "../types";

interface AskMineverseProps {
  site: SiteInfo;
  userEmail: string;
  onToast: (type: "success" | "error" | "info", text: string) => void;
}

interface ChatTurn {
  id: number;
  question: string;
  answer: string;
  mode: string;
}

const DEFAULT_PROMPTS = [
  "Which mining location needs attention?",
  "Why was this location flagged?",
  "Is there encroachment outside the legal boundary?",
  "What nearby communities or water bodies are affected?",
];

export function AskMineverse({ site, userEmail, onToast }: AskMineverseProps) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_PROMPTS);

  const submitQuestion = async (qText?: string) => {
    const query = (qText ?? question).trim();
    if (query.length < 2) {
      onToast("error", "Please enter an investigation question.");
      return;
    }

    setLoading(true);
    try {
      const res = await askMineverse({
        question: query,
        site_id: site.id,
        user_email: userEmail,
      });
      setTurns((prev) => [
        {
          id: Date.now(),
          question: query,
          answer: res.answer,
          mode: res.mode,
        },
        ...prev,
      ]);
      if (res.suggested_questions?.length) {
        setSuggestions(res.suggested_questions);
      }
      if (!qText) setQuestion("");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Assistant query failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#FFF0DC]/20 bg-[#52060C]/90 p-5 shadow-xl shadow-black/35">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#FFF0DC]">
            <Bot className="h-4 w-4 text-[#FFF0DC]" aria-hidden="true" />
            Ask MINEVERSE — AI Investigation Assistant
          </h3>
          <p className="mt-1 text-xs text-[#FFF0DC]/75">
            Ask plain-English questions grounded in Sentinel-1/2 metrics, legal boundary checks,
            and analyzed inspection PDFs for <strong className="text-[#FFF0DC]">{site.name}</strong>.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#FFF0DC]/35 bg-[#790B13] px-3 py-1 font-mono text-[11px] text-[#FFF0DC]">
          <Sparkles className="h-3 w-3 text-[#FFF0DC]" aria-hidden="true" />
          Live Investigation Q&amp;A
        </span>
      </div>

      {/* Quick question chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            disabled={loading}
            onClick={() => void submitQuestion(s)}
            className="rounded-full border border-[#FFF0DC]/25 bg-[#790B13]/70 px-3 py-1.5 text-xs text-[#FFF0DC] transition hover:bg-[#FFF0DC] hover:text-[#790B13]"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion();
        }}
        className="mt-4 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask e.g. 'Why was Korba East flagged?' or 'What should inspectors check next?'"
          className="flex-1 rounded-xl border border-[#FFF0DC]/25 bg-[#3D0409] px-4 py-2.5 text-sm text-[#FFF0DC] placeholder-[#FFF0DC]/50 focus:border-[#FFF0DC] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-[#FFF0DC] bg-[#FFF0DC] px-6 py-2.5 text-sm font-semibold text-[#790B13] transition hover:bg-[#FFF0DC]/90 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Thinking...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              Ask AI
            </>
          )}
        </button>
      </form>

      {/* Answer feed */}
      {turns.length > 0 && (
        <div className="mt-5 space-y-3">
          {turns.map((t) => (
            <article
              key={t.id}
              className="rounded-xl border border-[#FFF0DC]/20 bg-[#790B13]/75 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#FFF0DC]">Q: {t.question}</p>
                <span className="rounded-full border border-[#FFF0DC]/30 bg-[#52060C] px-2 py-0.5 font-mono text-[10px] text-[#FFF0DC]">
                  {t.mode}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#FFF0DC]/90">
                {t.answer}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
