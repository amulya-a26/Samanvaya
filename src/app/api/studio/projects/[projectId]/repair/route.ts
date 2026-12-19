import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { validateStudioFileSet } from "@/lib/studio/validate-project-files";

const MAX_REPAIRS = 3;
const MAX_FILE_SIZE = 80000;
const MAX_TOTAL_SOURCE = 160000;
const MAX_CHANGED_FILES = 8;
const MAX_PROJECT_FILES = 40;

function safePath(path: unknown): path is string {
  if (typeof path !== "string" || !path.trim()) return false;
  if (path.length > 240 || path.startsWith("/") || path.includes("\\")) return false;

  const parts = path.split("/");
  return parts.every(part =>
    part.length > 0 &&
    part !== "." &&
    part !== ".." &&
    /^[a-zA-Z0-9_.@-]+$/.test(part)
  );
}

function parseJson(raw: string) {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  return JSON.parse(cleaned);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await context.params;
    const body = await request.json();

    const runId = String(body.runId || "");
    const errorText = String(body.error || "").slice(0, 12000);
    const logText = String(body.logs || "").slice(-12000);

    if (!runId || !errorText.trim()) {
      return NextResponse.json(
        { error: "A development run and build error are required." },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "Gemini AI is not configured on the server." },
        { status: 503 }
      );
    }

    const { workspaceId } = await getOrCreateWorkspace();

    const { data: run, error: runError } = await supabaseAdmin
      .from("studio_runs")
      .select("id, repair_count, name, platform")
      .eq("id", runId)
      .eq("project_id", projectId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (runError) throw new Error(runError.message);

    if (!run) {
      return NextResponse.json(
        { error: "Development run not found in this workspace." },
        { status: 404 }
      );
    }

    const repairCount = Number(run.repair_count || 0);

    if (repairCount >= MAX_REPAIRS) {
      return NextResponse.json(
        { error: "The three-repair limit has been reached." },
        { status: 429 }
      );
    }

    const { data: files, error: filesError } = await supabaseAdmin
      .from("studio_files")
      .select("path, language, content")
      .eq("run_id", runId)
      .order("path");

    if (filesError) throw new Error(filesError.message);
    if (!files?.length) throw new Error("No source files were found.");

    const totalSize = files.reduce(
      (sum, file) => sum + String(file.content || "").length,
      0
    );

    if (totalSize > MAX_TOTAL_SOURCE) {
      return NextResponse.json(
        { error: "Project source exceeds the repair context limit." },
        { status: 413 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const prompt = `
You are SAMANVAYA's autonomous senior debugging engineer.

Your responsibility is to repair the actual application, not merely explain errors.

PROJECT: ${run.name}
PLATFORM: ${run.platform}
ATTEMPT: ${repairCount + 1} of ${MAX_REPAIRS}

BUILD ERROR:
${errorText}

TERMINAL LOGS:
${logText}

CURRENT PROJECT FILES:
${JSON.stringify(files)}

Return JSON only:
{
  "diagnosis": "Root cause and repair explanation",
  "changes": [
    {
      "path": "relative/path/to/file",
      "language": "typescript",
      "content": "complete file contents",
      "reason": "Reason for this change"
    }
  ]
}

REPAIR RULES:
- Fix the reported root cause.
- You MAY modify existing files.
- You MAY CREATE missing files when necessary to fix imports or dependencies.
- Return complete file contents, never partial snippets.
- Preserve the existing design, features, architecture and project requirements.
- Check imports and related files before choosing repairs.
- Do not create duplicate paths.
- Never delete existing files.
- Do not modify unrelated working functionality.
- Never add secrets, credentials or destructive commands.
- Never claim unconnected integrations work.
- Maximum ${MAX_CHANGED_FILES} changed or newly created files.
- Maximum ${MAX_FILE_SIZE} characters per file.
- Never exceed ${MAX_PROJECT_FILES} total project files.
- Use safe relative file paths.
- If no safe repair is possible, return an empty changes array and explain why.
- Return valid JSON only, without Markdown fences.
`;

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.1
      }
    });

    const generated = parseJson(response.text || "");

    if (
      !Array.isArray(generated.changes) ||
      generated.changes.length === 0 ||
      generated.changes.length > MAX_CHANGED_FILES
    ) {
      return NextResponse.json(
        {
          success: false,
          diagnosis: String(generated.diagnosis || "No safe repair identified."),
          error: "Gemini could not produce a valid repair."
        },
        { status: 422 }
      );
    }

    const existing = new Map(files.map(file => [file.path, file]));
    const seen = new Set<string>();

    const changes: Array<{
      run_id: string;
      path: string;
      content: string;
      language: string;
      reason: string;
    }> = generated.changes.map((change: {
      path: string;
      language?: string;
      content: string;
      reason?: string;
    }) => {
      if (
        !safePath(change.path) ||
        seen.has(change.path) ||
        typeof change.content !== "string" ||
        change.content.length > MAX_FILE_SIZE
      ) {
        throw new Error("Gemini returned an invalid or unsafe file change.");
      }

      seen.add(change.path);

      return {
        run_id: runId,
        path: change.path,
        content: change.content,
        language: String(
          change.language ||
          existing.get(change.path)?.language ||
          "text"
        ).slice(0, 40),
        reason: String(change.reason || "AI source repair").slice(0, 500)
      };
    });

    const newFileCount = changes.filter(change =>
      !existing.has(change.path)
    ).length;

    if (files.length + newFileCount > MAX_PROJECT_FILES) {
      throw new Error("The repair would exceed the project file limit.");
    }

    const resultingFiles = new Map(
      files.map(file => [file.path, String(file.content || "")])
    );

    for (const change of changes) {
      resultingFiles.set(change.path, change.content);
    }

    validateStudioFileSet(
      Array.from(resultingFiles, ([path, content]) => ({ path, content })),
      {
        maxFiles: MAX_PROJECT_FILES,
        maxFileSize: MAX_FILE_SIZE
      }
    );

    const resultingSize = files.reduce(
      (sum, file) => sum + String(file.content || "").length,
      0
    ) + changes.reduce((sum, change) => {
      const previous = existing.get(change.path);
      return sum + change.content.length -
        String(previous?.content || "").length;
    }, 0);

    if (resultingSize > MAX_TOTAL_SOURCE) {
      throw new Error("The repaired project exceeds the source-size limit.");
    }

    // Save all changes in one database upsert.
    const { error: saveError } = await supabaseAdmin
      .from("studio_files")
      .upsert(
        changes.map(({ run_id, path, content, language }) => ({
          run_id,
          path,
          content,
          language,
          updated_at: new Date().toISOString()
        })),
        { onConflict: "run_id,path" }
      );

    if (saveError) throw new Error(saveError.message);

    const { error: updateError } = await supabaseAdmin
      .from("studio_runs")
      .update({
        repair_count: repairCount + 1,
        status: "generated",
        error: null,
        updated_at: new Date().toISOString()
      })
      .eq("id", runId)
      .eq("project_id", projectId)
      .eq("workspace_id", workspaceId);

    if (updateError) throw new Error(updateError.message);

    return NextResponse.json({
      success: true,
      diagnosis: String(generated.diagnosis || "Source files repaired."),
      repairCount: repairCount + 1,
      changes: changes.map(({ path, content, language, reason }) => ({
        path,
        content,
        language,
        reason
      }))
    });
  } catch (error) {
    console.error("[studio/repair]", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "The AI repair could not be completed."
      },
      { status: 500 }
    );
  }
}
