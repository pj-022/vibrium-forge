"use client";

import { useForgeStore } from "@/lib/store";
import { useEffect } from "react";

const EVENTS = [
  "Agent task completed — draft generated",
  "Workflow node executed successfully",
  "New data synced from integration",
  "Human approval received",
  "Digital worker status updated",
  "Pipeline metrics refreshed",
];

export function Heartbeat() {
  const { addLog, setSyncTime, project } = useForgeStore();

  useEffect(() => {
    if (!project) return;

    const interval = setInterval(() => {
      const event = EVENTS[Math.floor(Math.random() * EVENTS.length)];
      addLog({
        agent: "System",
        message: event,
        level: "info",
      });
      setSyncTime(
        new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      );
    }, 35000 + Math.random() * 15000);

    return () => clearInterval(interval);
  }, [project, addLog, setSyncTime]);

  return null;
}
