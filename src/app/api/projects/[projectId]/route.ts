import { NextResponse } from "next/server";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await context.params;

    if (!projectId) {
      return NextResponse.json(
        { success: false, error: "Project ID is required." },
        { status: 400 }
      );
    }

    const { workspaceId } = await getOrCreateWorkspace();

    // Verify that this project belongs to the current workspace.
    const { data: project, error: projectError } = await supabaseAdmin
      .from("projects")
      .select("id, name")
      .eq("id", projectId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (projectError) throw projectError;

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found in this workspace." },
        { status: 404 }
      );
    }

    // Remove generated source files before their development runs.
    const { data: runs, error: runsLookupError } = await supabaseAdmin
      .from("studio_runs")
      .select("id")
      .eq("project_id", projectId)
      .eq("workspace_id", workspaceId);

    if (runsLookupError) throw runsLookupError;

    const runIds = (runs || []).map(run => run.id);

    if (runIds.length) {
      const { error: filesError } = await supabaseAdmin
        .from("studio_files")
        .delete()
        .in("run_id", runIds);

      if (filesError) throw filesError;

      const { error: runsError } = await supabaseAdmin
        .from("studio_runs")
        .delete()
        .eq("project_id", projectId)
        .eq("workspace_id", workspaceId);

      if (runsError) throw runsError;
    }

    // Remove the project's saved analyses.
    const { error: analysesError } = await supabaseAdmin
      .from("analyses")
      .delete()
      .eq("project_id", projectId);

    if (analysesError) throw analysesError;

    // Finally remove the project itself.
    const { error: deleteError } = await supabaseAdmin
      .from("projects")
      .delete()
      .eq("id", projectId)
      .eq("workspace_id", workspaceId);

    if (deleteError) throw deleteError;

    return NextResponse.json({
      success: true,
      deletedProjectId: projectId,
      message: "Project and its saved development history were deleted."
    });
  } catch (error) {
    console.error("[api/projects/delete]", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "Could not delete this project."
      },
      { status: 500 }
    );
  }
}
