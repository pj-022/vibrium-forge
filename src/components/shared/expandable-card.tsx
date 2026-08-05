"use client";

import { cn } from "@/lib/utils";
import { ChevronDown, ChevronRight } from "lucide-react";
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
        "rounded-xl border border-border bg-card transition-all hover:border-primary/20 hover:shadow-sm",
        open && "border-primary/30 shadow-md ring-1 ring-primary/5",
        className,
      )}
    >
      <button
        type="button"
        className="flex w-full items-center gap-3 p-4 text-left"
        onClick={() => {
          setOpen(!open);
          onClick?.();
        }}
      >
        {icon && <div className="shrink-0">{icon}</div>}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-medium text-sm truncate">{title}</p>
            {badge && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary shrink-0">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5 truncate">{subtitle}</p>}
        </div>
        {open ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <div className="border-t border-border px-4 pb-4 pt-2 fade-in">{children}</div>
      )}
    </div>
  );
}

interface DetailRowProps {
  label: string;
  value: React.ReactNode;
}

export function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="flex gap-3 py-1.5 text-xs">
      <span className="text-muted-foreground shrink-0 w-28">{label}</span>
      <span className="text-foreground flex-1">{value}</span>
    </div>
  );
}

interface TagListProps {
  items: string[];
  color?: "primary" | "muted" | "success";
}

export function TagList({ items, color = "muted" }: TagListProps) {
  const colors = {
    primary: "bg-primary/10 text-primary",
    muted: "bg-muted text-muted-foreground",
    success: "bg-success/10 text-success",
  };
  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {items.map((item) => (
        <span key={item} className={cn("rounded px-1.5 py-0.5 text-[10px]", colors[color])}>
          {item}
        </span>
      ))}
    </div>
  );
}
