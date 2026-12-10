# BriefReady: Backend and validation (Member 3, Aduma Amulya)

This is a Next.js project you can run as it is. It holds the API route, the evidence validation, the deterministic gap checks and the brief and checklist generation.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

Open http://localhost:3000 to use the temporary test console, or call the API directly:

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"request":"We need a modern website for our bakery ASAP with a contact form."}'
```

You can also run the backend safety tests, which need no server:

```bash
npm run test:validation
```

### Using real AI (optional)

```bash
cp .env.example .env.local   # then add ANTHROPIC_API_KEY
```

Without a key, or when the AI call fails, the API falls back to a rule-based analyser. That output is marked `"source": "mock"` and carries a `notice` that explains why.

## Files owned by Amulya

| File | Purpose |
|---|---|
| `app/api/analyze/route.ts` | Handles `POST /api/analyze`: checks the input (20–5000 characters, JSON only, control characters removed), calls the AI, uses the labelled fallback when needed, runs the pipeline and returns consistent errors |
| `lib/validateEvidence.ts` | Checks that every quotation exists in the original request. If a Confirmed finding's quote is missing or invented, it is **moved to Missing**. If its wording is vague, it is **downgraded to Unclear**. An Unclear finding with an invented quote is **removed** |
| `lib/findMissing.ts` | Deterministic checks for deadline, page count, content provider, assets, acceptance criteria, budget and platforms. Merges these with the AI's gaps and produces prioritised questions |
| `lib/generateBrief.ts` | Builds the brief from confirmed details only (anything else shows "To be confirmed"). The checklist holds only deliverables the client explicitly asked for |
| `lib/mockAnalysis.ts` | The labelled fallback analyser. It never invents evidence |
| `lib/text.ts` | Normalisation helpers and the list of vague terms |
| `types/aiOutput.ts` | The shared data contract (agree changes with the team) |

These files are **placeholders** that other team members will replace:
- `ai/analyzeRequest.ts` and `ai/prompts.ts` belong to Ankitha. Keep the `analyzeRequest(request): Promise<unknown>` signature.
- `app/page.tsx` belongs to Shailendra. It is currently a simple test console.

## API response (proposed field names, agree these with the team)

```jsonc
{
  "success": true,
  "source": "ai" | "mock",
  "notice": null | "MOCK OUTPUT: ...",
  "originalRequest": "...",
  "analysis": { "confirmed": [], "unclear": [], "missing": [], "questions": [] },
  "prioritizedQuestions": [{ "question": "...", "priority": "high|medium|low", "relatedTo": "..." }],
  "brief": { "title": "...", "fields": [{ "label", "value", "confirmed", "evidence?" }], "deliverables": [], "openItems": [], "text": "plain text for the editable box / copy" },
  "checklist": [{ "id", "deliverable", "evidence", "done": false }],
  "validation": { "checkedFindings": 0, "verifiedFindings": 0, "changes": [{ "requirement", "evidence", "originalCategory", "action", "reason" }] },
  "generatedAt": "ISO date"
}
```

Errors always use this shape: `{ "success": false, "error": { "code", "message" } }`. The codes are `INVALID_JSON`, `INVALID_INPUT`, `TOO_SHORT`, `TOO_LONG` (413), `UNSUPPORTED_MEDIA_TYPE` (415) and `INTERNAL_ERROR` (500).
