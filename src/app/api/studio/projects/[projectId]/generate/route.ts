import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getOrCreateWorkspace } from "@/lib/supabase/workspace";
import { supabaseAdmin } from "@/lib/supabase/admin";

const MAX_FILES = 30;
const MAX_FILE_SIZE = 80_000;

function getBriefText(value: any): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value.text === "string") return value.text;
  return JSON.stringify(value, null, 2);
}

function safePath(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  if (value.length > 180) return false;
  if (value.startsWith("/") || value.includes("\\") || value.includes("..")) return false;
  return /^[a-zA-Z0-9_./@-]+$/.test(value);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  let runId: string | null = null;

  try {
    const { projectId } = await context.params;
    const body = await request.json();
    const platform = String(body.platform || "web");
    const instruction = String(body.instruction || "Create the first complete implementation.");

    const allowedPlatforms = ["web", "mobile", "backend", "iot-ai", "desktop"];
    if (!allowedPlatforms.includes(platform)) {
      return NextResponse.json({ error: "Unsupported project platform." }, { status: 400 });
    }

    const { workspaceId } = await getOrCreateWorkspace();

    const { data: project, error: projectError } = await supabaseAdmin
      .from("projects")
      .select("id, name, description, original_request")
      .eq("id", projectId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found in this workspace." }, { status: 404 });
    }

    const { data: latestAnalysis, error: analysisError } = await supabaseAdmin
      .from("analyses")
      .select("id, original_request, analysis, prioritized_questions, brief, checklist")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (analysisError) throw new Error(analysisError.message);

    const brief = getBriefText(latestAnalysis?.brief);
    if (!brief.trim()) {
      return NextResponse.json({
        error: "This project does not have a finalized project brief yet. Complete Brief Builder first."
      }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "AI service is not configured." }, { status: 500 });
    }

    const { data: run, error: runError } = await supabaseAdmin
      .from("studio_runs")
      .insert({
        workspace_id: workspaceId,
        project_id: projectId,
        name: `${project.name} development`,
        platform,
        status: "generating"
      })
      .select("id")
      .single();

    if (runError || !run) throw new Error(runError?.message || "Could not create development run.");
    runId = run.id;

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const prompt = `
You are the autonomous software architect and senior engineering team of SAMANVAYA.

Create a real multi-file starter application from the finalized project brief below.

PROJECT NAME: ${project.name}
TARGET PLATFORM: ${platform}
DEVELOPER INSTRUCTION: ${instruction}

FINALIZED SAMANVAYA PROJECT BRIEF:
${brief}

LATEST STRUCTURED ANALYSIS:
${JSON.stringify(latestAnalysis?.analysis || {}, null, 2)}

Your response must be valid JSON with this exact shape:
{
  "name": "Project name",
  "platform": "${platform}",
  "architecture": {
    "summary": "Architecture overview",
    "stack": ["technology"],
    "modules": ["module"],
    "decisions": ["decision"]
  },
  "commands": ["safe local development command"],
  "notes": ["assumption or setup note"],
  "files": [
    {
      "path": "relative/path/to/file",
      "language": "typescript",
      "content": "complete source code"
    }
  ]
}

Rules:
- Generate a coherent multi-file project, not a single HTML page.
- Preserve the brief's requirements, modules, roles, workflows and acceptance criteria.
- For web, prefer a Next.js App Router TypeScript project.
- For React projects, use "lucide-react": "^1.89.0" when icons are needed.
- Never invent package names or version numbers. Use only known published versions.
- Ensure package.json dependencies are valid and compatible with the selected framework.
- For mobile, prefer an Expo React Native TypeScript project.
- For backend, create a documented API service and validation layer.
- For IoT/AI, create firmware/integration interfaces, telemetry models and a dashboard where relevant.
- For desktop, prefer a Tauri or Electron application structure and explain native build prerequisites.
- Include a README, architecture documentation, environment example with placeholder values, and meaningful source files.
- Do not invent API keys, credentials or real external service connections.
- Do not claim that generated integrations are connected when they are not.
- Use safe relative file paths only. Never generate secrets, executable install scripts or destructive shell commands.
- Include no more than ${MAX_FILES} files in this first generation.
- Make files consistent with one another and provide complete file contents.
- Return JSON only. No Markdown fences.
`;

    // Ask Gemini to return structured JSON instead of relying on prompt instructions alone.
    async function generateProject(extraInstruction = "") {
      const result = await ai.models.generateContent({
        model,
        contents: extraInstruction
          ? `${prompt}\n\nIMPORTANT CORRECTION:\n${extraInstruction}`
          : prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2
        }
      });

      const raw = (result.text || "")
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      if (!raw) {
        throw new Error("Gemini returned an empty project response.");
      }

      // Extract the outer JSON object if the model adds surrounding text.
      const firstBrace = raw.indexOf("{");
      const lastBrace = raw.lastIndexOf("}");

      if (firstBrace === -1 || lastBrace <= firstBrace) {
        throw new Error("Gemini did not return a valid JSON object.");
      }

      return JSON.parse(raw.slice(firstBrace, lastBrace + 1));
    }

    let generated: any;

    try {
      generated = await generateProject();
    } catch (firstError) {
      console.error("Initial Gemini JSON parsing failed:", firstError);

      // Retry only when the response is malformed. Normal generation has no extra retry delay.
      generated = await generateProject(
        "Your previous response was invalid JSON. Regenerate the complete project. " +
        "Return strictly valid JSON. Escape every double quote and backslash inside " +
        "file content correctly. Represent line breaks inside strings using \\n. " +
        "Do not use Markdown fences or text outside the JSON object."
      );
    }

    if (!Array.isArray(generated.files) || generated.files.length === 0) {
      throw new Error("The AI did not return a project file manifest.");
    }

    if (generated.files.length > MAX_FILES) {
      throw new Error(`The AI returned too many files. Limit: ${MAX_FILES}.`);
    }

    const seen = new Set<string>();
    const files = generated.files.map((file: any) => {
      if (!safePath(file.path)) throw new Error("The AI returned an unsafe file path.");
      if (seen.has(file.path)) throw new Error("The AI returned duplicate file paths.");
      seen.add(file.path);

      let content = String(file.content ?? "");

      // Normalize the icon dependency to the version installed in SAMANVAYA.
      if (file.path === "package.json") {
        const pkg = JSON.parse(content);
        if (pkg.dependencies?.["lucide-react"]) {
          pkg.dependencies["lucide-react"] = "^1.89.0";
        }
        if (pkg.devDependencies?.["lucide-react"]) {
          pkg.devDependencies["lucide-react"] = "^1.89.0";
        }
        content = JSON.stringify(pkg, null, 2);
      }
      if (content.length > MAX_FILE_SIZE) {
        throw new Error(`File is too large: ${file.path}`);
      }

      return {
        run_id: runId,
        path: file.path,
        content,
        language: String(file.language || "text").slice(0, 40)
      };
    });

    const architecture = generated.architecture || {};
    const commands = Array.isArray(generated.commands) ? generated.commands : [];
    const notes = Array.isArray(generated.notes) ? generated.notes : [];

    const { error: filesError } = await supabaseAdmin
      .from("studio_files")
      .insert(files);

    if (filesError) throw new Error(filesError.message);

    const { error: updateError } = await supabaseAdmin
      .from("studio_runs")
      .update({
        name: String(generated.name || project.name).slice(0, 160),
        status: "generated",
        architecture,
        commands,
        notes,
        updated_at: new Date().toISOString()
      })
      .eq("id", runId);

    if (updateError) throw new Error(updateError.message);

    return NextResponse.json({
      success: true,
      runId,
      projectId,
      name: generated.name || project.name,
      platform,
      architecture,
      commands,
      notes,
      files: files.map((file: {
        path: string;
        language: string;
        content: string;
      }) => ({
        path: file.path,
        language: file.language,
        content: file.content
      }))
    });
  } catch (error) {
    console.error("[studio/project-generate]", error);

    if (runId) {
      await supabaseAdmin
        .from("studio_runs")
        .update({
          status: "failed",
          error: error instanceof Error ? error.message : "Generation failed",
          updated_at: new Date().toISOString()
        })
        .eq("id", runId);
    }

    return NextResponse.json({
      error: error instanceof Error ? error.message : "Project generation failed."
    }, { status: 500 });
  }
}
