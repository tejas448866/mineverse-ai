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
        const styles =
          t.type === "error"
            ? "border-[#C93B52]/70 bg-[#220B12] text-[#F5EFE6]"
            : t.type === "success"
            ? "border-[#F5EFE6]/55 bg-[#220B12] text-[#F5EFE6]"
            : "border-[#C93B52]/40 bg-[#220B12] text-[#F5EFE6]";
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
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur ${styles}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#F5EFE6]" aria-hidden="true" />
            <span className="flex-1">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[#CBBBAE] hover:bg-[#F5EFE6]/10 hover:text-[#F5EFE6]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
