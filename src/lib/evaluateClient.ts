import { StartupIdea, EvaluationMode, EvaluationResult } from "@/types";

export async function evaluateStartup(
  idea: StartupIdea,
  mode: EvaluationMode
): Promise<EvaluationResult> {
  const res = await fetch("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idea, mode }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }

  return res.json() as Promise<EvaluationResult>;
}
