import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium leading-none tracking-wide [&_svg]:size-3",
  {
    variants: {
      variant: {
        neutral: "bg-surface-hover text-muted",
        primary: "bg-primary-soft text-primary",
        success: "bg-success-soft text-success",
        error: "bg-error-soft text-error",
        legendary: "bg-legendary-soft text-legendary",
        outline: "border border-border text-muted",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
