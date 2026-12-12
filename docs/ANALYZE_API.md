# POST /api/analyze  (backend: Aduma Amulya)

Next.js server route: `src/app/api/analyze/route.ts`. Call it from `src/lib/api/` in the frontend
(same origin, so no `NEXT_PUBLIC_API_BASE_URL` is needed). The Gemini key stays on the server.

Request: `{ "request": "<client request, 20-5000 characters>" }`

Success (200):
```jsonc
{
  "success": true,
  "source": "ai" | "mock",          // "mock" = AI unavailable; show the notice to the user
  "notice": null | "MOCK OUTPUT: ...",
  "originalRequest": "...",
  "analysis": {
    "confirmed": [{ "requirement": "", "evidence": "" }],
    "unclear":   [{ "requirement": "", "evidence": "", "reason": "" }],
    "missing":   ["Delivery deadline"],
    "questions": ["..."]
  },
  "prioritizedQuestions": [{ "question": "", "priority": "high|medium|low", "relatedTo": "" }],
  "brief": { "title": "", "fields": [{ "label": "", "value": "", "confirmed": true, "evidence": "" }],
             "deliverables": [], "openItems": [], "text": "plain text for the editable box / copy" },
  "checklist": [{ "id": "", "deliverable": "", "evidence": "", "done": false }],
  "validation": { "checkedFindings": 0, "verifiedFindings": 0,
                  "changes": [{ "requirement", "evidence", "originalCategory", "action", "reason" }] },
  "generatedAt": "ISO date"
}
```
Error (400/413/415/500): `{ "success": false, "error": { "code", "message" } }`
Codes: `INVALID_JSON`, `INVALID_INPUT`, `TOO_SHORT`, `TOO_LONG`, `UNSUPPORTED_MEDIA_TYPE`, `INTERNAL_ERROR`.

Rules: every Confirmed/Unclear item has an evidence quote that exists in the original request;
unsupported items are removed or downgraded; the brief shows "To be confirmed" for anything unconfirmed.
