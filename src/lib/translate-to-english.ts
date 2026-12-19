import { GoogleGenAI } from "@google/genai";

export async function translateToEnglish(value: string): Promise<string> {
  const input = value.trim();
  if (!input) return input;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini is not configured.");

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  const response = await ai.models.generateContent({
    model,
    contents: `Translate the following user-provided content into clear, natural English.

Rules:
- Detect the source language automatically.
- If it is already English, preserve its meaning and wording.
- Preserve technical terms, product names, numbers, measurements, URLs and code.
- Do not summarize, interpret, add requirements, or remove details.
- Return only the English text, without explanations or quotation marks.

CONTENT:
${input}`,
    config: { temperature: 0 },
  });

  const translated = response.text?.trim();
  if (!translated) throw new Error("Could not translate the request into English.");
  return translated;
}
