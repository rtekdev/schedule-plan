import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "min-h-[90px] w-full rounded-xl border border-border bg-card/80 px-3 py-2 text-sm text-foreground shadow-sm placeholder:text-foreground/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
