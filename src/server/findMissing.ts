// Deterministic gap checks (Amulya).
// These run on the ORIGINAL request text, independent of the AI, so common
// missing decisions are always caught even if the AI forgets them.

import type { AIOutput, PrioritizedQuestion, Priority } from "../types/aiOutput";
import { dedupeKey, uniqueBy } from "./text";

export interface GapCheck {
  id: string;
  label: string; // shown in "missing" and in the brief
  question: string;
  priority: Priority;
  /** If any pattern matches the request, the field is considered stated. */
  present: RegExp[];
  /** Only run this check when the request matches (optional). */
  appliesWhen?: RegExp;
}

export const GAP_CHECKS: GapCheck[] = [
  {
    id: "deadline",
    label: "Delivery deadline",
    question: "What is the exact delivery date or deadline for this project?",
    priority: "high",
    present: [
      /\b(by|before|on|until|due)\s+(the\s+)?(\d{1,2}(st|nd|rd|th)?\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i,
      /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(st|nd|rd|th)?\b/i,
      /\b\d{1,2}[\/\-.]\d{1,2}([\/\-.]\d{2,4})?\b/,
      /\b\d{4}-\d{2}-\d{2}\b/,
      /\b(within|in)\s+\d+\s+(day|week|month)s?\b/i,
      /\b(by|before|until)\s+(next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|end of)\b/i,
      /\bdeadline\s*(is|:)\s*\S+/i,
    ],
  },
  {
    id: "page_count",
    label: "Number of pages / screens",
    question: "How many pages or screens should be included, and what are they?",
    priority: "high",
    appliesWhen: /\b(website|web site|site|landing page|web app|app|application|portal|pages?)\b/i,
    present: [
      /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[\s-]+(page|screen)s?\b/i,
      /\bpages?\s*(:|-)\s*\w+/i,
      /\b(home|about|contact|services|pricing|blog|faq)\b.*,.*\b(home|about|contact|services|pricing|blog|faq|gallery|team)\b/i,
    ],
  },
  {
    id: "content_provider",
    label: "Content provider (text and copy)",
    question: "Who will provide the written content (text, product details, copy), and when?",
    priority: "medium",
    present: [
      /\b(we|i|client|they)\s+(will|can|shall)\s+(provide|send|supply|share|write)\b.*\b(content|text|copy)\b/i,
      /\b(content|text|copy)\b.*\b(provided|supplied|written)\s+by\b/i,
      /\b(you|developer|agency)\s+(will|should|can)\s+write\b.*\b(content|text|copy)\b/i,
      /\bcopywriting\b/i,
    ],
  },
  {
    id: "assets",
    label: "Assets (logo, images, branding)",
    question: "Will you supply the logo, images and brand guidelines (colours, fonts), or should we source them?",
    priority: "medium",
    present: [
      /\b(logo|images?|photos?|brand(ing)?|brand guidelines|colou?rs?|fonts?|assets)\b.*\b(provide|provided|attached|send|supply|supplied|have|existing|ready)\b/i,
      /\b(provide|attached|send|supply|have|existing|our)\b.*\b(logo|images?|photos?|brand(ing)?|assets)\b/i,
      /\bstock (photos?|images?)\b/i,
    ],
  },
  {
    id: "acceptance_criteria",
    label: "Acceptance criteria",
    question: "How will we know the work is complete and approved? Who signs off, and what must work for acceptance?",
    priority: "high",
    present: [
      /\bacceptance criteria\b/i,
      /\b(sign[\s-]?off|signoff|approved by|approval from)\b/i,
      /\b(done|complete|accepted)\s+when\b/i,
      /\bmust (pass|load in|support)\b/i,
    ],
  },
  {
    id: "budget",
    label: "Budget",
    question: "What is the budget range for this project?",
    priority: "medium",
    present: [
      /(\$|₹|€|£|rs\.?|inr|usd|eur)\s?\d/i,
      /\b\d[\d,]*\s?(k|lakh|lakhs|dollars|rupees|usd|inr|eur)\b/i,
      /\bbudget\s*(is|of|:|around|about)\s*\S+/i,
    ],
  },
  {
    id: "platform",
    label: "Target platforms / devices",
    question: "Which platforms and devices must be supported (e.g. desktop browsers, iOS, Android, mobile web)?",
    priority: "low",
    appliesWhen: /\b(app|application|website|site|portal|platform|software)\b/i,
    present: [/\b(ios|android|iphone|desktop|mobile|tablet|browser|chrome|safari|windows|mac|web)\b/i],
  },
];

export interface GapResult {
  missing: string[];
  prioritizedQuestions: PrioritizedQuestion[];
  /** ids of deterministic checks that flagged a gap */
  flagged: string[];
}

export function runGapChecks(originalRequest: string): GapCheck[] {
  return GAP_CHECKS.filter((check) => {
    if (check.appliesWhen && !check.appliesWhen.test(originalRequest)) return false;
    return !check.present.some((re) => re.test(originalRequest));
  });
}

/** Merge AI missing items/questions with deterministic gaps, de-duplicated and prioritised. */
export function findMissing(analysis: AIOutput, originalRequest: string): {
  analysis: AIOutput;
  gaps: GapResult;
} {
  const flaggedChecks = runGapChecks(originalRequest);

  // A deterministic label "covers" an AI item if they share key words.
  const covers = (label: string, item: string) => {
    const a = dedupeKey(label).split(" ").filter((w) => w.length > 3);
    const b = dedupeKey(item);
    return a.some((w) => b.includes(w));
  };

  const aiMissing = analysis.missing.filter(
    (item) => !flaggedChecks.some((c) => covers(c.label, item))
  );
  const missing = uniqueBy([...flaggedChecks.map((c) => c.label), ...aiMissing], dedupeKey);

  const questions: PrioritizedQuestion[] = [];

  // 1. Deterministic high/medium/low questions
  for (const c of flaggedChecks) {
    questions.push({ question: c.question, priority: c.priority, relatedTo: c.label });
  }

  // 2. Unclear findings -> medium priority clarification
  for (const u of analysis.unclear) {
    questions.push({
      question: `Can you clarify "${u.evidence}"? ${u.reason}`.trim(),
      priority: "medium",
      relatedTo: u.requirement,
    });
  }

  // 3. AI questions (keep those not already covered)
  for (const q of analysis.questions) {
    const aiPriority = analysis.questionDetails?.find((d) => d.question === q)?.priority ?? "medium";
    const already = questions.some(
      (existing) =>
        dedupeKey(existing.question) === dedupeKey(q) ||
        flaggedChecks.some((c) => covers(c.label, q) && existing.relatedTo === c.label)
    );
    if (!already) questions.push({ question: q, priority: aiPriority, relatedTo: "AI analysis" });
  }

  // 4. AI-only missing items that still have no question
  for (const m of aiMissing) {
    if (!questions.some((q) => covers(m, q.question) || q.relatedTo === m)) {
      questions.push({
        question: `Please confirm: ${m.replace(/\s*\(.*\)\s*$/, "")}?`,
        priority: "low",
        relatedTo: m,
      });
    }
  }

  const rank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
  const prioritized = uniqueBy(questions, (q) => dedupeKey(q.question)).sort(
    (a, b) => rank[a.priority] - rank[b.priority]
  );

  return {
    analysis: { ...analysis, missing, questions: prioritized.map((q) => q.question) },
    gaps: { missing, prioritizedQuestions: prioritized, flagged: flaggedChecks.map((c) => c.id) },
  };
}
