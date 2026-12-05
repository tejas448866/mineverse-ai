import { useState } from "react";
import { Bot, Loader2, Send, Sparkles } from "lucide-react";
import { askMineverse } from "../lib/api";
import type { SiteInfo } from "../types";
import SpecularButton from "./reactbits/SpecularButton";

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
    <div className="rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-5 shadow-lg shadow-black/45">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#F5EFE6]">
            <Bot className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
            Ask MINEVERSE — AI Investigation Assistant
          </h3>
          <p className="mt-1 text-xs text-[#CBBBAE]">
            Ask plain-English questions grounded in Sentinel-1/2 metrics, legal boundary checks,
            and analyzed inspection PDFs for <strong className="text-[#F5EFE6]">{site.name}</strong>.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#F5EFE6]/25 bg-[#9E1B32]/25 px-3 py-1 font-mono text-[11px] text-[#F5EFE6]">
          <Sparkles className="h-3 w-3 text-[#C93B52]" aria-hidden="true" />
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
            className="rounded-full border border-[#F5EFE6]/18 bg-[#16070B]/85 px-3 py-1.5 text-xs text-[#F5EFE6]/90 transition hover:border-[#C93B52] hover:bg-[#9E1B32]/20"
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
          className="flex-1 rounded-xl border border-[#F5EFE6]/20 bg-[#16070B] px-4 py-2.5 text-sm text-[#F5EFE6] placeholder-[#CBBBAE]/55 focus:border-[#C93B52] focus:outline-none"
        />
        <SpecularButton
          type="submit"
          size="md"
          radius={12}
          tint="#9E1B32"
          tintOpacity={0.38}
          textColor="#F5EFE6"
          lineColor="#F5EFE6"
          baseColor="#5C1324"
          disabled={loading}
          className="font-semibold"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#F5EFE6]" aria-hidden="true" />
              Investigating...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 text-[#F5EFE6]" aria-hidden="true" />
              Ask MINEVERSE
            </>
          )}
        </SpecularButton>
      </form>

      {/* Conversation responses */}
      {turns.length > 0 && (
        <div className="mt-5 space-y-3">
          {turns.map((t) => (
            <article
              key={t.id}
              className="rounded-xl border border-[#F5EFE6]/14 bg-[#16070B]/85 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#C93B52]">Q: {t.question}</p>
                <span className="font-mono text-[10px] text-[#CBBBAE]">{t.mode}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#F5EFE6]/95">
                {t.answer.replace(/\*\*/g, "")}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
