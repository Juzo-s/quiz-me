"use client";

import * as React from "react";
import { Tooltip as T } from "radix-ui";
import { cn } from "@/lib/utils";

export const TooltipProvider = T.Provider;

export function Tooltip({
  content,
  children,
  side = "right",
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: React.ComponentProps<typeof T.Content>["side"];
}) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={8}
          className={cn(
            "z-50 rounded-md border border-border bg-surface px-2 py-1 text-xs text-fg shadow-card animate-fade-in",
          )}
        >
          {content}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
