// ─── Agent Personas ───────────────────────────────────────────────────────────
export type AgentPersona =
  | "Investor"
  | "Stakeholder"
  | "Risk Auditor"
  | "Growth Mentor"
  | "Market Analyst";

// ─── Message / Event Log ──────────────────────────────────────────────────────
export interface Message {
  id: string;
  sender: AgentPersona | "User" | "System";
  content: string;
  timestamp: number;
}

// ─── Scores ───────────────────────────────────────────────────────────────────
export interface Scores {
  market: number;         // market opportunity score
  pmf: number;            // product-market fit
  risk: number;           // risk factor (higher = riskier)
  investability: number;  // overall investability
}

// ─── Agent Feedback ───────────────────────────────────────────────────────────
export interface AgentFeedback {
  persona: AgentPersona;
  feedback: string;
}

// ─── Full Evaluation Response (matches API schema) ────────────────────────────
export interface EvaluationResult {
  feedbacks: AgentFeedback[];
  scores: Scores;
  boardConsensus: string;
  finalVerdict: "Fund" | "Pivot" | "Reject";
}

// ─── Startup Idea ─────────────────────────────────────────────────────────────
export interface StartupIdea {
  name: string;
  problem: string;
  solution: string;
  market: string;
  businessModel: string;
}

// ─── Evaluation Mode ──────────────────────────────────────────────────────────
export type EvaluationMode = "standard" | "kill_my_startup";
