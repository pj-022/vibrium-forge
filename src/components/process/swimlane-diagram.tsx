"use client";

import type { ProcessMap, ProcessStep } from "@/lib/domain/process-map";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

const LANE_H = 120;
const NODE_W = 152;
const NODE_H = 68;
const COL_GAP = 64;
const LABEL_W = 140;
const PAD_X = 32;
const PAD_Y = 16;

const TYPE_STYLES: Record<
  ProcessStep["type"],
  { fill: string; border: string; text: string; badge: string }
> = {
  start: {
    fill: "#ECFDF5",
    border: "#10B981",
    text: "#065F46",
    badge: "Start",
  },
  end: {
    fill: "#F1F5F9",
    border: "#64748B",
    text: "#334155",
    badge: "End",
  },
  task: {
    fill: "#EFF6FF",
    border: "#2B6DF6",
    text: "#1E40AF",
    badge: "Task",
  },
  decision: {
    fill: "#FFFBEB",
    border: "#F59E0B",
    text: "#92400E",
    badge: "Decision",
  },
  system: {
    fill: "#ECFEFF",
    border: "#00C4CC",
    text: "#0E7490",
    badge: "System",
  },
};

function stepCenter(index: number, laneIdx: number) {
  return {
    x: PAD_X + index * (NODE_W + COL_GAP) + NODE_W / 2,
    y: PAD_Y + laneIdx * LANE_H + LANE_H / 2,
  };
}

function connectorPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const startX = from.x + NODE_W / 2 - 2;
  const endX = to.x - NODE_W / 2 + 2;
  const dx = endX - startX;

  if (Math.abs(from.y - to.y) < 4) {
    return `M ${startX} ${from.y} L ${endX} ${to.y}`;
  }

  const midX = startX + dx * 0.5;
  return `M ${startX} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${endX} ${to.y}`;
}

export function SwimlaneDiagram({ processMap }: { processMap: ProcessMap }) {
  const { lanes, steps } = processMap;

  const laneIndex = useMemo(() => {
    const map = new Map<string, number>();
    lanes.forEach((lane, i) => map.set(lane.id, i));
    return map;
  }, [lanes]);

  const canvasWidth =
    PAD_X * 2 + Math.max(steps.length, 1) * (NODE_W + COL_GAP) - COL_GAP;
  const canvasHeight = PAD_Y * 2 + lanes.length * LANE_H;

  const positioned = useMemo(
    () =>
      steps.map((step, i) => {
        const li = laneIndex.get(step.lane) ?? 0;
        return { step, index: i, laneIdx: li, ...stepCenter(i, li) };
      }),
    [steps, laneIndex],
  );

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-gradient-to-r from-primary/[0.04] to-accent-brand/[0.04] px-4 py-3">
        <div>
          <p className="text-sm font-semibold">Process diagram</p>
          <p className="text-xs text-muted-foreground">
            Swim lanes with end-to-end workflow
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {(Object.keys(TYPE_STYLES) as ProcessStep["type"][]).map((type) => (
            <span
              key={type}
              className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm border"
                style={{
                  backgroundColor: TYPE_STYLES[type].fill,
                  borderColor: TYPE_STYLES[type].border,
                }}
              />
              {TYPE_STYLES[type].badge}
            </span>
          ))}
        </div>
      </div>

      <div className="flex bg-[#f8fafc]">
        {/* Fixed lane labels */}
        <div
          className="shrink-0 border-r border-slate-200 bg-white"
          style={{ width: LABEL_W }}
        >
          <div style={{ height: PAD_Y }} />
          {lanes.map((lane, i) => {
            const color = lane.color || "#2B6DF6";
            const count = steps.filter((s) => s.lane === lane.id).length;
            return (
              <div
                key={lane.id}
                className="flex flex-col justify-center border-b border-slate-200/80 px-3"
                style={{
                  height: LANE_H,
                  borderLeft: `3px solid ${color}`,
                  background:
                    i % 2 === 0
                      ? `linear-gradient(90deg, ${color}18, transparent)`
                      : `linear-gradient(90deg, ${color}10, transparent)`,
                }}
              >
                <p className="text-[12px] font-semibold leading-tight text-slate-800">
                  {lane.label}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {count} step{count === 1 ? "" : "s"}
                </p>
              </div>
            );
          })}
          <div style={{ height: PAD_Y }} />
        </div>

        {/* Scrollable flow canvas */}
        <div className="min-w-0 flex-1 overflow-x-auto">
          <div
            className="relative"
            style={{
              width: Math.max(canvasWidth, 560),
              height: canvasHeight,
            }}
          >
            {lanes.map((lane, i) => (
              <div
                key={lane.id}
                className="absolute inset-x-0 border-b border-slate-200/70"
                style={{
                  top: PAD_Y + i * LANE_H,
                  height: LANE_H,
                  background:
                    i % 2 === 0
                      ? "rgba(255,255,255,0.55)"
                      : "rgba(241,245,249,0.55)",
                }}
              />
            ))}

            <svg
              className="pointer-events-none absolute inset-0 z-10"
              width={Math.max(canvasWidth, 560)}
              height={canvasHeight}
            >
              <defs>
                <marker
                  id="swim-arrow"
                  markerWidth="8"
                  markerHeight="8"
                  refX="6"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L6,3 L0,6 Z" fill="#94A3B8" />
                </marker>
              </defs>
              {positioned.slice(0, -1).map((from, i) => {
                const to = positioned[i + 1];
                return (
                  <path
                    key={`${from.step.id}-${to.step.id}`}
                    d={connectorPath(from, to)}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth={2}
                    strokeDasharray={
                      from.step.type === "decision" ? "5 4" : undefined
                    }
                    markerEnd="url(#swim-arrow)"
                  />
                );
              })}
            </svg>

            {positioned.map(({ step, index, x, y }) => {
              const style = TYPE_STYLES[step.type];
              return (
                <div
                  key={step.id}
                  className="absolute z-20"
                  style={{
                    left: x - NODE_W / 2,
                    top: y - NODE_H / 2,
                    width: NODE_W,
                    height: NODE_H,
                  }}
                  title={step.description || step.label}
                >
                  <div
                    className={cn(
                      "flex h-full w-full flex-col justify-center rounded-xl px-2.5 py-1.5 transition-shadow hover:shadow-md",
                      step.type === "decision" && "ring-1 ring-warning/30",
                    )}
                    style={{
                      backgroundColor: style.fill,
                      border: `1.5px solid ${style.border}`,
                      boxShadow: `0 4px 14px ${style.border}20`,
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                        style={{ backgroundColor: style.border }}
                      >
                        {index + 1}
                      </span>
                      <span
                        className="truncate text-[9px] font-semibold uppercase tracking-wide"
                        style={{ color: style.border }}
                      >
                        {style.badge}
                      </span>
                    </div>
                    <p
                      className="mt-1 line-clamp-2 text-[11px] font-semibold leading-snug"
                      style={{ color: style.text }}
                    >
                      {step.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-border/70 bg-white px-4 py-2 text-[11px] text-muted-foreground">
        Scroll right to follow the full flow · dashed connectors leave decision gates
      </div>
    </div>
  );
}
