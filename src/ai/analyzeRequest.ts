import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/ai/prompts";

export class AIUnavailableError extends Error {
  constructor(
    message: string,
    public status = 503,
  ) {
    super(message);
    this.name = "AIUnavailableError";
  }
}

export async function analyzeRequest(
  request: string,
  timeoutMs = 45000,
): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new AIUnavailableError(
      "Gemini is not configured. Add GEMINI_API_KEY to the server environment.",
      503,
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: buildUserPrompt(request),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const text = response.text?.trim();

    if (!text) {
      throw new AIUnavailableError("Gemini returned an empty response.", 502);
    }

    let parsed: unknown;

    try {
      // First try the exact response.
      try {
        parsed = JSON.parse(text);
      } catch {
        // Gemini may occasionally wrap JSON in Markdown or add commentary.
        const cleaned = text
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();

        try {
          parsed = JSON.parse(cleaned);
        } catch {
          // Extract the first complete top-level JSON object.
          const start = cleaned.indexOf("{");
          if (start < 0) throw new Error("No JSON object found");

          let depth = 0;
          let inString = false;
          let escaped = false;
          let end = -1;

          for (let i = start; i < cleaned.length; i++) {
            const char = cleaned[i];

            if (inString) {
              if (escaped) {
                escaped = false;
              } else if (char === "\\") {
                escaped = true;
              } else if (char === '"') {
                inString = false;
              }
              continue;
            }

            if (char === '"') {
              inString = true;
            } else if (char === "{") {
              depth++;
            } else if (char === "}") {
              depth--;
              if (depth === 0) {
                end = i;
                break;
              }
            }
          }

          if (end < 0) throw new Error("Incomplete JSON object");

          parsed = JSON.parse(cleaned.slice(start, end + 1));
        }
      }
    } catch (parseError) {
      console.error("[Gemini] JSON parsing failed:", {
        error: parseError instanceof Error ? parseError.message : String(parseError),
        responseLength: text.length,
        responsePreview: text.slice(0, 1500),
      });

      throw new AIUnavailableError(
        "Gemini returned an incomplete or invalid analysis response. Please retry.",
        502,
      );
    }

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !Array.isArray((parsed as Record<string, unknown>).confirmed) ||
      !Array.isArray((parsed as Record<string, unknown>).unclear) ||
      !Array.isArray((parsed as Record<string, unknown>).missing) ||
      !Array.isArray((parsed as Record<string, unknown>).questions)
    ) {
      throw new AIUnavailableError(
        "Gemini response did not match the required analysis structure.",
        502,
      );
    }

    return parsed;
  } catch (error) {
    if (error instanceof AIUnavailableError) throw error;

    if (controller.signal.aborted) {
      throw new AIUnavailableError(
        "Gemini analysis timed out. Please try again.",
        504,
      );
    }

    const message = error instanceof Error ? error.message : "";

    if (/429|resource_exhausted|quota|rate.?limit/i.test(message)) {
      throw new AIUnavailableError(
        "Gemini API quota or rate limit reached. Please try again later.",
        429,
      );
    }

    console.error("[Gemini] Request failed:", message);

    throw new AIUnavailableError(
      "Gemini could not complete the analysis. Check your API configuration and try again.",
      502,
    );
  } finally {
    clearTimeout(timer);
  }
}
