"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import WebContainerPreview from "@/components/studio/webcontainer-preview";
import QualityIntelligence from "@/components/studio/quality-intelligence";
import JSZip from "jszip";
import {
  ArrowLeft, Bot, CheckCircle2, ChevronRight, Code2, Copy,
  Download, FileCode2, Folder, FolderOpen, History, Loader2,
  Monitor, Play, RefreshCw, Send, Smartphone, Sparkles,
  Terminal, AlertCircle, Layers, FileText, Trash2, ShieldCheck
} from "lucide-react";

type Project = {
  id: string;
  name: string;
  description?: string | null;
  original_request?: string | null;
  latestAnalysis?: {
    brief?: { text?: string } | string | null;
    original_request?: string;
    originalRequest?: string;
  } | null;
  analysisHistory?: Array<{
    brief?: { text?: string } | string | null;
    original_request?: string;
  }>;
};

type StudioFile = {
  id?: string;
  path: string;
  language: string;
  content: string;
};

type StudioRun = {
  id: string;
  name: string;
  platform: string;
  status: string;
  architecture?: {
    summary?: string;
    stack?: string[];
    modules?: string[];
    decisions?: string[];
  };
  commands?: string[];
  notes?: string[];
  files?: StudioFile[];
  created_at?: string;
};

const platforms = [
  { value: "web", label: "Web application" },
  { value: "mobile", label: "Mobile application" },
  { value: "backend", label: "Backend / API" },
  { value: "iot-ai", label: "IoT / AI application" },
  { value: "desktop", label: "Desktop application" }
];

function getBrief(project?: Project | null) {
  if (!project) return "";
  const record = project.latestAnalysis || project.analysisHistory?.[0];
  const brief = record?.brief;

  if (typeof brief === "string") return brief;
  if (brief && typeof brief.text === "string") return brief.text;

  return record?.original_request ||
    (record as { originalRequest?: string } | undefined)?.originalRequest ||
    project.original_request ||
    project.description ||
    "";
}

function languageLabel(language: string) {
  return language || "text";
}

export default function DevelopmentStudio() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [platform, setPlatform] = useState("web");
  const [instruction, setInstruction] = useState("");
  const [runs, setRuns] = useState<StudioRun[]>([]);
  const [activeRun, setActiveRun] = useState<StudioRun | null>(null);
  const [selectedPath, setSelectedPath] = useState("");
  const [editedContent, setEditedContent] = useState("");
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingRuns, setLoadingRuns] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [panel, setPanel] = useState<"editor" | "preview" | "architecture" | "history" | "quality">("editor");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  const selectedProject = projects.find(p => p.id === projectId);
  const brief = getBrief(selectedProject);

  const selectedFile = useMemo(
    () => activeRun?.files?.find(file => file.path === selectedPath) || null,
    [activeRun, selectedPath]
  );

  const folders = useMemo(() => {
    const paths = (activeRun?.files || []).map(file => file.path);
    return [...new Set(paths.map(path => {
      const parts = path.split("/");
      return parts.length > 1 ? parts.slice(0, -1).join("/") : "root";
    }))];
  }, [activeRun]);

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true);
    try {
      const response = await fetch("/api/projects");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load projects.");
      setProjects(data.projects || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load projects.");
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  const loadRuns = useCallback(async (id: string) => {
    if (!id) return;
    setLoadingRuns(true);
    setError("");

    try {
      const response = await fetch(`/api/studio/projects/${id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load development history.");

      const loadedRuns: StudioRun[] = data.runs || [];
      setRuns(loadedRuns);

      if (loadedRuns.length > 0) {
        const latest = loadedRuns[0];
        setActiveRun(latest);
        const firstFile = latest.files?.[0];
        setSelectedPath(firstFile?.path || "");
        setEditedContent(firstFile?.content || "");
      } else {
        setActiveRun(null);
        setSelectedPath("");
        setEditedContent("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load development history.");
    } finally {
      setLoadingRuns(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (projectId) loadRuns(projectId);
  }, [projectId, loadRuns]);

  async function deleteSelectedProject() {
    if (!projectId || !selectedProject || deletingProject) return;

    const confirmed = window.confirm(
      `Permanently delete "${selectedProject.name}"?\\n\\nThis will delete its saved brief, analyses, development runs and generated source files. This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingProject(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE"
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Project deletion failed.");
      }

      setProjects(previous => previous.filter(project => project.id !== projectId));
      setProjectId("");
      setRuns([]);
      setActiveRun(null);
      setSelectedPath("");
      setEditedContent("");
      setPanel("editor");
      setNotice(`Deleted "${selectedProject.name}" and its saved development history.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete project.");
    } finally {
      setDeletingProject(false);
    }
  }

  function chooseFile(file: StudioFile) {
    setSelectedPath(file.path);
    setEditedContent(file.content);
    setPanel("editor");
  }

  function chooseRun(run: StudioRun) {
    setActiveRun(run);
    const first = run.files?.[0];
    setSelectedPath(first?.path || "");
    setEditedContent(first?.content || "");
    setPanel("editor");
  }

  async function generateProject() {
    if (!projectId) {
      setError("Choose a saved project first.");
      return;
    }

    if (!brief.trim()) {
      setError("This project needs a finalized brief. Complete Brief Builder first.");
      return;
    }

    setGenerating(true);
    setError("");
    setNotice("SAMANVAYA is planning and generating your project files.");

    try {
      const response = await fetch(`/api/studio/projects/${projectId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          instruction: instruction.trim() || "Create the complete first implementation from the finalized project brief."
        })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Project generation failed.");
      }

      const newRun: StudioRun = {
        id: data.runId,
        name: data.name,
        platform: data.platform,
        status: "generated",
        architecture: data.architecture,
        commands: data.commands,
        notes: data.notes,
        files: data.files || [],
        created_at: new Date().toISOString()
      };

      setRuns(previous => [newRun, ...previous.filter(run => run.id !== newRun.id)]);
      setActiveRun(newRun);

      const first = newRun.files?.[0];
      setSelectedPath(first?.path || "");
      setEditedContent(first?.content || "");
      setInstruction("");
      setPanel("editor");
      setNotice(`Generated ${newRun.files?.length || 0} project files successfully.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Project generation failed.");
      setNotice("");
    } finally {
      setGenerating(false);
    }
  }


  async function saveFile() {
    if (!selectedFile || !activeRun || !projectId) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/studio/projects/${projectId}/files`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            runId: activeRun.id,
            path: selectedFile.path,
            content: editedContent
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Could not save file.");
      }

      const updatedRun = {
        ...activeRun,
        files: activeRun.files?.map(file =>
          file.path === selectedFile.path
            ? { ...file, content: editedContent }
            : file
        )
      };

      setActiveRun(updatedRun);
      setRuns(previous =>
        previous.map(run => run.id === activeRun.id ? updatedRun : run)
      );

      setNotice(`Saved ${selectedFile.path} to Supabase.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "File save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function exportProjectZip() {
    if (!activeRun?.files?.length) return;

    try {
      const zip = new JSZip();

      activeRun.files.forEach(file => {
        const content =
          file.path === selectedPath ? editedContent : file.content;

        zip.file(file.path, content);
      });

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = `${activeRun.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "samanvaya-project"}.zip`;

      anchor.click();
      URL.revokeObjectURL(url);

      setNotice("Complete project ZIP exported successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "ZIP export failed.");
    }
  }

  function downloadFile() {
    if (!selectedFile) return;
    const blob = new Blob([editedContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = selectedFile.path.split("/").pop() || "source.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function copyFile() {
    if (!selectedFile) return;
    navigator.clipboard.writeText(editedContent);
    setNotice("File contents copied.");
  }

  const previewFile = activeRun?.files?.find(file =>
    ["index.html", "public/index.html"].includes(file.path)
  );

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100">
      <header className="h-16 border-b border-white/10 bg-[#0b1120] px-4 md:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/brief-builder" className="text-slate-400 hover:text-white">
            <ArrowLeft size={19} />
          </Link>
          <div className="h-9 w-9 rounded-xl bg-violet-600/20 text-violet-300 flex items-center justify-center">
            <Code2 size={20} />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold tracking-wide text-sm md:text-base">SAMANVAYA STUDIO</h1>
            <p className="text-[10px] text-slate-500 tracking-wider">AUTONOMOUS DEVELOPMENT WORKSPACE</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:flex items-center gap-2 text-xs text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Workspace ready
          </span>
          <button onClick={() => projectId && loadRuns(projectId)}
            disabled={!projectId || loadingRuns}
            className="p-2 rounded-lg border border-white/10 hover:bg-white/5 disabled:opacity-40"
            title="Refresh project history">
            <RefreshCw size={16} className={loadingRuns ? "animate-spin" : ""} />
          </button>
        </div>
      </header>

      <div className="p-3 md:p-5">
        <div className="mb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold mb-2">
              <Sparkles size={14} /> AI SOFTWARE ENGINEERING
            </div>
            <h2 className="text-2xl md:text-3xl font-bold">Development Workspace</h2>
            <p className="text-sm text-slate-400 mt-1">
              Turn finalized project briefs into structured, multi-file applications.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Layers size={15} />
            {activeRun ? `${activeRun.files?.length || 0} files in current run` : "No generated project yet"}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[290px_minmax(0,1fr)] gap-4">
          <aside className="rounded-2xl border border-white/10 bg-[#0d1422] overflow-hidden">
            <div className="p-4 border-b border-white/10">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Bot size={17} className="text-violet-300" /> AI Developer
              </div>
              <p className="text-xs text-slate-500 mt-1">Configure your development run.</p>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-500 block mb-2">
                  Select saved project
                </label>
                <select value={projectId}
                  onChange={e => {
                    setProjectId(e.target.value);
                    setActiveRun(null);
                    setRuns([]);
                    setError("");
                  }}
                  className="w-full rounded-xl bg-[#080d18] border border-white/10 p-3 text-sm outline-none focus:border-violet-500">
                  <option value="">Choose a project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
                {loadingProjects && <p className="text-xs text-slate-500 mt-2">Loading projects...</p>}

                <button
                  type="button"
                  onClick={deleteSelectedProject}
                  disabled={!projectId || deletingProject}
                  className="mt-2 w-full flex items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 px-3 py-2.5 text-xs font-medium text-rose-300 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-40 transition"
                >
                  {deletingProject
                    ? <Loader2 size={14} className="animate-spin" />
                    : <Trash2 size={14} />}
                  {deletingProject ? "Deleting project..." : "Delete selected project"}
                </button>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-500 block mb-2">
                  Target platform
                </label>
                <select value={platform} onChange={e => setPlatform(e.target.value)}
                  className="w-full rounded-xl bg-[#080d18] border border-white/10 p-3 text-sm outline-none focus:border-violet-500">
                  {platforms.map(item => (
                    <option key={item.value} value={item.value}>{item.label}</option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-[#080d18] border border-white/10 p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300">Finalized project brief</span>
                  {brief ? <CheckCircle2 size={14} className="text-emerald-400" /> : <AlertCircle size={14} className="text-amber-400" />}
                </div>
                <p className="text-xs text-slate-500 leading-5 line-clamp-6">
                  {brief || "Select a project with a completed Brief Builder analysis."}
                </p>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-500 block mb-2">
                  Development instructions
                </label>
                <textarea value={instruction} onChange={e => setInstruction(e.target.value)}
                  placeholder="Example: Build a responsive admin dashboard, include role-based screens and API integration interfaces..."
                  className="w-full min-h-28 rounded-xl bg-[#080d18] border border-white/10 p-3 text-sm leading-6 outline-none resize-y focus:border-violet-500" />
              </div>

              <button onClick={generateProject}
                disabled={generating || !projectId || !brief.trim()}
                className="w-full rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 p-3 text-sm font-semibold transition flex items-center justify-center gap-2">
                {generating ? <><Loader2 size={16} className="animate-spin" /> Generating files...</> :
                  <><Sparkles size={16} /> Generate application</>}
              </button>

              {error && <div className="rounded-lg bg-rose-500/10 border border-rose-400/20 p-3 text-xs text-rose-300">{error}</div>}
              {notice && <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/20 p-3 text-xs text-emerald-300">{notice}</div>}
            </div>

            <div className="border-t border-white/10 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-3">
                <History size={14} /> DEVELOPMENT HISTORY
              </div>
              {runs.length === 0 ? (
                <p className="text-xs text-slate-600">Your development runs will appear here.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {runs.map(run => (
                    <button key={run.id} onClick={() => chooseRun(run)}
                      className={`w-full text-left rounded-lg border p-3 transition ${activeRun?.id === run.id ? "border-violet-500/60 bg-violet-500/10" : "border-white/10 hover:bg-white/5"}`}>
                      <div className="text-xs font-medium truncate">{run.name}</div>
                      <div className="flex justify-between mt-2 text-[10px] text-slate-500">
                        <span>{run.platform}</span>
                        <span>{run.files?.length || 0} files</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>

          <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0d1422] overflow-hidden">
            <div className="min-h-14 px-3 md:px-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto py-2">
                {([
                  ["editor", "Code Editor", Code2],
                  ["preview", "Preview", Play],
                  ["architecture", "Architecture", Layers],
                  ["history", "Run History", History],
                  ["quality", "Quality", ShieldCheck]
                ] as const).map(([value, label, Icon]) => (
                  <button key={value} onClick={() => setPanel(value)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs whitespace-nowrap ${panel === value ? "bg-violet-600 text-white" : "text-slate-400 hover:bg-white/5"}`}>
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </div>

              {activeRun && (
                <div className="flex items-center gap-2 pb-2 md:pb-0">
                  {panel === "editor" && (
                    <>
                      <button onClick={copyFile} disabled={!selectedFile}
                        className="p-2 rounded-lg border border-white/10 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Copy file">
                        <Copy size={15} />
                      </button>
                      <button onClick={saveFile} disabled={!selectedFile || saving}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs disabled:opacity-30">
                        {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                        {saving ? "Saving..." : "Save file"}
                      </button>
                      <button onClick={downloadFile} disabled={!selectedFile}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs disabled:opacity-30">
                        <Download size={14} /> Download file
                      </button>
                    </>
                  )}
                  <button onClick={exportProjectZip}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 text-xs">
                    <Download size={14} /> Export ZIP
                  </button>
                </div>
              )}
            </div>

            {!activeRun ? (
              <div className="min-h-[65vh] flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 text-violet-300 flex items-center justify-center mb-5">
                  <Code2 size={30} />
                </div>
                <h3 className="text-xl font-bold">Your development workspace is ready</h3>
                <p className="text-sm text-slate-500 max-w-lg mt-2">
                  Select a saved project with a finalized brief and generate its application. Your source files and architecture will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="px-4 py-3 bg-[#090f1c] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{activeRun.name}</div>
                    <div className="text-[10px] text-slate-500 mt-1">
                      {activeRun.platform.toUpperCase()} · {activeRun.status.toUpperCase()} · {activeRun.files?.length || 0} FILES
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    Generated and saved
                  </span>
                </div>

                {panel === "editor" && (
                  <div className="grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] min-h-[68vh]">
                    <div className="border-b lg:border-b-0 lg:border-r border-white/10 bg-[#090f1c] p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 px-2 py-2">
                        <FolderOpen size={14} /> PROJECT FILES
                      </div>
                      {!activeRun.files?.length ? (
                        <p className="text-xs text-slate-600 p-2">No files found.</p>
                      ) : (
                        <div className="space-y-1">
                          {folders.map(folder => (
                            <div key={folder} className="pt-2">
                              <div className="flex items-center gap-2 px-2 py-1 text-[10px] text-slate-500">
                                <Folder size={12} /> {folder}
                              </div>
                              {activeRun.files?.filter(file =>
                                folder === "root" ? !file.path.includes("/") : file.path.split("/").slice(0, -1).join("/") === folder
                              ).map(file => (
                                <button key={file.path} onClick={() => chooseFile(file)}
                                  className={`w-full text-left flex items-center gap-2 px-2 py-2 rounded-lg text-xs truncate ${selectedPath === file.path ? "bg-violet-500/15 text-violet-200" : "text-slate-400 hover:bg-white/5"}`}>
                                  <FileCode2 size={13} className="shrink-0" />
                                  <span className="truncate">{file.path.split("/").pop()}</span>
                                </button>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex flex-col">
                      <div className="h-10 px-4 flex items-center justify-between border-b border-white/10 bg-[#0a101d]">
                        <div className="flex items-center gap-2 text-xs text-slate-300 min-w-0">
                          <FileText size={14} className="text-violet-300 shrink-0" />
                          <span className="truncate">{selectedPath || "Select a file"}</span>
                        </div>
                        <span className="text-[10px] text-slate-600">{selectedFile ? languageLabel(selectedFile.language) : ""}</span>
                      </div>
                      {selectedFile ? (
                        <textarea value={editedContent} onChange={e => setEditedContent(e.target.value)}
                          spellCheck={false}
                          className="flex-1 min-h-[58vh] w-full resize-y bg-[#070c15] text-emerald-100/90 p-4 md:p-5 font-mono text-xs leading-6 outline-none"
                          aria-label="Source code editor" />
                      ) : (
                        <div className="flex-1 min-h-[58vh] flex items-center justify-center text-sm text-slate-600">
                          Select a source file from the explorer.
                        </div>
                      )}
                      <div className="border-t border-white/10 px-4 py-2 text-[10px] text-slate-600 flex justify-between">
                        <span>Local editor · Changes are not yet persisted to the database</span>
                        <span>{editedContent.length.toLocaleString()} characters</span>
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className={`${panel === "preview" ? "block" : "hidden"} p-4 md:p-6 bg-[#080d18] min-h-[65vh]`}
                  aria-hidden={panel !== "preview"}
                >
                  <WebContainerPreview
                    key={activeRun.id}
                    files={activeRun.files || []}
                    projectName={activeRun.name}
                    projectId={projectId}
                    runId={activeRun.id}
                  />
                </div>

                {panel === "architecture" && (
                  <div className="p-5 md:p-7 min-h-[65vh] space-y-6">
                    <div>
                      <div className="text-xs text-violet-300 font-semibold mb-2">SYSTEM DESIGN</div>
                      <h3 className="text-xl font-bold">Project architecture</h3>
                      <p className="text-sm text-slate-400 mt-2">
                        {activeRun.architecture?.summary || "No architecture summary was returned."}
                      </p>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-white/10 p-4">
                        <h4 className="text-sm font-semibold mb-3">Technology stack</h4>
                        {(activeRun.architecture?.stack || []).map(item => (
                          <div key={item} className="text-xs text-slate-300 py-2 border-b border-white/5">{item}</div>
                        ))}
                      </div>
                      <div className="rounded-xl border border-white/10 p-4">
                        <h4 className="text-sm font-semibold mb-3">Application modules</h4>
                        {(activeRun.architecture?.modules || []).map(item => (
                          <div key={item} className="text-xs text-slate-300 py-2 border-b border-white/5">{item}</div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 p-4">
                      <h4 className="text-sm font-semibold mb-3">Architecture decisions</h4>
                      {(activeRun.architecture?.decisions || []).map((item, index) => (
                        <p key={index} className="text-xs text-slate-400 py-2 border-b border-white/5">{item}</p>
                      ))}
                    </div>
                    <div className="rounded-xl border border-white/10 p-4">
                      <h4 className="text-sm font-semibold mb-3">Development commands</h4>
                      {(activeRun.commands || []).map((item, index) => (
                        <code key={index} className="block text-xs text-emerald-300 bg-black/20 rounded-lg p-3 mb-2">{item}</code>
                      ))}
                    </div>
                    {!!activeRun.notes?.length && (
                      <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
                        <h4 className="text-sm font-semibold text-amber-200 mb-2">Setup notes</h4>
                        {activeRun.notes.map((item, index) => <p key={index} className="text-xs text-slate-400 py-1">{item}</p>)}
                      </div>
                    )}
                  </div>
                )}

                {panel === "history" && (
                  <div className="p-5 min-h-[65vh]">
                    <h3 className="text-lg font-bold mb-4">Development runs</h3>
                    <div className="space-y-3">
                      {runs.map(run => (
                        <button key={run.id} onClick={() => chooseRun(run)}
                          className={`w-full text-left rounded-xl border p-4 ${activeRun.id === run.id ? "border-violet-500/50 bg-violet-500/10" : "border-white/10 hover:bg-white/5"}`}>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-semibold">{run.name}</span>
                            <span className="text-[10px] text-emerald-300">{run.status}</span>
                          </div>
                          <div className="text-xs text-slate-500 mt-2">{run.platform} · {run.files?.length || 0} files · {run.created_at ? new Date(run.created_at).toLocaleString() : "Date unavailable"}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <QualityIntelligence
                  files={activeRun.files || []}
                  runId={activeRun.id}
                  visible={panel === "quality"}
                />
              </>
            )}
          </section>
        </div>
      </div>

      <footer className="px-5 pb-5 text-center text-[10px] text-slate-600">
        Generated source files are stored in your workspace. Quality Intelligence performs static checks; build, test execution and deployment are separate verification steps.
      </footer>
    </main>
  );
}
