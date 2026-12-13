import { NextResponse } from "next/server";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await context.params;
    const { workspaceId } = await getOrCreateWorkspace();

    const { data: project } = await supabaseAdmin
      .from("projects")
      .select("id")
      .eq("id", projectId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const { data: runs, error } = await supabaseAdmin
      .from("studio_runs")
      .select("*")
      .eq("project_id", projectId)
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const runIds = (runs || []).map(run => run.id);
    let files: any[] = [];

    if (runIds.length) {
      const result = await supabaseAdmin
        .from("studio_files")
        .select("*")
        .in("run_id", runIds)
        .order("path");

      if (result.error) throw result.error;
      files = result.data || [];
    }

    return NextResponse.json({
      success: true,
      runs: (runs || []).map(run => ({
        ...run,
        files: files.filter(file => file.run_id === run.id)
      }))
    });
  } catch (error) {
    console.error("[studio/project-load]", error);
    return NextResponse.json(
      { error: "Could not load development workspace." },
      { status: 500 }
    );
  }
}
