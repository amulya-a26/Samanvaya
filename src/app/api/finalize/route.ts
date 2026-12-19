import { NextResponse } from "next/server";
import { analyzeRequest, AIUnavailableError } from "@/ai/analyzeRequest";
import { sanitizeAIOutput, validateEvidence } from "@/lib/validateEvidence";
import { findMissing } from "@/lib/findMissing";
import { generateBrief } from "@/lib/generateBrief";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { parseMultimodalForm } from "@/lib/multimodal-intake";
import { translateToEnglish } from "@/lib/translate-to-english";

function projectName(request: string) {
  const firstLine = request.split("\n").find(line => line.trim()) ?? request;
  const cleaned = firstLine
    .replace(/^(please|we need|i need|build|create|develop)\s+/i, "")
    .replace(/[.!?]+$/, "")
    .trim();

  return cleaned.length > 70 ? `${cleaned.slice(0, 67).trim()}...` : cleaned || "Untitled project";
}


export async function POST(req: Request) {
  let body: any = {};
  let attachments: { mimeType: string; data: string }[] = [];
  let sourceMaterials: { name: string; type: string; size: number }[] = [];
  try {
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const parsed = await parseMultimodalForm(form);
      body = {
        request: parsed.request,
        approvedFeatures: JSON.parse(String(form.get("approvedFeatures") || "[]")),
        clarificationAnswers: JSON.parse(String(form.get("clarificationAnswers") || "[]")),
      };
      attachments = parsed.attachments;
      sourceMaterials = parsed.sourceMaterials;
    } else if (contentType.includes("application/json")) {
      body = await req.json();
    } else {
      return NextResponse.json({ success: false, error: "Send JSON or multipart form data." }, { status: 415 });
    }
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request." }, { status: 400 });
  }

  const originalRequest = typeof body?.request === "string"
    ? body.request.replace(/\r\n?/g, "\n").trim()
    : "";

  const approvedFeatures = Array.isArray(body?.approvedFeatures)
    ? [...new Set(body.approvedFeatures.filter((v: unknown) => typeof v === "string").map((v: string) => v.trim()).filter(Boolean))].slice(0, 30)
    : [];

  const clarificationAnswers = Array.isArray(body?.clarificationAnswers)
    ? body.clarificationAnswers.filter((v: any) =>
        v && typeof v.question === "string" && typeof v.answer === "string" &&
        v.question.trim() && v.answer.trim()
      ).slice(0, 20)
    : [];

  if (originalRequest.length < 3 || originalRequest.length > 5000) {
    return NextResponse.json({ success: false, error: "Project request must contain 3 to 5000 characters." }, { status: 400 });
  }

  if (!approvedFeatures.length) {
    return NextResponse.json({ success: false, error: "Select at least one feature before finalizing." }, { status: 400 });
  }

  let projectId: string | null = null;

  try {
    const englishRequest = await translateToEnglish(originalRequest);
    const englishClarificationAnswers = await Promise.all(
      clarificationAnswers.map(async (item: any) => ({
        question: await translateToEnglish(item.question),
        answer: await translateToEnglish(item.answer),
      }))
    );

    const analysisPrompt = `${englishRequest}${sourceMaterials.length ? `\n\nUser supplied visual/reference materials: ${sourceMaterials.map(x => `${x.name} (${x.type})`).join(", ")}. Treat these as supporting context, not verbatim typed client requirements.` : ""}`;
    const rawAnalysis = await analyzeRequest(analysisPrompt, undefined, attachments);
    const sanitized = sanitizeAIOutput(rawAnalysis);
    const { analysis, report } = validateEvidence(sanitized, englishRequest);
    const { analysis: finalAnalysis, gaps } = findMissing(analysis, englishRequest);

    const approvedScopeText = [
      "\n\nUSER-APPROVED SCOPE (separate from original client evidence)",
      ...approvedFeatures.map(feature => `- ${feature}`),
      ...(clarificationAnswers.length
        ? ["\nUSER CLARIFICATION ANSWERS", ...englishClarificationAnswers.map((item: any) => `- ${item.question}: ${item.answer}`)]
        : [])
    ].join("\n");

    const { brief, checklist } = generateBrief(finalAnalysis, englishRequest, gaps.prioritizedQuestions);
    brief.text += `\n\nApproved scope\n${approvedFeatures.map(feature => `- ${feature}`).join("\n")}`;
    if (clarificationAnswers.length) {
      brief.text += `\n\nUser clarification answers\n${clarificationAnswers.map((item: any) => `- ${item.question}: ${item.answer}`).join("\n")}`;
    }

    const storedAnalysis = {
      ...finalAnalysis,
      approvedFeatures,
      clarificationAnswers: englishClarificationAnswers,
      originalClarificationAnswers: clarificationAnswers,
      englishRequest,
      sourceMaterials,
      approvedScopeNote: "These features were explicitly selected by the user. They are not quotations from the original client request."
    };

    const { workspaceId } = await getOrCreateWorkspace();

    const { data: project, error: projectError } = await supabaseAdmin
      .from("projects")
      .insert({
        workspace_id: workspaceId,
        name: projectName(originalRequest),
        description: originalRequest.slice(0, 500),
        original_request: originalRequest,
        status: "planning"
      })
      .select("id")
      .single();

    if (projectError || !project?.id) {
      console.error("[api/finalize] Project save failed:", projectError);
      return NextResponse.json({ success: false, error: "Could not save the project." }, { status: 500 });
    }

    projectId = project.id;

    const { data: savedAnalysis, error: analysisError } = await supabaseAdmin
      .from("analyses")
      .insert({
        project_id: projectId,
        source: "ai",
        original_request: originalRequest,
        analysis: storedAnalysis,
        prioritized_questions: gaps.prioritizedQuestions,
        brief,
        checklist,
        validation: report
      })
      .select("id")
      .single();

    if (analysisError || !savedAnalysis?.id) {
      console.error("[api/finalize] Analysis save failed:", analysisError);
      const { error: rollbackError } = await supabaseAdmin
        .from("projects")
        .delete()
        .eq("id", projectId)
        .eq("workspace_id", workspaceId);

      if (rollbackError) console.error("[api/finalize] Rollback failed:", rollbackError);
      return NextResponse.json({ success: false, error: "The project could not be fully saved." }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      source: "ai",
      originalRequest,
      englishRequest,
      analysis: storedAnalysis,
      prioritizedQuestions: gaps.prioritizedQuestions,
      brief,
      checklist,
      validation: report,
      projectId,
      analysisId: savedAnalysis.id,
      generatedAt: new Date().toISOString(),
      approvedScopeText
    });
  } catch (error) {
    if (error instanceof AIUnavailableError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }

    console.error("[api/finalize] Finalization failed:", error);

    if (projectId) {
      await supabaseAdmin.from("projects").delete().eq("id", projectId);
    }

    return NextResponse.json({ success: false, error: "Unable to finalize the project. Please try again." }, { status: 500 });
  }
}
