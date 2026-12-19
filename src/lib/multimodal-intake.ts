export type GeminiAttachment = { mimeType: string; data: string };

const MAX_FILES = 4;
const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set([
  "image/jpeg", "image/png", "image/webp", "application/pdf",
]);

export async function parseMultimodalForm(form: FormData) {
  const request = String(form.get("request") ?? "").trim();
  const referenceUrl = String(form.get("referenceUrl") ?? "").trim();
  const files = form.getAll("files").filter((v): v is File => v instanceof File && v.size > 0);

  if (files.length > MAX_FILES) throw new Error(`Attach no more than ${MAX_FILES} files.`);
  let total = 0;
  const attachments: GeminiAttachment[] = [];
  const sourceMaterials: { name: string; type: string; size: number }[] = [];

  for (const file of files) {
    total += file.size;
    if (file.size > MAX_FILE_BYTES) throw new Error(`${file.name} exceeds the 8 MB per-file limit.`);
    if (!ALLOWED.has(file.type)) throw new Error(`${file.name}: use JPG, PNG, WEBP or PDF files.`);
    if (total > 16 * 1024 * 1024) throw new Error("Total attachment size must be under 16 MB.");
    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    attachments.push({ mimeType: file.type, data });
    sourceMaterials.push({ name: file.name.slice(0, 160), type: file.type, size: file.size });
  }

  if (referenceUrl) {
    let parsed: URL;
    try { parsed = new URL(referenceUrl); } catch { throw new Error("Enter a valid reference URL."); }
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Reference URLs must use HTTP or HTTPS.");
    sourceMaterials.push({ name: parsed.hostname, type: "reference-url", size: 0 });
  }

  return { request, referenceUrl, attachments, sourceMaterials };
}
