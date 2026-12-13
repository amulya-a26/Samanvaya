import { connection, NextResponse } from "next/server";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  await connection();

  try {
    const { workspaceId } = await getOrCreateWorkspace();

    const { data: projects, error: projectsError } = await supabaseAdmin
      .from("projects")
      .select(
        "id, name, description, status, original_request, created_at, updated_at"
      )
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false });

    if (projectsError) {
      console.error("[api/projects] Project lookup failed:", projectsError);
      return NextResponse.json(
        { success: false, error: "Could not load projects." },
        { status: 500 }
      );
    }

    if (!projects?.length) {
      return NextResponse.json({ success: true, projects: [], count: 0 });
    }

    const projectIds = projects.map((project) => project.id);

    const { data: analyses, error: analysesError } = await supabaseAdmin
      .from("analyses")
      .select(
        "id, project_id, source, created_at, original_request, analysis, prioritized_questions, brief, checklist, validation"
      )
      .in("project_id", projectIds)
      .order("created_at", { ascending: false });

    if (analysesError) {
      console.error("[api/projects] Analysis lookup failed:", analysesError);
      return NextResponse.json(
        { success: false, error: "Could not load project analyses." },
        { status: 500 }
      );
    }

    const historyByProject = new Map<string, NonNullable<typeof analyses>>();

    for (const analysis of analyses ?? []) {
      const history = historyByProject.get(analysis.project_id) ?? [];
      history.push(analysis);
      historyByProject.set(analysis.project_id, history);
    }

    const result = projects.map((project) => {
      const analysisHistory = historyByProject.get(project.id) ?? [];

      return {
        ...project,
        latestAnalysis: analysisHistory[0] ?? null,
        analysisHistory,
        analysisCount: analysisHistory.length,
      };
    });

    return NextResponse.json({
      success: true,
      projects: result,
      count: result.length,
    });
  } catch (error) {
    console.error("[api/projects] Unexpected error:", error);

    return NextResponse.json(
      { success: false, error: "Could not load your workspace projects." },
      { status: 500 }
    );
  }
}
