"use client";

import { Button } from "@/components/ui/button";
import { getAgentResponse, STAGE_AGENTS, STAGE_SUGGESTIONS, type ChatMessage } from "@/lib/agents/chat-responses";
import { useForgeStore } from "@/lib/store";
import { cn, streamText } from "@/lib/utils";
import { Bot, Loader2, Send, Sparkles, User } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface AgentChatPanelProps {
  stage: "intake" | "brd" | "blueprint" | "preview";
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
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const agent = STAGE_AGENTS[stage];
  const suggestions = STAGE_SUGGESTIONS[stage] || [];

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "agent",
          content: getWelcomeMessage(stage),
          timestamp: formatTime(new Date()),
        },
      ]);
    }
  }, [stage, messages.length]);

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

      addLog({ agent: agent.name, message: `Instruction: "${text.trim().slice(0, 80)}${text.length > 80 ? "…" : ""}"`, level: "info" });

      const responseId = crypto.randomUUID();
      const fullResponse = getAgentResponse(stage, text, context);

      setMessages((prev) => [
        ...prev,
        { id: responseId, role: "agent", content: "", timestamp: formatTime(new Date()), streaming: true },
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
    <div
      className={cn(
        "flex flex-col rounded-2xl border border-primary/20 bg-card shadow-lg ring-1 ring-primary/5 overflow-hidden",
        className,
      )}
    >
      {/* Header */}
      <div className="border-b border-border bg-gradient-to-r from-primary/5 to-accent-brand/5 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent-brand shadow-sm">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">{agent.name}</p>
            <p className="text-[11px] text-muted-foreground truncate">{agent.subtitle}</p>
          </div>
          {(responding || isRunning) && (
            <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
          )}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-primary" />
          Tell me what to change — conversation is the primary way to edit
        </p>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[280px] max-h-[420px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex gap-2.5 fade-in", msg.role === "user" ? "flex-row-reverse" : "")}
          >
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                msg.role === "user" ? "bg-muted" : "bg-primary/10",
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
                "rounded-xl px-3 py-2 text-xs leading-relaxed max-w-[85%]",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/60 text-foreground",
              )}
            >
              <MessageContent content={msg.content} />
              {msg.streaming && <span className="inline-block w-1.5 h-3.5 bg-primary/60 animate-pulse ml-0.5" />}
            </div>
          </div>
        ))}
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && !responding && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {suggestions.slice(0, 3).map((s) => (
            <button
              key={s.label}
              onClick={() => sendMessage(s.prompt)}
              className="rounded-full border border-border bg-background px-2.5 py-1 text-[10px] text-muted-foreground hover:border-primary/30 hover:text-primary transition-colors"
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="border-t border-border p-3 bg-muted/20">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask ${agent.name} to change anything…`}
            rows={2}
            className="flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground/60"
          />
          <Button
            size="icon"
            variant="gradient"
            className="shrink-0 h-9 w-9 rounded-xl"
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || responding}
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function MessageContent({ content }: { content: string }) {
  const parts = content.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span className="whitespace-pre-wrap">
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          part
        ),
      )}
    </span>
  );
}

function getWelcomeMessage(stage: string): string {
  switch (stage) {
    case "intake":
      return "I've read your process map. Tell me what to adjust — add steps, rename lanes, explain decision points, or detail integrations. I'll update the structured model instantly.";
    case "brd":
      return "Your BRD is ready for review. Ask me to expand sections, add requirements, change tone, or regenerate anything. Just describe what you want in plain language.";
    case "blueprint":
      return "I've designed your automation architecture. Ask me to detail any agent or screen, add integrations, or modify the workflow. Click cards to explore — or tell me here.";
    case "preview":
      return "Your application is live in preview. Tell me what pages, widgets, or data to add or change. Every instruction updates the generated app.";
    default:
      return "How can I help you refine this?";
  }
}

function formatTime(d: Date) {
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}
