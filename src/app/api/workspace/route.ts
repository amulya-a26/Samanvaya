import { connection, NextResponse } from "next/server";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";

export async function GET() {
  await connection();

  try {
    const workspace = await getOrCreateWorkspace();

    return NextResponse.json({
      success: true,
      workspaceId: workspace.workspaceId,
      created: workspace.created,
    });
  } catch (error) {
    console.error("[api/workspace]", error);

    return NextResponse.json(
      {
        success: false,
        error: "Could not initialize your workspace.",
      },
      { status: 500 }
    );
  }
}
