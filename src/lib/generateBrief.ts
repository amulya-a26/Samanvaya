// Brief + checklist generation (Amulya).
// The brief uses CONFIRMED details only. Anything unresolved is shown as
// "To be confirmed". The checklist contains only explicitly requested deliverables.

import {
  TO_BE_CONFIRMED,
  type AIOutput,
  type BriefField,
  type ChecklistItem,
  type ConfirmedFinding,
  type PrioritizedQuestion,
  type ProjectBrief,
} from "@/types/aiOutput";
import { GAP_CHECKS } from "@/lib/findMissing";

// Confirmed findings matching these are project details/constraints,
// not deliverables, so they go into brief fields instead of the checklist.
const FIELD_MATCHERS: { id: string; label: string; match: RegExp }[] = [
  { id: "deadline", label: "Delivery deadline", match: /\b(deadline|due|deliver(ed|y)? by|launch|by\s+\w+\s+\d|within\s+\d+|go live|date)\b/i },
  { id: "budget", label: "Budget", match: /(\$|₹|€|£|\bbudget\b|\brs\.?\s?\d|\binr\b|\busd\b)/i },
  { id: "content_provider", label: "Content provider (text and copy)", match: /\b(content|copy|text)\b.*\b(provide|supplied|written|write|send)\b|\b(provide|supply|send|write)\b.*\b(content|copy|text)\b/i },
  { id: "assets", label: "Assets (logo, images, branding)", match: /\b(logo|brand(ing)?|images?|photos?|assets|colou?rs?|fonts?)\b.*\b(provide|supplied|attached|send|existing|have)\b|\b(provide|send|supply|have|existing)\b.*\b(logo|brand|images?|photos?|assets)\b/i },
  { id: "acceptance_criteria", label: "Acceptance criteria", match: /\b(acceptance|sign[\s-]?off|approved by|approval)\b/i },
  { id: "platform", label: "Target platforms / devices", match: /\b(ios|android|desktop|mobile|tablet|browsers?)\b.*\b(support|work|compatible|run)\b|\b(support|work on|run on|compatible with)\b.*\b(ios|android|desktop|mobile|tablet|browsers?)\b/i },
  { id: "page_count", label: "Number of pages / screens", match: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[\s-]+(page|screen)s?\b/i },
];

function classify(finding: ConfirmedFinding): string | null {
  const text = `${finding.requirement} ${finding.evidence}`;
  // page count is both a detail and a scope item; everything else is a field only
  for (const m of FIELD_MATCHERS) {
    if (m.id !== "page_count" && m.match.test(text)) return m.id;
  }
  return null;
}

function slug(text: string, i: number): string {
  return `d${i + 1}-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}`;
}

export function generateChecklist(analysis: AIOutput): ChecklistItem[] {
  return analysis.confirmed
    .filter((f) => classify(f) === null)
    .map((f, i) => ({ id: slug(f.requirement, i), deliverable: f.requirement, evidence: f.evidence, done: false }));
}

export function generateBrief(
  analysis: AIOutput,
  originalRequest: string,
  prioritizedQuestions: PrioritizedQuestion[]
): { brief: ProjectBrief; checklist: ChecklistItem[] } {
  const checklist = generateChecklist(analysis);

  // Build fields: only confirmed findings may fill a value.
  const fieldOrder = ["deadline", "page_count", "content_provider", "assets", "acceptance_criteria", "budget", "platform"];
  const fields: BriefField[] = fieldOrder.map((id) => {
    const label = GAP_CHECKS.find((g) => g.id === id)?.label ?? id;
    const matcher = FIELD_MATCHERS.find((m) => m.id === id)!;
    const hit = analysis.confirmed.find((f) => matcher.match.test(`${f.requirement} ${f.evidence}`));
    return hit
      ? { label, value: hit.requirement, confirmed: true, evidence: hit.evidence }
      : { label, value: TO_BE_CONFIRMED, confirmed: false };
  });

  const deliverables = checklist.map((c) => c.deliverable);
  const openItems = [
    ...analysis.unclear.map((u) => `${u.requirement} — ${TO_BE_CONFIRMED} (${u.reason})`),
    ...analysis.missing
      .filter((m) => !fields.some((f) => f.label === m))
      .map((m) => `${m} — ${TO_BE_CONFIRMED}`),
  ];

  const summary =
    deliverables.length > 0
      ? `Client has explicitly requested ${deliverables.length} deliverable${deliverables.length === 1 ? "" : "s"}. ` +
        `${analysis.unclear.length} item(s) need clarification and ${analysis.missing.length} decision(s) are missing.`
      : `No deliverables were explicitly confirmed yet. ${analysis.unclear.length} item(s) need clarification and ${analysis.missing.length} decision(s) are missing.`;

  const title = "Project Brief (draft — confirmed details only)";
  const lines: string[] = [
    title,
    "=".repeat(title.length),
    "",
    "Summary",
    summary,
    "",
    "Confirmed deliverables",
    ...(deliverables.length ? deliverables.map((d) => `- ${d}`) : [`- ${TO_BE_CONFIRMED}`]),
    "",
    "Project details",
    ...fields.map((f) => `- ${f.label}: ${f.value}`),
    "",
    "Open items (not confirmed)",
    ...(openItems.length ? openItems.map((o) => `- ${o}`) : ["- None"]),
    "",
    "Questions for the client",
    ...(prioritizedQuestions.length
      ? prioritizedQuestions.map((q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`)
      : ["- None"]),
    "",
    "Note: This brief includes only what the client explicitly stated. Items marked",
    `"${TO_BE_CONFIRMED}" must be confirmed with the client before work begins.`,
  ];

  void originalRequest; // kept in signature for future use (e.g. source excerpts)

  return {
    brief: { title, fields, deliverables, openItems, text: lines.join("\n") },
    checklist,
  };
}
