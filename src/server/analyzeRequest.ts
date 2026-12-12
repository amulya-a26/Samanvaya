// AI analysis via Gemini (server-side only; the key never reaches the browser).
// Ankitha owns this file. Keep the signature: analyzeRequest(request): Promise<unknown>.
// The backend sanitises and validates whatever it returns, so it may return either
// the contract shape (questions: string[]) or her shape (client_questions: [{priority, question}]).

import { buildPrompt } from "./prompts";

export class AIUnavailableError extends Error {}

export async function analyzeRequest(request: string, timeoutMs = 30000): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AIUnavailableError("GEMINI_API_KEY is not set.");
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt(request) }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );
    if (!res.ok) throw new AIUnavailableError(`AI service returned HTTP ${res.status}.`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    if (!json) throw new AIUnavailableError("AI response did not contain JSON.");
    return JSON.parse(json);
  } catch (err) {
    if (err instanceof AIUnavailableError) throw err;
    throw new AIUnavailableError(err instanceof Error ? err.message : "AI request failed.");
  } finally {
    clearTimeout(timer);
  }
}
