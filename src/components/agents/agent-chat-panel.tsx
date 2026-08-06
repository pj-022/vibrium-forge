"use client";

import { Button } from "@/components/ui/button";
import {
  getAgentResponse,
  STAGE_AGENTS,
  STAGE_SUGGESTIONS,
  type ChatMessage,
} from "@/lib/agents/chat-responses";
import { useForgeStore } from "@/lib/store";
import { cn, streamText } from "@/lib/utils";
import { Bot, Loader2, Send, Sparkles, User } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface AgentChatPanelProps {
  stage: "prompt" | "process" | "brd" | "blueprint" | "preview";
  context?: {
    sectionTitle?: string;
    agentName?: string;
    screenName?: string;
  };
  className?: string;
  onAgentAction?: (action: string, payload?: string) => void;
}

export function AgentChatPanel({ stage, context, className, onAgentAction }: AgentChatPanelProps) {
  const { isRunning, addLog } = useForgeStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [responding, setResponding] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const agent = STAGE_AGENTS[stage];
  const suggestions = STAGE_SUGGESTIONS[stage] || [];

  useEffect(() => {
    setMessages([
      {
        id: "welcome",
        role: "agent",
        content: getWelcomeMessage(stage),
        timestamp: formatTime(new Date()),
      },
    ]);
  }, [stage]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, responding]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || responding) return;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text.trim(),
        timestamp: formatTime(new Date()),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setResponding(true);

      addLog({
        agent: agent.name,
        message: `Instruction: "${text.trim().slice(0, 80)}${text.length > 80 ? "…" : ""}"`,
        level: "info",
      });

      const responseId = crypto.randomUUID();
      const fullResponse = getAgentResponse(stage, text, context);

      setMessages((prev) => [
        ...prev,
        {
          id: responseId,
          role: "agent",
          content: "",
          timestamp: formatTime(new Date()),
          streaming: true,
        },
      ]);

      let accumulated = "";
      await streamText(fullResponse, (chunk) => {
        accumulated += chunk;
        setMessages((prev) =>
          prev.map((m) => (m.id === responseId ? { ...m, content: accumulated } : m)),
        );
      });

      setMessages((prev) =>
        prev.map((m) => (m.id === responseId ? { ...m, streaming: false } : m)),
      );

      addLog({ agent: agent.name, message: "Changes applied to artifact", level: "success" });
      onAgentAction?.("chat", text);
      setResponding(false);
    },
    [responding, stage, context, agent.name, addLog, onAgentAction],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <aside
      className={cn(
        "flex h-[min(720px,calc(100vh-7.5rem))] flex-col overflow-hidden rounded-2xl border border-border/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)] xl:sticky xl:top-24",
        className,
      )}
    >
      <div className="border-b border-border/70 bg-gradient-to-r from-primary/[0.06] via-white to-accent-brand/[0.06] px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent-brand shadow-sm">
            <Bot className="h-5 w-5 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-success" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{agent.name}</p>
            <p className="truncate text-xs text-muted-foreground">{agent.subtitle}</p>
          </div>
          {(responding || isRunning) && (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
          )}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Sparkles className="h-3 w-3 text-primary" />
          Describe changes in plain language — this is your editor
        </p>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex gap-2.5 fade-in", msg.role === "user" && "flex-row-reverse")}
          >
            <div
              className={cn(
                "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                msg.role === "user" ? "bg-secondary" : "bg-primary/10",
              )}
            >
              {msg.role === "user" ? (
                <User className="h-3.5 w-3.5 text-muted-foreground" />
              ) : (
                <Bot className="h-3.5 w-3.5 text-primary" />
              )}
            </div>
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                msg.role === "user"
                  ? "rounded-tr-md bg-primary text-primary-foreground"
                  : "rounded-tl-md bg-muted/70 text-foreground",
              )}
            >
              <MessageContent content={msg.content} />
              {msg.streaming && (
                <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-primary/50 align-middle" />
              )}
            </div>
          </div>
        ))}
      </div>

      {suggestions.length > 0 && !responding && (
        <div className="flex flex-wrap gap-1.5 border-t border-border/50 px-4 py-3">
          {suggestions.slice(0, 3).map((s) => (
            <button
              key={s.label}
              onClick={() => sendMessage(s.prompt)}
              className="rounded-full border border-border/80 bg-background px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      <div className="border-t border-border/70 bg-muted/20 p-3">
        <div className="flex items-end gap-2 rounded-2xl border border-border/80 bg-white p-2 shadow-sm focus-within:border-primary/30 focus-within:ring-2 focus-within:ring-primary/10">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask ${agent.name}…`}
            rows={2}
            className="max-h-28 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground/60"
          />
          <Button
            size="icon"
            variant="gradient"
            className="h-9 w-9 shrink-0 rounded-xl"
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || responding}
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </aside>
  );
}

function MessageContent({ content }: { content: string }) {
  const parts = content.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span className="whitespace-pre-wrap">
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </span>
  );
}

function getWelcomeMessage(stage: string): string {
  switch (stage) {
    case "prompt":
      return "Describe the process you want to transform with Agentic AI — who does what, which systems you use, where decisions happen, and what success looks like. I'll design AI agent workflows as a full process flow with swim lanes.";
    case "process":
    case "intake":
      return "Your process flow is ready. Ask me to add steps, rename lanes, explain decisions, or detail integrations — I'll update the model instantly.";
    case "brd":
      return "Your BRD is ready. Ask me to expand a section, add requirements, change tone, or regenerate anything in plain language.";
    case "blueprint":
      return "Your automation architecture is ready. Ask me to detail an agent or screen, add integrations, or adjust the workflow.";
    case "preview":
      return "Your app preview is live. Tell me which pages, widgets, or data to add, remove, or change.";
    default:
      return "How can I help you refine this?";
  }
}

function formatTime(d: Date) {
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}
