"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ComponentType } from "react";

type NoticeVariant = "success" | "error" | "info";

type NoticeProps = {
  message: string | null;
  variant?: NoticeVariant;
  className?: string;
};

const styles: Record<NoticeVariant, { wrap: string; bar: string; text: string; icon: ComponentType<{ className?: string }> }> = {
  success: {
    wrap: "bg-emerald-50/90 dark:bg-emerald-950/40",
    bar: "bg-emerald-500",
    text: "text-emerald-800 dark:text-emerald-200",
    icon: CheckCircle2
  },
  error: {
    wrap: "bg-rose-50/95 dark:bg-rose-950/40",
    bar: "bg-rose-500",
    text: "text-rose-800 dark:text-rose-200",
    icon: AlertCircle
  },
  info: {
    wrap: "bg-cyan-50/95 dark:bg-cyan-950/40",
    bar: "bg-cyan-500",
    text: "text-cyan-800 dark:text-cyan-200",
    icon: Info
  }
};

export function Notice({ message, variant = "info", className }: NoticeProps) {
  const style = styles[variant];
  const Icon = style.icon;

  return (
    <AnimatePresence initial={false}>
      {message ? (
        <motion.div
          key={`${variant}:${message}`}
          role={variant === "error" ? "alert" : "status"}
          initial={{ opacity: 0, x: -10, y: 6 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: -10, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className={cn("relative overflow-hidden rounded-xl border border-border/70 px-3 py-2.5", style.wrap, className)}
        >
          <span className={cn("absolute inset-y-1 left-1 w-1 rounded-full", style.bar)} />
          <div className="ml-2 flex items-start gap-2">
            <Icon className={cn("mt-[1px] h-4 w-4 shrink-0", style.text)} />
            <p className={cn("text-sm font-medium leading-5", style.text)}>{message}</p>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
