"use client";

import { useState, useCallback } from "react";
import { AgentFeed } from "@/components/dashboard/AgentFeed";
import { PitchWorkspace } from "@/components/dashboard/PitchWorkspace";
import { ScoringSidebar } from "@/components/dashboard/ScoringSidebar";
import { Message, Scores, StartupIdea, EvaluationMode, EvaluationResult } from "@/types";
import { evaluateStartup } from "@/lib/evaluateClient";
import { jsPDF } from "jspdf";
import { Download, PlayCircle, Terminal, Skull, Loader2 } from "lucide-react";

const VERDICT_COLORS: Record<string, string> = {
  Fund:   "text-green-400",
  Pivot:  "text-yellow-400",
  Reject: "text-destructive",
};

const DEFAULT_IDEA: StartupIdea = {
  name: "EcoCharge",
  problem: "Urban dwellers lack access to fast, modular EV charging infrastructure.",
  solution: "Battery-swapping stations powered by community solar microgrids.",
  market: "Global urban EV owners — estimated $40B market by 2030.",
  businessModel: "Subscription-based swapping + peak-hour energy resale to grid.",
};

const DEFAULT_SCORES: Scores = {
  market: 72,
  pmf: 58,
  risk: 48,
  investability: 65,
};

export default function BoardroomPage() {
  const [idea, setIdea] = useState<StartupIdea>(DEFAULT_IDEA);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "boot",
      sender: "System",
      content: "Startup Jury AI initialized. Submit your pitch to begin the evaluation sequence.",
      timestamp: Date.now(),
    },
  ]);
  const [scores, setScores] = useState<Scores>(DEFAULT_SCORES);
  const [verdict, setVerdict] = useState<EvaluationResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showVerdict, setShowVerdict] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultSource, setResultSource] = useState<"live" | "cache" | "demo" | "fallback" | null>(null);

  // ── Core evaluation call ──────────────────────────────────────────────────
  const runEvaluation = useCallback(
    async (currentIdea: StartupIdea, mode: EvaluationMode) => {
      setIsAnalyzing(true);
      setError(null);

      // Add "thinking" system message
      const thinkingMsg: Message = {
        id: `thinking-${Date.now()}`,
        sender: "System",
        content:
          mode === "kill_my_startup"
            ? "⚠ KILL MODE: Board convening adversarial review..."
            : "Board convening... Initiating evaluation sequence.",
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, thinkingMsg]);

      try {
        const result = await evaluateStartup(currentIdea, mode);
        const source = (result as any)._source ?? "live";
        setResultSource(source);

        // Map agent feedbacks → event log messages
        const agentMessages: Message[] = result.feedbacks.map((fb, i) => ({
          id: `fb-${Date.now()}-${i}`,
          sender: fb.persona,
          content: fb.feedback,
          timestamp: Date.now() + i * 50, // stagger timestamps for ordering
        }));

        // Add consensus summary
        const consensusMsg: Message = {
          id: `consensus-${Date.now()}`,
          sender: "System",
          content: `BOARD CONSENSUS: ${result.boardConsensus}`,
          timestamp: Date.now() + 999,
        };

        setMessages((prev) => [
          ...prev.filter((m) => m.id !== thinkingMsg.id),
          ...agentMessages,
          consensusMsg,
        ]);

        // Update scores from API response
        setScores(result.scores);
        setVerdict(result);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Evaluation failed.";
        setError(msg);
        setResultSource(null);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== thinkingMsg.id),
          {
            id: `err-${Date.now()}`,
            sender: "System",
            content: `ERROR: ${msg}`,
            timestamp: Date.now(),
          },
        ]);
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  // ── Field update — local state only, no API call ────────────────────────
  const handleUpdate = (field: keyof StartupIdea, value: string) => {
    setIdea((prev) => ({ ...prev, [field]: value }));
  };

  // ── Kill My Startup mode ──────────────────────────────────────────────────
  const handleKillStartup = () => {
    if (isAnalyzing) return;
    runEvaluation(idea, "kill_my_startup");
  };

  // ── Manual "run" button ───────────────────────────────────────────────────
  const handleRunEvaluation = () => {
    if (isAnalyzing) return;
    runEvaluation(idea, "standard");
  };

  // ── PDF export ────────────────────────────────────────────────────────────
  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text("Startup Jury AI — Due Diligence Report", 20, 20);
    doc.setFontSize(14);
    doc.text(`Startup: ${idea.name}`, 20, 38);
    doc.setFontSize(11);
    doc.text(`Market Score:    ${scores.market}/100`, 20, 54);
    doc.text(`PMF Score:       ${scores.pmf}/100`, 20, 64);
    doc.text(`Risk Factor:     ${scores.risk}/100`, 20, 74);
    doc.text(`Investability:   ${scores.investability}/100`, 20, 84);
    doc.setFontSize(13);
    doc.text(`Final Verdict:   ${verdict?.finalVerdict ?? "PENDING"}`, 20, 100);
    if (verdict?.boardConsensus) {
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(verdict.boardConsensus, 170);
      doc.text(lines, 20, 116);
    }
    doc.save(`${idea.name.replace(/\s+/g, "-")}-jury-report.pdf`);
  };

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden font-sans">
      {/* ── Header ── */}
      <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-background z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Terminal size={18} className="text-primary" />
          <h1 className="text-sm font-mono font-bold tracking-widest uppercase">
            System <span className="text-primary">/ Boardroom</span>
          </h1>
          {isAnalyzing && (
            <span className="flex items-center gap-1.5 text-[10px] font-mono text-primary uppercase tracking-widest animate-pulse">
              <Loader2 size={10} className="animate-spin" />
              Processing
            </span>
          )}
          {!isAnalyzing && resultSource && (
            <span className={`text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 border ${
              resultSource === "live"     ? "border-green-700 text-green-500" :
              resultSource === "cache"    ? "border-yellow-700 text-yellow-500" :
              resultSource === "demo"     ? "border-purple-700 text-purple-400" :
              "border-red-700 text-red-400"
            }`}>
              {resultSource === "live" ? "● Live" : resultSource === "cache" ? "◈ Cached" : resultSource === "demo" ? "◎ Demo" : "⚠ Fallback"}
            </span>
          )}
          {error && (
            <span className="text-[10px] font-mono text-destructive uppercase tracking-widest">
              ⚠ {error}
            </span>
          )}
        </div>

        <div className="flex gap-3 font-mono">
          <button
            onClick={handleRunEvaluation}
            disabled={isAnalyzing}
            className="px-4 py-2 bg-primary text-primary-foreground border border-primary text-xs font-bold uppercase hover:bg-white hover:text-black transition-colors flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <PlayCircle size={12} />
            )}
            {isAnalyzing ? "Evaluating..." : "Run Evaluation"}
          </button>

          <button
            onClick={handleKillStartup}
            disabled={isAnalyzing}
            className="px-4 py-2 bg-transparent hover:bg-destructive text-destructive hover:text-white border border-destructive text-xs font-bold uppercase transition-colors flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Skull size={12} />
            Kill Mode
          </button>

          <button
            onClick={exportPDF}
            className="px-4 py-2 bg-transparent border border-border text-foreground text-xs font-bold uppercase hover:border-primary transition-colors flex items-center gap-2"
          >
            <Download size={12} />
            Export PDF
          </button>

          {verdict && (
            <button
              onClick={() => setShowVerdict(true)}
              className="px-4 py-2 bg-transparent border border-border text-foreground text-xs font-bold uppercase hover:border-primary transition-colors"
            >
              View Verdict
            </button>
          )}
        </div>
      </header>

      {/* ── Main layout ── */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left: Event Log */}
        <aside className="w-80 border-r border-border bg-secondary/20 overflow-hidden">
          <AgentFeed messages={messages} />
        </aside>

        {/* Center: Pitch workspace */}
        <section className="flex-1 overflow-hidden relative bg-background">
          <PitchWorkspace
            idea={idea}
            onUpdate={handleUpdate}
            onKillStartup={handleKillStartup}
            isAnalyzing={isAnalyzing}
          />

          {/* ── Verdict overlay ── */}
          {showVerdict && verdict && (
            <div className="absolute inset-0 z-50 bg-background/97 flex items-center justify-center p-8">
              <div className="max-w-2xl w-full p-12 border-2 border-primary bg-background text-center">
                <div className="text-[10px] font-mono text-primary uppercase tracking-widest mb-6 border-b border-primary/30 pb-3">
                  Evaluation Complete — {new Date().toLocaleTimeString()}
                </div>

                <h2 className="text-3xl font-sans font-black mb-4 tracking-tighter uppercase">
                  Board Verdict
                </h2>

                <div
                  className={`text-6xl font-sans font-black mb-8 border border-current py-4 ${VERDICT_COLORS[verdict.finalVerdict]}`}
                >
                  {verdict.finalVerdict.toUpperCase()}
                </div>

                <p className="text-muted-foreground mb-4 text-sm font-mono leading-relaxed text-left border-l-2 border-border pl-4">
                  {verdict.boardConsensus}
                </p>

                <div className="grid grid-cols-4 gap-3 mb-8 font-mono text-center">
                  {[
                    { label: "Market", val: verdict.scores.market },
                    { label: "PMF", val: verdict.scores.pmf },
                    { label: "Risk", val: verdict.scores.risk },
                    { label: "Invest.", val: verdict.scores.investability },
                  ].map((s) => (
                    <div key={s.label} className="border border-border p-3">
                      <div className="text-[10px] uppercase text-muted-foreground mb-1">{s.label}</div>
                      <div className="text-xl font-black text-foreground">{s.val}</div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-4 justify-center font-mono">
                  <button
                    onClick={() => setShowVerdict(false)}
                    className="px-8 py-4 bg-primary text-primary-foreground font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
                  >
                    [ Acknowledge ]
                  </button>
                  <button
                    onClick={exportPDF}
                    className="px-8 py-4 border border-border font-bold uppercase tracking-widest hover:border-primary transition-colors flex items-center gap-2"
                  >
                    <Download size={14} /> Export PDF
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right: Scoring telemetry */}
        <aside className="w-80 border-l border-border bg-secondary/20 overflow-hidden">
          <ScoringSidebar scores={scores} verdict={verdict?.finalVerdict ?? null} />
        </aside>
      </main>
    </div>
  );
}
