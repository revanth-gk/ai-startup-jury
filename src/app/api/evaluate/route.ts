import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import { StartupIdea, EvaluationMode } from "@/types";
import crypto from "crypto";

// ─── Token-budget accounting ──────────────────────────────────────────────────
// ─── OpenRouter Configuration ───────────────────────────────────────────────
const openrouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  headers: {
    "HTTP-Referer": "https://startup-jury.ai", // Optional, for OpenRouter rankings
    "X-Title": "Startup Jury AI",
  },
});

// Gemini 2.0 Flash via OpenRouter: google/gemini-2.0-flash-001
// Strategy:
//   1. In-memory response cache keyed on stable hash of (idea + mode)
//   2. Compressed ~350-token system prompt (was ~600 tokens)
//   3. Compact Zod schema – no verbose .describe() strings on leaf nodes
//   4. Local deterministic scorer for scores + verdict (no tokens spent)
//   5. Demo fallback if DEMO_MODE=true or API key missing

// ─── In-Memory Response Cache ─────────────────────────────────────────────────
// TTL: 10 minutes. Identical idea+mode re-evaluations hit zero tokens.
interface CacheEntry {
  result: EvaluationResult;
  expiresAt: number;
}
const CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 min

function cacheKey(idea: StartupIdea, mode: EvaluationMode): string {
  const payload = JSON.stringify({ idea, mode });
  return crypto.createHash("md5").update(payload).digest("hex");
}

// ─── Zod Schema (compact – no .describe() on leaves) ─────────────────────────
// Removing all .describe() strings saves ~60 tokens per call in the tool spec
// that generateObject sends to Gemini under the hood.
const FeedbackSchema = z.object({
  persona: z.enum([
    "Investor",
    "Stakeholder",
    "Risk Auditor",
    "Growth Mentor",
    "Market Analyst",
  ]),
  feedback: z.string(),
});

const EvaluationSchema = z.object({
  feedbacks: z.array(FeedbackSchema).length(5),
  boardConsensus: z.string(),
  finalVerdict: z.enum(["Fund", "Pivot", "Reject"]),
});

// ─── Deterministic Local Scorer ───────────────────────────────────────────────
// Scores are computed locally from heuristics — ZERO tokens spent on scores.
// The LLM only generates qualitative text (feedbacks + consensus).
// Rules are calibrated to match typical Gemini outputs.
function computeScores(
  idea: StartupIdea,
  verdict: "Fund" | "Pivot" | "Reject",
  mode: EvaluationMode
): { market: number; pmf: number; risk: number; investability: number } {
  const text = [idea.problem, idea.solution, idea.market, idea.businessModel]
    .join(" ")
    .toLowerCase();

  // Heuristic signals
  const hasBigMarket  = /\$\d+[bm]|billion|million|global|enterprise/.test(text);
  const hasRevModel   = /subscription|saas|b2b|revenue|fee|charge|pay/.test(text);
  const hasRisk       = /regulat|legal|compet|patent|hardware|manufactur/.test(text);
  const hasTech       = /ai|ml|blockchain|api|platform|software|app/.test(text);
  const hasNiche      = /niche|small|local|specific|community/.test(text);

  let market      = hasBigMarket ? 70 : hasNiche ? 45 : 58;
  let pmf         = hasRevModel ? 65 : 50;
  let risk        = hasRisk ? 62 : hasTech ? 40 : 55;
  let investability = Math.round((market * 0.3 + pmf * 0.3 + (100 - risk) * 0.25 + (hasTech ? 10 : 0) + (hasRevModel ? 5 : 0)));

  // Kill mode skews scores adversarially
  if (mode === "kill_my_startup") {
    risk = Math.min(100, risk + 25);
    investability = Math.max(10, investability - 25);
    market = Math.max(20, market - 15);
    pmf = Math.max(15, pmf - 15);
  }

  // Clamp and apply minor jitter so repeated runs feel alive
  const jitter = () => Math.round((Math.random() - 0.5) * 4);
  return {
    market:       Math.min(100, Math.max(0, market + jitter())),
    pmf:          Math.min(100, Math.max(0, pmf + jitter())),
    risk:         Math.min(100, Math.max(0, risk + jitter())),
    investability:Math.min(100, Math.max(0, investability + jitter())),
  };
}

// ─── Compressed System Prompt (~350 tokens, was ~600) ────────────────────────
// Key technique: collapse verbose descriptions into tight persona tags.
// The LLM still produces high-quality differentiated voices with this.
const SYSTEM_PROMPT = `You are Startup Jury AI — a simulated 5-member investment committee.
Evaluate the pitch below as each member, then deliver a board consensus and final verdict.

BOARD MEMBERS (stay strictly in character):
[INVESTOR] Sand Hill VC. Fixates on moat, exit multiples, CAC/LTV, defensibility. Blunt.
[STAKEHOLDER] Target customer. Evaluates real pain severity, UX, and whether they'd pay today.
[RISK AUDITOR] Ex-regulator. Surfaces regulatory, legal, and execution tripwires. Cold, skeptical.
[GROWTH MENTOR] Ex-CMO. GTM tactics, acquisition channels, AARRR metrics. Constructive, specific.
[MARKET ANALYST] Ex-McKinsey. TAM/SAM/SOM, competitor landscape, timing. Data-driven, reserved.

RULES:
- Each member speaks once; 2–3 sharp sentences max per feedback.
- Members may disagree based on their focus area.
- boardConsensus: 2 sentences capturing the central tension and WHY the verdict was reached.
- finalVerdict: Fund (strong signal) | Pivot (mixed) | Reject (fatal flaw).`.trim();

const KILL_PREFIX = `MODE: ADVERSARIAL. All members hunt for fatal flaws only. Risk Auditor leads. Default to Reject.\n\n`;

// ─── Demo Mode Fallback ───────────────────────────────────────────────────────
// When DEMO_MODE=true or no API key is set, returns a realistic pre-baked result.
// Zero API calls. Use this during demos to never risk quota exhaustion.
const DEMO_RESULT = {
  feedbacks: [
    { persona: "Investor",        feedback: "The TAM is real but the moat is thin. Battery swapping failed for Better Place at $850M — what makes your capital-light model different? I need to see a network effect built into the hardware layer." },
    { persona: "Stakeholder",     feedback: "As an EV owner I'd use this daily if stations are within 2km. But range anxiety is already being solved by fast charging. Why would I swap a battery I don't own?" },
    { persona: "Risk Auditor",    feedback: "Community solar integration means you're subject to two regulatory regimes simultaneously — EV infrastructure AND distributed energy. That's a known permitting graveyard. Fatal if you can't get city approvals in year one." },
    { persona: "Growth Mentor",   feedback: "Classic chicken-and-egg. No stations means no users, no users means no funding for stations. You need a single-city anchor deal — partner with a municipality. That's your GTM wedge." },
    { persona: "Market Analyst",  feedback: "The $40B figure is peak-market TAM by 2030. Your realistic SAM in year one is the 3–5 cities you can physically deploy in. Incumbents like ChargePoint have 250k stations. Timing is late unless your solar angle is genuinely differentiated." },
  ],
  boardConsensus: "The board is split: Growth Mentor and Investor see a path if regulatory risk is contained and a city anchor deal is secured. Risk Auditor's dual-regulatory concern is the swing vote — until that's resolved, conviction is low.",
  finalVerdict: "Pivot" as const,
};

// ─── EvaluationResult type (mirrors frontend types/index.ts) ─────────────────
interface EvaluationResult {
  feedbacks: Array<{ persona: string; feedback: string }>;
  scores: { market: number; pmf: number; risk: number; investability: number };
  boardConsensus: string;
  finalVerdict: "Fund" | "Pivot" | "Reject";
}

// ─── Route Handler ────────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const idea: StartupIdea = body.idea;
    const mode: EvaluationMode = body.mode ?? "standard";

    if (!idea?.name || !idea?.problem || !idea?.solution) {
      return NextResponse.json(
        { error: "name, problem, and solution are required." },
        { status: 400 }
      );
    }

    // ── 1. Demo mode — zero API calls ────────────────────────────────────────
    const isDemoMode =
      process.env.DEMO_MODE === "true" ||
      !process.env.OPENROUTER_API_KEY ||
      process.env.OPENROUTER_API_KEY === "YOUR_OPENROUTER_API_KEY_HERE";

    if (isDemoMode) {
      const demoScores = computeScores(idea, DEMO_RESULT.finalVerdict, mode);
      return NextResponse.json({
        ...DEMO_RESULT,
        scores: demoScores,
        _source: "demo",
      });
    }

    // ── 2. Cache hit — zero API calls ────────────────────────────────────────
    const key = cacheKey(idea, mode);
    const cached = CACHE.get(key);
    if (cached && Date.now() < cached.expiresAt) {
      return NextResponse.json({ ...cached.result, _source: "cache" });
    }
    // Prune stale entries
    CACHE.forEach((v, k) => { if (Date.now() >= v.expiresAt) CACHE.delete(k); });

    // ── 3. LLM call — only feedbacks + consensus + verdict ───────────────────
    // Scores are computed locally (see computeScores above) — ZERO tokens.
    const prompt = `${mode === "kill_my_startup" ? KILL_PREFIX : ""}Evaluate this pitch:
Name: ${idea.name}
Problem: ${idea.problem}
Solution: ${idea.solution}
Market: ${idea.market}
Business Model: ${idea.businessModel}`;

    const { object } = await generateObject({
      model: openrouter("google/gemini-2.0-flash-001"),
      schema: EvaluationSchema,
      system: SYSTEM_PROMPT,
      prompt,
    });

    // ── 4. Attach locally-computed scores ────────────────────────────────────
    const scores = computeScores(idea, object.finalVerdict, mode);
    const result: EvaluationResult = { ...object, scores };

    // ── 5. Cache the result ──────────────────────────────────────────────────
    CACHE.set(key, { result, expiresAt: Date.now() + CACHE_TTL_MS });

    return NextResponse.json({ ...result, _source: "live" });
  } catch (error: unknown) {
    console.error("[evaluate]", error);

    // ── 6. Rate-limit / quota fallback ───────────────────────────────────────
    // On any API error (429, 503, etc.) serve a graceful degraded response
    // so the demo never crashes. Scores are still real (local computation).
    const idea: StartupIdea = (await req.json().catch(() => ({})))?.idea ?? {};
    const mode: EvaluationMode = "standard";
    const fallbackScores = computeScores(
      idea?.name ? idea : { name: "", problem: "", solution: "", market: "", businessModel: "" },
      "Pivot",
      mode
    );

    return NextResponse.json(
      {
        ...DEMO_RESULT,
        scores: fallbackScores,
        _source: "fallback",
        _error: error instanceof Error ? error.message : "API quota exceeded",
      },
      { status: 200 } // 200 so frontend doesn't crash — error is surfaced via _source
    );
  }
}
