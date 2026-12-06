import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[9999] flex max-w-sm flex-col gap-2"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((t) => {
        const Icon =
          t.type === "error"
            ? AlertCircle
            : t.type === "success"
            ? CheckCircle2
            : Info;

        return (
          <div
            key={t.id}
            role="status"
            aria-live="polite"
            className="flex items-start gap-2.5 rounded-xl border border-[#FFF0DC]/40 bg-[#4D060B]/95 px-4 py-3 text-sm text-[#FFF0DC] shadow-2xl backdrop-blur"
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#FFF0DC]" aria-hidden="true" />
            <span className="flex-1">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[#FFF0DC]/75 hover:bg-[#FFF0DC]/15 hover:text-[#FFF0DC]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
