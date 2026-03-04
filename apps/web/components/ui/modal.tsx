"use client";

import { PropsWithChildren } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type ModalProps = PropsWithChildren<{
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  className?: string;
}>;

export function Modal({ open, title, description, onClose, className, children }: ModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm">
      <div className={cn("w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-soft", className)}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">{title}</h2>
            {description ? <p className="mt-1 text-sm text-foreground/70">{description}</p> : null}
          </div>
          <button
            type="button"
            aria-label="Zamknij modal"
            onClick={onClose}
            className="rounded-lg p-1 text-foreground/65 transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
