"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { toastEventName, type ToastPayload, type ToastVariant } from "@/lib/toast";
import type { ComponentType } from "react";

type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
  durationMs: number;
};

const defaultDuration = 3200;

const styles: Record<ToastVariant, { wrap: string; bar: string; text: string; icon: ComponentType<{ className?: string }> }> = {
  success: {
    wrap: "border-emerald-200/80 bg-emerald-50/95 dark:border-emerald-800/70 dark:bg-emerald-950/85",
    bar: "bg-emerald-500",
    text: "text-emerald-900 dark:text-emerald-100",
    icon: CheckCircle2
  },
  error: {
    wrap: "border-rose-200/80 bg-rose-50/95 dark:border-rose-800/70 dark:bg-rose-950/85",
    bar: "bg-rose-500",
    text: "text-rose-900 dark:text-rose-100",
    icon: AlertCircle
  },
  info: {
    wrap: "border-cyan-200/80 bg-cyan-50/95 dark:border-cyan-800/70 dark:bg-cyan-950/85",
    bar: "bg-cyan-500",
    text: "text-cyan-900 dark:text-cyan-100",
    icon: Info
  }
};

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<ToastPayload>).detail;
      if (!detail?.message) {
        return;
      }

      const id = Date.now() + Math.floor(Math.random() * 10000);
      const toast: ToastItem = {
        id,
        message: detail.message,
        variant: detail.variant ?? "info",
        durationMs: detail.durationMs ?? defaultDuration
      };

      setItems((current) => [...current, toast]);

      window.setTimeout(() => {
        setItems((current) => current.filter((item) => item.id !== id));
      }, toast.durationMs);
    };

    window.addEventListener(toastEventName, onToast as EventListener);
    return () => window.removeEventListener(toastEventName, onToast as EventListener);
  }, []);

  const visible = useMemo(() => items.slice(-4), [items]);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[80] w-[min(92vw,390px)] space-y-2">
      <AnimatePresence initial={false}>
        {visible.map((item) => {
          const style = styles[item.variant];
          const Icon = style.icon;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: 36, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 32, scale: 0.97 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className={`pointer-events-auto relative overflow-hidden rounded-xl border px-3 py-2.5 shadow-soft backdrop-blur-sm ${style.wrap}`}
            >
              <span className={`absolute inset-y-1 left-1 w-1 rounded-full ${style.bar}`} />
              <div className="ml-2 flex items-start gap-2.5">
                <Icon className={`mt-[1px] h-4 w-4 shrink-0 ${style.text}`} />
                <p className={`text-sm font-medium leading-5 ${style.text}`}>{item.message}</p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
