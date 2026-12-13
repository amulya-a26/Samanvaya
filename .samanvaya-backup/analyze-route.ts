import { NextResponse } from "next/server";
import type {
  AnalyzeErrorResponse,
  AnalyzeSuccessResponse,
  ErrorCode,
} from "@/types/aiOutput";
import { analyzeRequest, AIUnavailableError } from "@/ai/analyzeRequest";
import { sanitizeAIOutput, validateEvidence } from "@/lib/validateEvidence";
import { findMissing } from "@/lib/findMissing";
import { generateBrief } from "@/lib/generateBrief";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";
import { supabaseAdmin } from "@/lib/supabase/admin";

const MIN_LENGTH = 20;
const MAX_LENGTH = 5000;

function fail(code: ErrorCode, message: string, status: number) {
  const body: AnalyzeErrorResponse = {
    success: false,
    error: { code, message },
  };
  return NextResponse.json(body, { status });
}

function cleanInput(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function createProjectName(request: string): string {
  const firstLine = request.split("\n").find((line) => line.trim()) ?? request;
  const cleaned = firstLine
    .replace(/^(please|we need|i need|build|create|develop)\s+/i, "")
    .replace(/[.!?]+$/, "")
    .trim();

  return cleaned.length > 70
    ? `${cleaned.slice(0, 67).trim()}...`
    : cleaned || "Untitled project";
}

export async function POST(req: Request) {
  if (!(req.headers.get("content-type") || "").includes("application/json")) {
    return fail("UNSUPPORTED_MEDIA_TYPE", "Send JSON with Content-Type: application/json.", 415);
  }

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return fail("INVALID_JSON", "Request body is not valid JSON.", 400);
  }

  const raw = (body as { request?: unknown } | null)?.request;

  if (typeof raw !== "string") {
    return fail("INVALID_INPUT", 'Body must be { "request": "<client request text>" }.', 400);
  }

  const originalRequest = cleanInput(raw);

  if (originalRequest.length < MIN_LENGTH) {
    return fail("TOO_SHORT", `Please enter at least ${MIN_LENGTH} characters.`, 400);
  }

  if (originalRequest.length > MAX_LENGTH) {
    return fail("TOO_LONG", `Maximum length is ${MAX_LENGTH} characters.`, 413);
  }

  if (!/[a-zA-ZÀ-￿]{2,}/.test(originalRequest)) {
    return fail("INVALID_INPUT", "Request does not contain readable text.", 400);
  }

  let projectId: string | null = null;

  try {
    // 1. Run real Gemini analysis.
    const rawAnalysis = await analyzeRequest(originalRequest);

    // 2. Validate and structure the result.
    const sanitized = sanitizeAIOutput(rawAnalysis);
    const { analysis, report } = validateEvidence(sanitized, originalRequest);
    const { analysis: finalAnalysis, gaps } = findMissing(analysis, originalRequest);

    const { brief, checklist } = generateBrief(
      finalAnalysis,
      originalRequest,
      gaps.prioritizedQuestions,
    );

    // 3. Resolve the visitor's private workspace.
    const { workspaceId } = await getOrCreateWorkspace();

    // 4. Save the project.
    const { data: project, error: projectError } = await supabaseAdmin
      .from("projects")
      .insert({
        workspace_id: workspaceId,
        name: createProjectName(originalRequest),
        description: originalRequest.slice(0, 500),
        original_request: originalRequest,
        status: "planning",
      })
      .select("id")
      .single();

    if (projectError || !project?.id) {
      console.error("[api/analyze] Project save failed:", projectError);
      return fail("INTERNAL_ERROR", "Analysis completed, but the project could not be saved. Please retry.", 500);
    }

    projectId = project.id;

    // 5. Save the complete analysis.
    const { data: savedAnalysis, error: analysisError } = await supabaseAdmin
      .from("analyses")
      .insert({
        project_id: projectId,
        source: "ai",
        original_request: originalRequest,
        analysis: finalAnalysis,
        prioritized_questions: gaps.prioritizedQuestions,
        brief,
        checklist,
        validation: report,
      })
      .select("id")
      .single();

    if (analysisError || !savedAnalysis?.id) {
      console.error("[api/analyze] Analysis save failed:", analysisError);

      // Remove the incomplete project. Its dependent records cascade.
      const { error: rollbackError } = await supabaseAdmin
        .from("projects")
        .delete()
        .eq("id", projectId)
        .eq("workspace_id", workspaceId);

      if (rollbackError) {
        console.error("[api/analyze] Project rollback failed:", rollbackError);
      }

      return fail("INTERNAL_ERROR", "The project could not be fully saved. Please try again.", 500);
    }

    // 6. Return the AI result and persistent database IDs.
    const response: AnalyzeSuccessResponse & {
      projectId: string;
      analysisId: string;
    } = {
      success: true,
      source: "ai",
      notice: null,
      originalRequest,
      analysis: finalAnalysis,
      prioritizedQuestions: gaps.prioritizedQuestions,
      brief,
      checklist,
      validation: report,
      generatedAt: new Date().toISOString(),
      projectId: project.id,
      analysisId: savedAnalysis.id,
    };

    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof AIUnavailableError) {
      const code: ErrorCode =
        error.status === 429 ? "RATE_LIMITED" : "AI_UNAVAILABLE";

      return fail(code, error.message, error.status);
    }

    console.error("[api/analyze] Unexpected error:", error);

    return fail(
      "INTERNAL_ERROR",
      "Something went wrong while analysing or saving the request.",
      500,
    );
  }
}

export async function GET() {
  return NextResponse.json({
    endpoint: "/api/analyze",
    method: "POST",
    provider: "Google Gemini",
    persistence: "Supabase",
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
}
