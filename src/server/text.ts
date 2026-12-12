// Small text helpers shared by the backend modules (Amulya).

/** Normalise text for evidence matching: case, quotes, dashes, whitespace. */
export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .replace(/[–—−]/g, "-")
    .replace(/…/g, "...")
    .replace(/\s+/g, " ")
    .trim();
}

/** Strip surrounding quotes and trailing punctuation from a quotation. */
export function cleanQuote(text: string): string {
  return text
    .trim()
    .replace(/^["'“‘]+|["'”’]+$/g, "")
    .replace(/[.,;:!?]+$/g, "")
    .trim();
}

/** Split text into sentences/clauses, keeping original wording. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** Vague terms that should never be treated as confirmed requirements. */
export const VAGUE_TERMS: Record<string, string> = {
  modern: "\"Modern\" is subjective; the visual style needs examples or references.",
  simple: "\"Simple\" is subjective; the intended scope or complexity is not defined.",
  clean: "\"Clean\" is subjective; the visual style needs examples or references.",
  "user-friendly": "\"User-friendly\" has no measurable acceptance criteria.",
  "user friendly": "\"User friendly\" has no measurable acceptance criteria.",
  intuitive: "\"Intuitive\" has no measurable acceptance criteria.",
  attractive: "\"Attractive\" is subjective; the visual style needs references.",
  beautiful: "\"Beautiful\" is subjective; the visual style needs references.",
  nice: "\"Nice\" is subjective and cannot be verified.",
  professional: "\"Professional\" is subjective; the expected look needs references.",
  sleek: "\"Sleek\" is subjective; the visual style needs references.",
  quickly: "\"Quickly\" does not give a date or duration.",
  quick: "\"Quick\" does not give a date or duration.",
  soon: "\"Soon\" does not give a date.",
  asap: "\"ASAP\" does not give a concrete deadline.",
  fast: "\"Fast\" has no measurable performance or time target.",
  "as soon as possible": "\"As soon as possible\" does not give a concrete deadline.",
  cheap: "\"Cheap\" does not state a budget.",
  affordable: "\"Affordable\" does not state a budget.",
  "some pages": "\"Some pages\" does not state how many pages.",
  "a few": "\"A few\" does not state a number.",
  several: "\"Several\" does not state a number.",
  etc: "\"Etc.\" leaves the list open-ended.",
  "and so on": "\"And so on\" leaves the list open-ended.",
  "something like": "\"Something like\" is an approximate reference, not a requirement.",
  maybe: "\"Maybe\" means the item is not decided.",
  might: "\"Might\" means the item is not decided.",
  "if possible": "\"If possible\" means the item is optional or undecided.",
  "eye-catching": "\"Eye-catching\" is subjective; the visual style needs references.",
  scalable: "\"Scalable\" has no measurable target (users, traffic, data).",
};

/** Return the vague terms found in a piece of text (whole words/phrases). */
export function findVagueTerms(text: string): string[] {
  const n = normalize(text);
  return Object.keys(VAGUE_TERMS).filter((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`).test(n);
  });
}

/** Loose key for de-duplicating similar strings. */
export function dedupeKey(text: string): string {
  return normalize(text)
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\b(the|a|an|of|for|to|is|are|be|not|stated|specified|provided)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function uniqueBy<T>(items: T[], key: (t: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
