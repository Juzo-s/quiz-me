import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-md border border-border bg-surface-sunken px-3 text-sm text-fg placeholder:text-subtle transition-colors focus-visible:border-primary focus-visible:outline-none",
        className,
      )}
      {...props}
    />
  );
}
