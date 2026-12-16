"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface AdminConfirmModalProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function AdminConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  pendingLabel = "Processing...",
  cancelLabel = "Cancel",
  variant = "danger",
  isPending = false,
  onConfirm,
  onCancel,
}: AdminConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        onCancel();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isPending, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-espresso/60 backdrop-blur-[2px]"
        onClick={() => {
          if (!isPending) onCancel();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-[10px] border border-border bg-cream-light p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif text-xl text-foreground">{title}</h3>
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="rounded-full p-1 text-muted hover:bg-ivory hover:text-foreground transition-colors disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="text-xs leading-relaxed text-muted">{description}</div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="rounded-[5px] border border-border-strong bg-background px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate transition-colors disabled:opacity-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className={
              variant === "danger"
                ? "rounded-[5px] bg-[#8A2C2C] px-4 py-2 text-xs font-medium text-white hover:bg-[#702222] transition-colors disabled:opacity-50 cursor-pointer"
                : "rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50 cursor-pointer"
            }
          >
            {isPending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
