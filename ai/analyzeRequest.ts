// PLACEHOLDER owned by Ankitha (AI/ML). This minimal version lets the backend
// run end-to-end now. Keep the exported signature when replacing it:
//   analyzeRequest(request: string): Promise<unknown>   (shape: AIOutput)
// The backend sanitises and validates whatever this returns.

import { SYSTEM_PROMPT, buildUserPrompt } from "@/ai/prompts";

export class AIUnavailableError extends Error {}

export async function analyzeRequest(request: string, timeoutMs = 30000): Promise<unknown> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new AIUnavailableError("ANTHROPIC_API_KEY is not set.");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: 2000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildUserPrompt(request) }],
      }),
    });
    if (!res.ok) throw new AIUnavailableError(`AI service returned HTTP ${res.status}.`);
    const data = (await res.json()) as { content?: { type: string; text?: string }[] };
    const text = (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("");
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
