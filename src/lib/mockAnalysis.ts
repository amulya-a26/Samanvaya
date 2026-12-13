// Rule-based MOCK analyser (Amulya) — used only when the AI service is
// unavailable or USE_MOCK_AI=true. Output is always labelled as mock.
// It never invents text: every evidence quote is a sentence from the request.

import type { AIOutput, ConfirmedFinding, UnclearFinding } from "@/types/aiOutput";
import { VAGUE_TERMS, cleanQuote, findVagueTerms, splitSentences } from "@/lib/text";

const REQUEST_SIGNAL =
  /\b(need|needs|want|wants|would like|should|must|require|required|requires|include|including|build|create|make|develop|design|add|have|has to|needs to|looking for|deliver|integrate|support|allow|let users)\b/i;

function toRequirement(sentence: string): string {
  let s = cleanQuote(sentence)
    .replace(/^(hi|hello|hey)[^,.]*[,.]\s*/i, "")
    .replace(/^(also|and|plus|please|so)\s*,?\s*/i, "")
    .replace(/^(we|i)\s+(also\s+)?(would like|want|need|are looking for|require)\s+(you\s+to\s+)?/i, "")
    .replace(/^(it|the (site|website|app|application))\s+(should|must|needs to|has to)\s+(have|include|support)?\s*/i, "")
    .replace(/^(can you|could you)\s+/i, "");
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return s.length > 140 ? s.slice(0, 137) + "..." : s;
}

export function mockAnalyze(request: string): AIOutput {
  const confirmed: ConfirmedFinding[] = [];
  const unclear: UnclearFinding[] = [];

  for (const sentence of splitSentences(request)) {
    if (!REQUEST_SIGNAL.test(sentence) && findVagueTerms(sentence).length === 0) continue;
    const evidence = cleanQuote(sentence);
    if (evidence.length < 4) continue;
    const vague = findVagueTerms(sentence);
    const requirement = toRequirement(sentence);
    if (vague.length > 0) {
      unclear.push({ requirement, evidence, reason: vague.map((v) => VAGUE_TERMS[v]).join(" ") });
    } else if (REQUEST_SIGNAL.test(sentence)) {
      confirmed.push({ requirement, evidence });
    }
  }

  return { confirmed, unclear, missing: [], questions: [] };
}
