import { NextResponse } from "next/server";
import { analyzeRequest, AIUnavailableError } from "@/ai/analyzeRequest";
import { sanitizeAIOutput } from "@/lib/validateEvidence";
import { parseMultimodalForm } from "@/lib/multimodal-intake";
import { translateToEnglish } from "@/lib/translate-to-english";

const MAX_LENGTH = 1500;

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let idea = "";
    let referenceUrl = "";
    let attachments: { mimeType: string; data: string }[] = [];
    let sourceMaterials: { name: string; type: string; size: number }[] = [];

    if (contentType.includes("multipart/form-data")) {
      const parsed = await parseMultimodalForm(await req.formData());
      idea = parsed.request;
      referenceUrl = parsed.referenceUrl;
      attachments = parsed.attachments;
      sourceMaterials = parsed.sourceMaterials;
    } else if (contentType.includes("application/json")) {
      const body = await req.json();
      idea = typeof body?.request === "string" ? body.request.trim() : "";
      referenceUrl = typeof body?.referenceUrl === "string" ? body.referenceUrl.trim() : "";
    } else {
      return NextResponse.json({ success: false, error: "Send a project request or supported attachments." }, { status: 415 });
    }

    if (idea.length < 3 && !attachments.length && !referenceUrl) {
      return NextResponse.json({ success: false, error: "Add a short project idea, an image/PDF, or a reference URL." }, { status: 400 });
    }
    if (idea.length > MAX_LENGTH) {
      return NextResponse.json({ success: false, error: `Project idea must be under ${MAX_LENGTH} characters.` }, { status: 413 });
    }

    const englishIdea = await translateToEnglish(idea);

    const discoveryPrompt = `
You are helping a user explore an early-stage software project idea.
USER'S ORIGINAL PROJECT IDEA:
"""${idea || "(No typed description supplied; infer cautiously from attached material.)"}"""
ENGLISH TRANSLATION OF THE PROJECT IDEA:
"""${englishIdea || "(No typed description supplied; infer cautiously from attached material.)"}"""
${referenceUrl ? `REFERENCE URL (not fetched; treat only as a user-provided pointer): ${referenceUrl}` : ""}
Attached images/PDFs are visual reference material. Inspect them for relevant context, but do not invent facts or pretend uncertain details are confirmed.
This is DISCOVERY, not final planning. Identify the project category, summarize the idea, and suggest 6 to 10 specific selectable features.
Suggestions are proposals, never client-confirmed requirements. Avoid generic features and invented budgets, deadlines, users or integrations. Return the standard SAMANVAYA JSON analysis structure, with suggestions in "recommendations".
`;

    const rawAnalysis = await analyzeRequest(discoveryPrompt, undefined, attachments);
    const analysis = sanitizeAIOutput(rawAnalysis);
    const recommendations = (analysis.recommendations ?? []).slice(0, 10);

    if (recommendations.length < 3) {
      return NextResponse.json({ success: false, error: "The AI could not generate enough useful feature suggestions. Please try adding more detail." }, { status: 502 });
    }

    return NextResponse.json({
      success: true, stage: "discovery", originalIdea: idea, englishIdea,
      projectCategory: analysis.projectCategory || "Project",
      projectSummary: analysis.projectSummary || "",
      recommendations, questions: analysis.questions.slice(0, 6),
      sourceMaterials, referenceUrl,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    if (error instanceof AIUnavailableError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    const message = error instanceof Error ? error.message : "";
    if (message && !message.includes("Gemini")) {
      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
    console.error("[api/discover] Discovery failed:", error);
    return NextResponse.json({ success: false, error: "Project discovery failed. Please try again." }, { status: 500 });
  }
}
