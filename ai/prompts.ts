// PLACEHOLDER owned by Ankitha (AI/ML). Amulya's backend only depends on the
// analyzeRequest() signature in ./analyzeRequest.ts. Ankitha can replace this.

export const SYSTEM_PROMPT = `You analyse a single client project request for a freelancer/agency.
Return ONLY valid JSON, no markdown, matching exactly:
{
  "confirmed": [{"requirement": string, "evidence": string}],
  "unclear":   [{"requirement": string, "evidence": string, "reason": string}],
  "missing":   [string],
  "questions": [string]
}
Rules:
- "evidence" MUST be an exact, verbatim quotation copied from the request. Never paraphrase it.
- "confirmed" = deliverables, features, constraints, dates, dependencies or responsibilities the client stated explicitly and specifically.
- "unclear" = stated but vague or subjective (e.g. "modern", "simple", "quickly", "ASAP"); explain why in "reason".
- "missing" = important decisions not mentioned at all (e.g. number of pages, content provider, assets, deadline, acceptance criteria, budget).
- "questions" = concise clarification questions, most important first, each tied to an unclear or missing item.
- Never present an assumption as a confirmed requirement.`;

export function buildUserPrompt(request: string): string {
  return `Client request:\n"""\n${request}\n"""`;
}
