// Evidence validation (Amulya).
// Rule: every Confirmed or Unclear finding must quote text that actually exists
// in the original request. Unsupported findings are removed or downgraded,
// never silently confirmed.

import type {
  AIOutput,
  ConfirmedFinding,
  RemovedFinding,
  UnclearFinding,
  ValidationReport,
} from "@/types/aiOutput";
import { VAGUE_TERMS, cleanQuote, findVagueTerms, normalize } from "@/lib/text";

const MIN_EVIDENCE_LENGTH = 3;

/**
 * Check that a quotation exists in the source text.
 * Tolerates case, whitespace, curly quotes, surrounding quotes and trailing
 * punctuation. Quotes split with "..." must have every part present, in order.
 */
export function evidenceExists(evidence: string, source: string): boolean {
  if (typeof evidence !== "string") return false;
  const quote = normalize(cleanQuote(evidence));
  if (quote.length < MIN_EVIDENCE_LENGTH) return false;

  const src = normalize(source);
  if (src.includes(quote)) return true;

  // Elided quotation: "build a website ... with a contact form"
  const parts = quote
    .split(/\.{3}/)
    .map((p) => cleanQuote(p).trim())
    .filter(Boolean);
  if (parts.length > 1) {
    let from = 0;
    for (const part of parts) {
      if (part.length < MIN_EVIDENCE_LENGTH) return false;
      const idx = src.indexOf(part, from);
      if (idx === -1) return false;
      from = idx + part.length;
    }
    return true;
  }
  return false;
}

/** Coerce whatever the AI returned into the agreed shape (defensive). */
export function sanitizeAIOutput(raw: unknown): AIOutput {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);

  const confirmed: ConfirmedFinding[] = arr(obj.confirmed)
    .map((f) => f as Record<string, unknown>)
    .map((f) => ({ requirement: str(f?.requirement), evidence: str(f?.evidence) }))
    .filter((f) => f.requirement);

  const unclear: UnclearFinding[] = arr(obj.unclear)
    .map((f) => f as Record<string, unknown>)
    .map((f) => ({
      requirement: str(f?.requirement),
      evidence: str(f?.evidence),
      reason: str(f?.reason) || "Needs clarification.",
    }))
    .filter((f) => f.requirement);

  const missing = arr(obj.missing).map(str).filter(Boolean);
  const questions = arr(obj.questions).map(str).filter(Boolean);

  const recommendations = arr(obj.recommendations)
    .map((v) => v as Record<string, unknown>)
    .filter((v) => str(v?.title))
    .map((v) => ({
      title: str(v.title),
      description: str(v.description),
      priority: (["high", "medium", "low"].includes(str(v.priority).toLowerCase())
        ? str(v.priority).toLowerCase() : "medium") as "high" | "medium" | "low",
      category: str(v.category) || "General",
    }));

  const risks = arr(obj.risks)
    .map((v) => v as Record<string, unknown>)
    .filter((v) => str(v?.title))
    .map((v) => ({
      title: str(v.title),
      description: str(v.description),
      impact: (["high", "medium", "low"].includes(str(v.impact).toLowerCase())
        ? str(v.impact).toLowerCase() : "medium") as "high" | "medium" | "low",
      likelihood: (["high", "medium", "low"].includes(str(v.likelihood).toLowerCase())
        ? str(v.likelihood).toLowerCase() : "medium") as "high" | "medium" | "low",
      mitigation: str(v.mitigation),
    }));

  const tasks = arr(obj.tasks)
    .map((v) => v as Record<string, unknown>)
    .filter((v) => str(v?.title))
    .map((v) => ({
      title: str(v.title),
      description: str(v.description),
      phase: str(v.phase) || "Implementation",
      priority: (["high", "medium", "low"].includes(str(v.priority).toLowerCase())
        ? str(v.priority).toLowerCase() : "medium") as "high" | "medium" | "low",
      dependsOn: arr(v.dependsOn).map(str).filter(Boolean),
    }));

  const industryConsiderations = arr(obj.industryConsiderations)
    .map((v) => v as Record<string, unknown>)
    .filter((v) => str(v?.title))
    .map((v) => ({
      title: str(v.title),
      description: str(v.description),
    }));

  return {
    confirmed,
    unclear,
    missing,
    questions,
    projectSummary: str(obj.projectSummary),
    projectCategory: str(obj.projectCategory),
    recommendations,
    risks,
    tasks,
    industryConsiderations,
  };
}

/**
 * Validate the AI output against the original request.
 * - Confirmed with bad evidence  -> moved to Missing (needs confirmation)
 * - Confirmed with vague wording -> downgraded to Unclear
 * - Unclear with bad evidence    -> removed
 */
export function validateEvidence(
  analysis: AIOutput,
  originalRequest: string
): { analysis: AIOutput; report: ValidationReport } {
  const changes: RemovedFinding[] = [];
  const confirmed: ConfirmedFinding[] = [];
  const unclear: UnclearFinding[] = [];
  const missing = [...analysis.missing];

  for (const f of analysis.confirmed) {
    if (!evidenceExists(f.evidence, originalRequest)) {
      changes.push({
        requirement: f.requirement,
        evidence: f.evidence,
        originalCategory: "confirmed",
        action: "moved_to_missing",
        reason: f.evidence
          ? "Evidence quotation was not found in the original request."
          : "No evidence quotation was provided.",
      });
      missing.push(`${f.requirement} (not stated in the request — needs confirmation)`);
      continue;
    }

    const vague = findVagueTerms(f.evidence);
    if (vague.length > 0) {
      const reason = vague.map((t) => VAGUE_TERMS[t]).join(" ");
      changes.push({
        requirement: f.requirement,
        evidence: f.evidence,
        originalCategory: "confirmed",
        action: "downgraded_to_unclear",
        reason: `Evidence contains vague wording (${vague.join(", ")}).`,
      });
      unclear.push({ requirement: f.requirement, evidence: f.evidence, reason });
      continue;
    }

    confirmed.push(f);
  }

  for (const f of analysis.unclear) {
    if (!evidenceExists(f.evidence, originalRequest)) {
      changes.push({
        requirement: f.requirement,
        evidence: f.evidence,
        originalCategory: "unclear",
        action: "removed",
        reason: "Evidence quotation was not found in the original request.",
      });
      continue;
    }
    unclear.push(f);
  }

  const checked = analysis.confirmed.length + analysis.unclear.length;
  const verified = checked - changes.filter((c) => c.action !== "downgraded_to_unclear").length;

  return {
    analysis: { ...analysis, confirmed, unclear, missing, questions: [...analysis.questions] },
    report: { checkedFindings: checked, verifiedFindings: verified, changes },
  };
}
