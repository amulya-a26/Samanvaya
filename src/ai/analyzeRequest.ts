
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

const DEFAULT_TIMEOUT_MS = 15000;
const MAX_ATTEMPTS = 2;
const RETRY_DELAYS = [600, 1200];

type GeminiFailure = {
  status: number;
  message: string;
};

function getFailure(error: unknown): GeminiFailure {
  const err = error as {
    status?: number;
    code?: number | string;
    message?: string;
    error?: {
      code?: number;
      message?: string;
      status?: string;
    };
  };

  const message =
    err?.error?.message ||
    err?.message ||
    String(error);

  const status =
    Number(err?.status) ||
    Number(err?.code) ||
    Number(err?.error?.code) ||
    (/\b503\b|UNAVAILABLE/i.test(message) ? 503 : 0) ||
    (/\b429\b|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(message)
      ? 429
      : 0) ||
    (/\b401\b|unauthenticated|invalid api key/i.test(message)
      ? 401
      : 0) ||
    (/\b403\b|permission denied|forbidden/i.test(message)
      ? 403
      : 0) ||
    (/\b404\b|not found/i.test(message) ? 404 : 502);

  return { status, message };
}

function isRetryable(status: number): boolean {
  return [408, 429, 500, 502, 503, 504].includes(status);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithTimeout(
  ai: GoogleGenAI,
  model: string,
  request: string,
  timeoutMs: number,
  attachments: { mimeType: string; data: string }[] = [],
): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new AIUnavailableError(
            `Gemini request timed out after ${timeoutMs}ms.`,
            504,
          ),
        );
      }, timeoutMs);
    });

    const generation = ai.models.generateContent({
      model,
      contents: attachments.length
        ? [{
            role: "user",
            parts: [
              { text: buildUserPrompt(request) },
              ...attachments.map((item) => ({
                inlineData: { mimeType: item.mimeType, data: item.data },
              })),
            ],
          }]
        : buildUserPrompt(request),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const response = await Promise.race([generation, timeout]);
    const text = response.text?.trim();

    if (!text) {
      throw new AIUnavailableError(
        "Gemini returned an empty response.",
        502,
      );
    }

    return text;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseAnalysis(text: string): unknown {
  let parsed: unknown;

  try {
    try {
      parsed = JSON.parse(text);
    } catch {
      const cleaned = text
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      try {
        parsed = JSON.parse(cleaned);
      } catch {
        const start = cleaned.indexOf("{");

        if (start < 0) {
          throw new Error("No JSON object found.");
        }

        let depth = 0;
        let inString = false;
        let escaped = false;
        let end = -1;

        for (let i = start; i < cleaned.length; i++) {
          const char = cleaned[i];

          if (inString) {
            if (escaped) escaped = false;
            else if (char === "\\") escaped = true;
            else if (char === '"') inString = false;
            continue;
          }

          if (char === '"') inString = true;
          else if (char === "{") depth++;
          else if (char === "}") {
            depth--;
            if (depth === 0) {
              end = i;
              break;
            }
          }
        }

        if (end < 0) {
          throw new Error("Incomplete JSON object.");
        }

        parsed = JSON.parse(cleaned.slice(start, end + 1));
      }
    }
  } catch (error) {
    console.error("[Gemini] JSON parsing failed:", {
      message: error instanceof Error ? error.message : String(error),
      responseLength: text.length,
    });

    throw new AIUnavailableError(
      "Gemini returned an invalid analysis response. Please retry.",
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
}

export async function analyzeRequest(
  request: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  attachments: { mimeType: string; data: string }[] = [],
): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new AIUnavailableError(
      "Gemini is not configured. Add GEMINI_API_KEY to the server environment.",
      503,
    );
  }

  const primaryModel =
    process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  const fallbackModel =
    process.env.GEMINI_FALLBACK_MODEL?.trim();

  const models = [
    primaryModel,
    ...(fallbackModel && fallbackModel !== primaryModel
      ? [fallbackModel]
      : []),
  ];

  const ai = new GoogleGenAI({ apiKey });
  let lastFailure: GeminiFailure = {
    status: 503,
    message: "Gemini service is temporarily unavailable.",
  };

  for (let modelIndex = 0; modelIndex < models.length; modelIndex++) {
    const model = models[modelIndex];

    const attempts =
      modelIndex === 0 ? MAX_ATTEMPTS : 1;

    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        console.info("[Gemini] Analysis attempt:", {
          model,
          attempt: attempt + 1,
          modelIndex,
        });

        const text = await generateWithTimeout(
          ai,
          model,
          request,
          timeoutMs,
          attachments,
        );

        const result = parseAnalysis(text);

        console.info("[Gemini] Analysis completed:", {
          model,
        });

        return result;
      } catch (error) {
        if (error instanceof AIUnavailableError) {
          lastFailure = {
            status: error.status,
            message: error.message,
          };
        } else {
          lastFailure = getFailure(error);
        }

        console.error("[Gemini] Model request failed:", {
          model,
          attempt: attempt + 1,
          status: lastFailure.status,
          message: lastFailure.message.slice(0, 500),
        });

        if (!isRetryable(lastFailure.status)) {
          break;
        }

        if (attempt + 1 < attempts) {
          const baseDelay =
            RETRY_DELAYS[
              Math.min(attempt, RETRY_DELAYS.length - 1)
            ];

          const jitter = Math.floor(Math.random() * 300);

          await sleep(baseDelay + jitter);
        }
      }
    }

    if (
      modelIndex + 1 < models.length &&
      isRetryable(lastFailure.status)
    ) {
      console.warn("[Gemini] Switching to fallback model.");
    }
  }

  if (lastFailure.status === 429) {
    throw new AIUnavailableError(
      "Gemini API quota or rate limit reached. Please try again later.",
      429,
    );
  }

  if ([401, 403].includes(lastFailure.status)) {
    throw new AIUnavailableError(
      "Gemini API authentication or permission failed. Check your server API key and permissions.",
      lastFailure.status,
    );
  }

  if (lastFailure.status === 404) {
    throw new AIUnavailableError(
      "The configured Gemini model was not found or is unavailable to this API key. Check your model configuration.",
      502,
    );
  }

  if (lastFailure.status === 504) {
    throw new AIUnavailableError(
      "Gemini analysis timed out. Please try again.",
      504,
    );
  }

  throw new AIUnavailableError(
    "Gemini is temporarily unavailable. Please try again shortly.",
    lastFailure.status >= 500 ? lastFailure.status : 503,
  );
}
