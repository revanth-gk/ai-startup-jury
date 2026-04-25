"use client";

import { Scores } from "@/types";
import { cn } from "@/lib/utils";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from "recharts";

interface ScoringSidebarProps {
  scores: Scores;
  verdict: "Fund" | "Pivot" | "Reject" | null;
}

const VERDICT_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  Fund:   { bg: "bg-green-400/10 border-green-400", text: "text-green-400",     label: "FUND" },
  Pivot:  { bg: "bg-yellow-400/10 border-yellow-400", text: "text-yellow-400", label: "PIVOT" },
  Reject: { bg: "bg-destructive/10 border-destructive", text: "text-destructive", label: "REJECT" },
};

export function ScoringSidebar({ scores, verdict }: ScoringSidebarProps) {
  const radarData = [
    { subject: "Market",  A: scores.market,                   fullMark: 100 },
    { subject: "PMF",     A: scores.pmf,                      fullMark: 100 },
    { subject: "Safety",  A: Math.max(0, 100 - scores.risk),  fullMark: 100 },
    { subject: "Invest.", A: scores.investability,            fullMark: 100 },
  ];

  const vs = verdict ? VERDICT_STYLE[verdict] : null;

  return (
    <div className="flex flex-col gap-6 p-6 h-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-border pb-2">
        <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-primary">
          Live Telemetry
        </h2>
      </div>

      {/* Radar chart */}
      <div className="w-full aspect-square min-h-[220px] border border-border bg-secondary/30 p-2">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
            <PolarGrid stroke="#333333" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fill: "#888888", fontSize: 10, fontFamily: "monospace" }}
            />
            <Radar
              name="Startup"
              dataKey="A"
              stroke="#0044ff"
              strokeWidth={2}
              fill="#0044ff"
              fillOpacity={0.2}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Metric bars */}
      <div className="flex flex-col gap-5">
        <MetricBar label="Market Opportunity" value={scores.market}      good />
        <MetricBar label="PMF Score"          value={scores.pmf}         good />
        <MetricBar label="Risk Factor"        value={scores.risk}        good={false} />
        <MetricBar label="Investability"      value={scores.investability} good />
      </div>

      {/* Verdict badge */}
      <div className="mt-auto">
        {vs ? (
          <div className={cn("p-4 border text-center", vs.bg)}>
            <div className="text-[10px] font-mono text-muted-foreground uppercase mb-1">
              Board Verdict
            </div>
            <div className={cn("text-3xl font-sans font-black tracking-tight", vs.text)}>
              {vs.label}
            </div>
          </div>
        ) : (
          <div className="p-4 border border-border bg-secondary text-center">
            <div className="text-[10px] font-mono text-muted-foreground uppercase mb-1">
              Board Verdict
            </div>
            <div className="text-xl font-mono text-muted-foreground">PENDING</div>
          </div>
        )}
      </div>
    </div>
  );
}

function MetricBar({
  label,
  value,
  good,
}: {
  label: string;
  value: number;
  good: boolean;
}) {
  // For risk (good=false), high value is bad → color flips to red
  const barColor = good
    ? value >= 65
      ? "bg-green-500"
      : value >= 40
      ? "bg-yellow-500"
      : "bg-destructive"
    : value >= 70
    ? "bg-destructive"
    : value >= 45
    ? "bg-yellow-500"
    : "bg-green-500";

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[10px] uppercase font-mono font-bold tracking-widest text-muted-foreground">
        <span>{label}</span>
        <span className="text-foreground">{Math.round(value)}</span>
      </div>
      <div className="h-1 w-full bg-border overflow-hidden">
        <div
          className={cn("h-full transition-all duration-1000 ease-out", barColor)}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
