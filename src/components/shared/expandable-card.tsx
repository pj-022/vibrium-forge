"use client";

import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

interface ExpandableCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function ExpandableCard({
  title,
  subtitle,
  badge,
  icon,
  defaultOpen = false,
  children,
  onClick,
  className,
}: ExpandableCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className={cn(
        "surface-card overflow-hidden transition-all duration-200",
        open && "ring-1 ring-primary/15 shadow-[0_8px_28px_rgba(43,109,246,0.08)]",
        className,
      )}
    >
      <button
        type="button"
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/30"
        onClick={() => {
          setOpen(!open);
          onClick?.();
        }}
      >
        {icon && <div className="shrink-0">{icon}</div>}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold">{title}</p>
            {badge && (
              <span className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] font-medium capitalize text-primary">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180 text-primary",
          )}
        />
      </button>
      {open && (
        <div className="fade-in border-t border-border/70 bg-muted/15 px-4 py-4">
          {children}
        </div>
      )}
    </div>
  );
}

export function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-3 border-b border-border/40 py-2 last:border-0">
      <span className="w-28 shrink-0 text-xs text-muted-foreground">{label}</span>
      <div className="min-w-0 flex-1 text-xs text-foreground">{value}</div>
    </div>
  );
}

export function TagList({
  items,
  color = "muted",
}: {
  items: string[];
  color?: "primary" | "muted" | "success";
}) {
  const colors = {
    primary: "bg-primary/8 text-primary",
    muted: "bg-secondary text-muted-foreground",
    success: "bg-success/10 text-success",
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span
          key={item}
          className={cn("rounded-md px-2 py-0.5 text-[11px] font-medium", colors[color])}
        >
          {item}
        </span>
      ))}
    </div>
  );
}
