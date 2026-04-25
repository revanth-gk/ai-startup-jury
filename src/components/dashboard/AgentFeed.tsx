"use client";

import { useEffect, useRef } from "react";
import { Message, AgentPersona } from "@/types";
import { cn } from "@/lib/utils";
import {
  User,
  Briefcase,
  Users,
  ShieldAlert,
  TrendingUp,
  BarChart2,
  Terminal,
} from "lucide-react";

type Sender = AgentPersona | "User" | "System";

const PERSONA_CONFIG: Record<Sender, { icon: any; text: string; border: string }> = {
  Investor:         { icon: Briefcase,   text: "text-primary",         border: "border-primary" },
  Stakeholder:      { icon: Users,       text: "text-purple-400",      border: "border-purple-400" },
  "Risk Auditor":   { icon: ShieldAlert, text: "text-destructive",     border: "border-destructive" },
  "Growth Mentor":  { icon: TrendingUp,  text: "text-green-400",       border: "border-green-400" },
  "Market Analyst": { icon: BarChart2,   text: "text-yellow-400",      border: "border-yellow-400" },
  User:             { icon: User,        text: "text-muted-foreground", border: "border-border" },
  System:           { icon: Terminal,    text: "text-muted-foreground", border: "border-border/50" },
};

interface AgentFeedProps {
  messages: Message[];
}

export function AgentFeed({ messages }: AgentFeedProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Fixed header */}
      <div className="border-b border-border px-6 py-3 shrink-0">
        <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground">
          Event Log
        </h2>
      </div>

      {/* Scrollable feed */}
      <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-5 font-mono">
        {messages.map((msg) => {
          const sender = msg.sender as Sender;
          const cfg = PERSONA_CONFIG[sender] ?? PERSONA_CONFIG.System;
          const Icon = cfg.icon;

          // System messages get a dimmer treatment
          const isSystem = sender === "System";

          return (
            <div
              key={msg.id}
              className={cn(
                "border-l-2 pl-4 py-1",
                cfg.border,
                isSystem && "opacity-60"
              )}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <Icon size={12} className={cfg.text} />
                <span
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-widest",
                    cfg.text
                  )}
                >
                  {msg.sender}
                </span>
                <span suppressHydrationWarning className="text-[10px] text-muted-foreground/40 ml-auto tabular-nums">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour12: false,
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
              </div>
              <p className="text-xs text-foreground/80 leading-relaxed">
                {msg.content}
              </p>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
