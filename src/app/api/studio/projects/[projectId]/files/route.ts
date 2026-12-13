import { NextResponse } from "next/server";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function PUT(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await context.params;
    const body = await request.json();

    const runId = String(body.runId || "");
    const path = String(body.path || "");
    const content = body.content;

    if (!runId || !path || typeof content !== "string") {
      return NextResponse.json(
        { error: "Run ID, file path and file content are required." },
        { status: 400 }
      );
    }

    if (content.length > 80000) {
      return NextResponse.json(
        { error: "File exceeds the 80 KB content limit." },
        { status: 413 }
      );
    }

    const { workspaceId } = await getOrCreateWorkspace();

    const { data: run, error: runError } = await supabaseAdmin
      .from("studio_runs")
      .select("id")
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

    const { data: savedFile, error: saveError } = await supabaseAdmin
      .from("studio_files")
      .update({
        content,
        updated_at: new Date().toISOString()
      })
      .eq("run_id", runId)
      .eq("path", path)
      .select("id, path, language, updated_at")
      .maybeSingle();

    if (saveError) throw new Error(saveError.message);

    if (!savedFile) {
      return NextResponse.json(
        { error: "File not found in this development run." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      file: savedFile
    });
  } catch (error) {
    console.error("[studio/file-save]", error);

    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : "Could not save the source file."
      },
      { status: 500 }
    );
  }
}
