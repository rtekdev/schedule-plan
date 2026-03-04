import { cn } from "@/lib/utils";

export function Progress({ value, className }: { value: number; className?: string }) {
  const normalized = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800", className)}>
      <div
        className={cn(
          "h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-500",
          normalized > 100 ? "from-rose-500 to-rose-400" : ""
        )}
        style={{ width: `${normalized}%` }}
      />
    </div>
  );
}
