// Evidence validation (Amulya).
// Rule: every Confirmed or Unclear finding must quote text that actually exists
// in the original request. Unsupported findings are removed or downgraded,
// never silently confirmed.

import type {
  AIOutput,
  Priority,
  ConfirmedFinding,
  RemovedFinding,
  UnclearFinding,
  ValidationReport,
} from "../types/aiOutput";
import { VAGUE_TERMS, cleanQuote, findVagueTerms, normalize } from "./text";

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

  // missing: strings, or { requirement, reason } objects
  const missing = arr(obj.missing)
    .map((m) => (typeof m === "string" ? m.trim() : str((m as Record<string, unknown>)?.requirement)))
    .filter(Boolean);

  // questions: strings (contract) and/or client_questions [{ priority, question }]
  const toPriority = (v: unknown): Priority => {
    const p = str(v).toLowerCase();
    return p === "high" || p === "low" ? p : "medium";
  };
  const details: { question: string; priority: Priority }[] = [];
  for (const q of [...arr(obj.questions), ...arr(obj.client_questions)]) {
    if (typeof q === "string") {
      if (q.trim()) details.push({ question: q.trim(), priority: "medium" });
    } else if (q && typeof q === "object") {
      const o = q as Record<string, unknown>;
      if (str(o.question)) details.push({ question: str(o.question), priority: toPriority(o.priority) });
    }
  }

  return { confirmed, unclear, missing, questions: details.map((d) => d.question), questionDetails: details };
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
    analysis: { confirmed, unclear, missing, questions: [...analysis.questions], questionDetails: analysis.questionDetails },
    report: { checkedFindings: checked, verifiedFindings: verified, changes },
  };
}
