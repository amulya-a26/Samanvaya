"use client";

import { useEffect, useId, useRef, useState } from "react";
import { type WebContainer, type FileSystemTree } from "@webcontainer/api";
import {
  acquireWebContainer,
  getInstalledDependenciesFingerprint,
  getMountedProjectFiles,
  isRuntimeOwner,
  releaseWebContainer,
  setInstalledDependenciesFingerprint
} from "@/lib/studio/webcontainer-runtime";
import { validateStudioFileSet } from "@/lib/studio/validate-project-files";
import {
  Play, Loader2, Monitor, Terminal, AlertCircle,
  CheckCircle2, Sparkles, Wrench, RefreshCw
} from "lucide-react";

type StudioFile = {
  path: string;
  content: string;
  language: string;
};

type Props = {
  files: StudioFile[];
  projectName: string;
  projectId: string;
  runId: string;
};

type RepairResult = {
  success: boolean;
  diagnosis?: string;
  repairCount?: number;
  changes?: Array<{
    path: string;
    content: string;
    language: string;
    reason?: string;
  }>;
  error?: string;
};

function validateProjectFiles(files: StudioFile[]) {
  validateStudioFileSet(files, { maxFiles: 40, maxFileSize: 80_000 });

  if (!Array.isArray(files) || files.length === 0) {
    throw new Error("The project has no files to execute.");
  }

  if (files.length > 40) {
    throw new Error("The project exceeds the 40-file execution limit.");
  }

  const paths = new Set<string>();
  const pathTypes = new Map<string, "file" | "directory">();

  for (const file of files) {
    if (!file || typeof file.path !== "string" ||
        typeof file.content !== "string") {
      throw new Error("A project file has an invalid path or content.");
    }

    const normalized = file.path;
    const parts = normalized.split("/");

    if (
      !normalized ||
      normalized.length > 180 ||
      normalized.startsWith("/") ||
      normalized.includes("\\") ||
      !/^[a-zA-Z0-9_./@-]+$/.test(normalized) ||
      parts.some(part => !part || part === "." || part === "..")
    ) {
      throw new Error(`Unsafe or invalid project file path: ${normalized}`);
    }

    if (paths.has(normalized)) {
      throw new Error(`Duplicate project file: ${normalized}`);
    }

    if (file.content.length > 80_000) {
      throw new Error(`Project file exceeds the 80 KB limit: ${normalized}`);
    }

    paths.add(normalized);

    for (let i = 1; i < parts.length; i++) {
      const parent = parts.slice(0, i).join("/");
      if (pathTypes.get(parent) === "file") {
        throw new Error(`File/folder conflict: ${parent}`);
      }
      pathTypes.set(parent, "directory");
    }

    if (pathTypes.get(normalized) === "directory") {
      throw new Error(`File/folder conflict: ${normalized}`);
    }

    pathTypes.set(normalized, "file");
  }

  const packageFile = files.find(file => file.path === "package.json");

  if (!packageFile) {
    throw new Error("This project has no package.json.");
  }

  let manifest: any;

  try {
    manifest = JSON.parse(packageFile.content);
  } catch {
    throw new Error("package.json contains invalid JSON.");
  }

  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error("package.json must contain a JSON object.");
  }

  if (
    !manifest.scripts ||
    typeof manifest.scripts !== "object" ||
    typeof manifest.scripts.dev !== "string" ||
    !manifest.scripts.dev.trim()
  ) {
    throw new Error("package.json must define a non-empty development script.");
  }

  for (const field of ["dependencies", "devDependencies"]) {
    if (
      manifest[field] !== undefined &&
      (!manifest[field] || typeof manifest[field] !== "object" ||
       Array.isArray(manifest[field]))
    ) {
      throw new Error(`package.json has an invalid ${field} section.`);
    }
  }

  return manifest;
}

function createFileTree(files: StudioFile[]): FileSystemTree {
  const root: FileSystemTree = {};

  for (const file of files) {
    const parts = file.path.split("/");
    let current = root;

    for (let i = 0; i < parts.length - 1; i++) {
      const folder = parts[i];

      if (!current[folder]) {
        current[folder] = { directory: {} };
      }

      const node = current[folder];

      if (!("directory" in node)) {
        throw new Error(`Invalid file/folder conflict: ${folder}`);
      }

      current = node.directory;
    }

    const filename = parts[parts.length - 1];

    if (current[filename]) {
      throw new Error(`Duplicate or conflicting project path: ${file.path}`);
    }

    current[filename] = {
      file: { contents: file.content }
    };
  }

  return root;
}

const ERROR_PATTERNS = [
  /Module not found/i,
  /Can't resolve/i,
  /Cannot find module/i,
  /Failed to compile/i,
  /Build Error/i,
  /Type error:/i,
  /SyntaxError:/i,
  /Unexpected token/i,
  /Parsing error:/i,
  /Error: Cannot find/i,
  /npm ERR!/i
];

function isBuildError(text: string) {
  return ERROR_PATTERNS.some(pattern => pattern.test(text));
}

export default function WebContainerPreview({
  files,
  projectName,
  projectId,
  runId
}: Props) {
  const [status, setStatus] = useState("Ready to start");
  const [logs, setLogs] = useState<string[]>([]);
  const [previewUrl, setPreviewUrl] = useState("");
  const [running, setRunning] = useState(false);
  const [booting, setBooting] = useState(false);
  const [error, setError] = useState("");
  const [repairDiagnosis, setRepairDiagnosis] = useState("");
  const [repairing, setRepairing] = useState(false);
  const [repairCount, setRepairCount] = useState(0);
  const [repairAvailable, setRepairAvailable] = useState(false);

  const ownerId = useId();
  const containerRef = useRef<WebContainer | null>(null);
  const processRef = useRef<{ kill: () => void } | null>(null);
  const installProcessRef = useRef<{ kill: () => void } | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const filesRef = useRef(files);
  const mountedContentsRef = useRef<Map<string, string>>(new Map());
  const repairingRef = useRef(false);
  const stoppedRef = useRef(false);
  const errorBufferRef = useRef("");
  const serverReadyRef = useRef(false);
  const generationRef = useRef(0);
  const serverReadyUnsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    filesRef.current = files;

    const container = containerRef.current;
    if (!container || !running || !isRuntimeOwner(ownerId)) return;

    let cancelled = false;

    void (async () => {
      for (const file of files) {
        if (cancelled) return;
        if (mountedContentsRef.current.get(file.path) === file.content) continue;

        const parent = file.path.split("/").slice(0, -1).join("/");
        if (parent) {
          await container.fs.mkdir(parent, { recursive: true });
        }

        if (cancelled || !isRuntimeOwner(ownerId)) return;

        await container.fs.writeFile(file.path, file.content);
        mountedContentsRef.current.set(file.path, file.content);
        addLog(`Live preview updated: ${file.path}`);
      }
    })().catch(error => {
      if (!cancelled) {
        const message = error instanceof Error ? error.message : "File sync failed.";
        setError(message);
        addLog(`Preview sync error: ${message}`);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [files, running, ownerId]);

  // Stop this preview's process and detach its listeners when its
  // component unmounts or its generated run is replaced.
  useEffect(() => {
    return () => {
      stoppedRef.current = true;
      generationRef.current += 1;

      serverReadyUnsubscribeRef.current?.();
      serverReadyUnsubscribeRef.current = null;

      processRef.current?.kill();
      processRef.current = null;
      installProcessRef.current?.kill();
      installProcessRef.current = null;

      containerRef.current = null;
      releaseWebContainer(ownerId);
    };
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({
      top: logRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [logs]);

  function addLog(line: string) {
    setLogs(previous => [...previous.slice(-199), line]);
  }

  function updateLocalFile(
    path: string,
    content: string,
    language = "text"
  ) {
    const exists = filesRef.current.some(file => file.path === path);

    filesRef.current = exists
      ? filesRef.current.map(file =>
          file.path === path ? { ...file, content, language } : file
        )
      : [...filesRef.current, { path, content, language }];
  }

  function captureOutput(value: string) {
    addLog(value);

    errorBufferRef.current = (
      errorBufferRef.current + value
    ).slice(-16000);

    if (
      !repairingRef.current &&
      !stoppedRef.current &&
      isBuildError(errorBufferRef.current)
    ) {
      setRepairAvailable(true);
      setError("Compilation error detected. SAMANVAYA is starting automatic repair.");
      setStatus("Build error detected — AI diagnosis starting...");

      // The repair function guards against duplicate requests.
      void repairProject();
    }
  }

  async function readOutput(
    stream: ReadableStream<string>,
    monitor = false
  ): Promise<string> {
    const reader = stream.getReader();
    let collected = "";

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        if (value) {
          collected += value;

          if (monitor) {
            captureOutput(value);
          } else {
            addLog(value);
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return collected;
  }

  async function installDependencies(
    container: WebContainer,
    packageContent?: string,
    lockContent?: string,
    expectedGeneration = generationRef.current
  ) {
    const packageFile = filesRef.current.find(
      file => file.path === "package.json"
    );

    const lockFile = filesRef.current.find(
      file => file.path === "package-lock.json"
    );

    const manifest = packageContent ?? packageFile?.content;
    const lock = lockContent ?? lockFile?.content ?? "";

    if (!manifest) {
      throw new Error("Cannot install dependencies: package.json is missing.");
    }

    const fingerprint = JSON.stringify([manifest, lock]);

    if (getInstalledDependenciesFingerprint() === fingerprint) {
      addLog("Dependencies already installed for this manifest. Reusing WebContainer cache.");
      return;
    }

    setStatus("Installing project dependencies...");
    addLog("Installing project dependencies...");

    const install = await container.spawn("npm", [
      "install",
      "--no-progress",
      "--no-audit",
      "--no-fund"
    ]);

    if (
      expectedGeneration !== generationRef.current ||
      stoppedRef.current ||
      !isRuntimeOwner(ownerId)
    ) {
      install.kill();
      return;
    }

    installProcessRef.current = install;

    const outputPromise = readOutput(install.output);
    const exitCode = await install.exit;
    const output = await outputPromise;

    if (installProcessRef.current === install) {
      installProcessRef.current = null;
    }

    if (
      expectedGeneration !== generationRef.current ||
      stoppedRef.current ||
      !isRuntimeOwner(ownerId)
    ) {
      return;
    }

    if (exitCode !== 0) {
      throw new Error(
        `Dependency installation failed.\n${output.slice(-5000)}`
      );
    }

    setInstalledDependenciesFingerprint(fingerprint);
    addLog("Dependencies installed and cached successfully.");
  }

  async function startDevelopmentServer(
    container: WebContainer,
    expectedGeneration = generationRef.current
  ) {
    if (
      expectedGeneration !== generationRef.current ||
      stoppedRef.current ||
      !isRuntimeOwner(ownerId)
    ) {
      return;
    }
    serverReadyRef.current = false;
    errorBufferRef.current = "";

    // Rebind readiness to every server generation, including AI restarts.
    serverReadyUnsubscribeRef.current?.();

    const currentGeneration = expectedGeneration;

    serverReadyUnsubscribeRef.current = container.on(
      "server-ready",
      (port, url) => {
        if (
          currentGeneration !== generationRef.current ||
          stoppedRef.current ||
          !isRuntimeOwner(ownerId)
        ) {
          return;
        }

        serverReadyRef.current = true;
        setPreviewUrl(url);
        setRunning(true);
        setBooting(false);
        setStatus(`Application running on port ${port}`);
        addLog(`Preview server ready: ${url}`);
      }
    );

    setStatus("Starting development server...");
    addLog("Launching application development server...");

    const process = await container.spawn("npm", [
      "run", "dev", "--", "--hostname", "0.0.0.0"
    ]);

    if (
      expectedGeneration !== generationRef.current ||
      stoppedRef.current ||
      !isRuntimeOwner(ownerId)
    ) {
      process.kill();
      return;
    }

    processRef.current = process;
    const processGeneration = expectedGeneration;

    void readOutput(process.output, true);

    void process.exit.then(code => {
      if (
        processGeneration !== generationRef.current ||
        stoppedRef.current ||
        repairingRef.current ||
        !isRuntimeOwner(ownerId)
      ) {
        return;
      }

      if (code !== 0) {
        setRunning(false);
        setBooting(false);
        setStatus("Development server stopped.");
        setError(`Development server exited with code ${code}.`);
        addLog(`Development server exited with code ${code}.`);
        setRepairAvailable(true);
      }
    });
  }

  async function runProject() {
    if (booting || running || repairing) return;

    setBooting(true);
    setError("");
    setRepairDiagnosis("");
    setRepairAvailable(false);
    setPreviewUrl("");
    setLogs([]);
    setRepairCount(0);
    errorBufferRef.current = "";
    stoppedRef.current = false;
    generationRef.current += 1;
    const runGeneration = generationRef.current;

    try {
      if (!window.crossOriginIsolated) {
        throw new Error(
          "Browser isolation is disabled. Configure COOP and COEP headers and restart Next.js."
        );
      }

      const currentFiles = filesRef.current.map(file => {
        if (file.path !== "package.json") return file;

        const pkg = JSON.parse(file.content);
        // SAMANVAYA_RUNTIME_DEPENDENCIES
        // Ensure common Next.js CSS and TypeScript build dependencies exist.
        pkg.dependencies ||= {};
        pkg.devDependencies ||= {};

        const allDependencies = {
          ...pkg.dependencies,
          ...pkg.devDependencies
        };

        if (!allDependencies.autoprefixer) {
          pkg.devDependencies.autoprefixer = "^10.4.21";
          addLog("Added missing build dependency: autoprefixer");
        }

        if (!allDependencies.postcss) {
          pkg.devDependencies.postcss = "^8.5.6";
          addLog("Added missing build dependency: postcss");
        }

        const hasTypeScript = filesRef.current.some(file =>
          /\.(ts|tsx)$/.test(file.path)
        );

        if (hasTypeScript && !allDependencies["@types/react"]) {
          pkg.devDependencies["@types/react"] = "^19.0.0";
        }

        if (hasTypeScript && !allDependencies["@types/node"]) {
          pkg.devDependencies["@types/node"] = "^20.0.0";
        }

        pkg.scripts ||= {};

        if (!pkg.scripts.dev) {
          const deps = {
            ...(pkg.dependencies || {}),
            ...(pkg.devDependencies || {})
          };

          if (deps.next) {
            pkg.scripts.dev = "next dev";
          } else if (deps.vite) {
            pkg.scripts.dev = "vite --host 0.0.0.0";
          } else if (deps["react-scripts"]) {
            pkg.scripts.dev = "react-scripts start";
          } else if (deps.astro) {
            pkg.scripts.dev = "astro dev --host 0.0.0.0";
          } else if (deps["@angular/cli"]) {
            pkg.scripts.dev = "ng serve --host 0.0.0.0";
          }

          if (pkg.scripts.dev) {
            addLog(`Automatically configured development command: ${pkg.scripts.dev}`);
          }
        }


        if (pkg.dependencies?.["lucide-react"]) {
          pkg.dependencies["lucide-react"] = "^1.89.0";
        }

        if (pkg.devDependencies?.["lucide-react"]) {
          pkg.devDependencies["lucide-react"] = "^1.89.0";
        }

        return { ...file, content: JSON.stringify(pkg, null, 2) };
      });


      // SAMANVAYA_PREVIEW_STYLE_GUARD
      const layoutFile = currentFiles.find(file =>
        ["src/app/layout.tsx", "src/app/layout.ts",
         "src/app/layout.jsx", "src/app/layout.js",
         "app/layout.tsx", "app/layout.ts",
         "app/layout.jsx", "app/layout.js"].includes(file.path)
      );

      if (layoutFile) {
        const appRoot = layoutFile.path.split("/").slice(0, -1).join("/");
        const cssPath = `${appRoot}/samanvaya-preview.css`;

        const fallbackCss = `
:root {
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #172033;
  background: #f5f7fb;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}
*, *::before, *::after { box-sizing: border-box; }
html, body { min-height: 100%; margin: 0; }
body { color: #172033; background: #f5f7fb; line-height: 1.6; }
a { color: #5146d8; text-decoration: none; }
a:hover { text-decoration: underline; }
img, video { max-width: 100%; height: auto; }
button, input, select, textarea { font: inherit; }
button { cursor: pointer; }
input, select, textarea {
  max-width: 100%;
  border: 1px solid #d9dfeb;
  border-radius: 9px;
  padding: .65rem .8rem;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 1rem clamp(1rem, 4vw, 3rem);
  background: white;
  border-bottom: 1px solid #e5eaf2;
}
nav { display: flex; align-items: center; flex-wrap: wrap; gap: 1rem; }
main {
  width: min(1200px, calc(100% - 2rem));
  margin-inline: auto;
  padding-block: clamp(1.5rem, 4vw, 3rem);
}
h1, h2, h3, h4 { color: #172033; line-height: 1.2; }
h1 { font-size: clamp(2rem, 4vw, 3.25rem); letter-spacing: -.035em; }
h2 { font-size: clamp(1.4rem, 2.5vw, 2rem); }
p { color: #596579; }
section, article {
  margin-block: 1.25rem;
  border-radius: 14px;
}
table { width: 100%; border-collapse: collapse; }
th, td { padding: .75rem; border-bottom: 1px solid #e5eaf2; text-align: left; }
@media (max-width: 640px) {
  header { align-items: flex-start; }
  main { width: calc(100% - 1.25rem); }
  nav { gap: .65rem; }
  table { display: block; overflow-x: auto; }
}
`;

        const existingCss = currentFiles.find(file => file.path === cssPath);
        if (existingCss) {
          existingCss.content = fallbackCss;
        } else {
          currentFiles.push({
            path: cssPath,
            content: fallbackCss,
            language: "css"
          });
        }

        const importLine = 'import "./samanvaya-preview.css";';
        if (!layoutFile.content.includes(importLine)) {
          const directive = layoutFile.content.match(/^(['"])use client\1;?\s*/);
          const offset = directive ? directive[0].length : 0;
          layoutFile.content =
            layoutFile.content.slice(0, offset) +
            importLine + "\n" +
            layoutFile.content.slice(offset);
        }
      }

      validateProjectFiles(currentFiles);

      addLog("Project preflight validation passed.");

      const packageFile = currentFiles.find(
        file => file.path === "package.json"
      );

      if (!packageFile) {
        throw new Error("This project has no package.json.");
      }

      const packageJson = JSON.parse(packageFile.content);

      if (!packageJson.scripts?.dev) {
        throw new Error("No development script found in package.json.");
      }

      setStatus("Starting browser development environment...");
      addLog("Booting WebContainer...");

      const container = await acquireWebContainer(ownerId);

      if (!container) return;

      if (
        runGeneration !== generationRef.current ||
        stoppedRef.current ||
        !isRuntimeOwner(ownerId)
      ) return;

      containerRef.current = container;

      const nextProjectPaths = new Set(
        currentFiles
          .map(file => file.path.split("/").filter(Boolean).join("/"))
          .filter(Boolean)
      );

      // Remove only obsolete files previously mounted by this preview.
      for (const oldPath of getMountedProjectFiles()) {
        if (nextProjectPaths.has(oldPath)) continue;

        if (
          runGeneration !== generationRef.current ||
          stoppedRef.current
        ) return;

        await container.fs.rm(oldPath, { force: true });
        if (!isRuntimeOwner(ownerId)) return;
      }

      if (
        runGeneration !== generationRef.current ||
        stoppedRef.current
      ) return;

      await container.mount(createFileTree(currentFiles));
      mountedContentsRef.current = new Map(
        currentFiles.map(file => [file.path, file.content])
      );

      if (
        runGeneration !== generationRef.current ||
        stoppedRef.current
      ) return;

      getMountedProjectFiles().clear();
      for (const projectPath of nextProjectPaths) {
        getMountedProjectFiles().add(projectPath);
      }

      addLog(`Mounted ${currentFiles.length} project files.`);

      const lockFile = currentFiles.find(
        file => file.path === "package-lock.json"
      );

      await installDependencies(
        container,
        packageFile.content,
        lockFile?.content
      );

      if (
        runGeneration !== generationRef.current ||
        stoppedRef.current ||
        !isRuntimeOwner(ownerId)
      ) return;

      await startDevelopmentServer(container, runGeneration);
    } catch (e) {
      if (
        runGeneration !== generationRef.current ||
        stoppedRef.current
      ) return;

      const message = e instanceof Error ? e.message : "Unknown runtime error.";

      setError(message);
      setStatus("Could not start project.");
      setBooting(false);
      setRunning(false);
      addLog(`ERROR: ${message}`);
      setRepairAvailable(true);
      releaseWebContainer(ownerId);
      containerRef.current = null;
    }
  }

  async function repairProject() {
    if (
      repairingRef.current ||
      repairing ||
      repairCount >= 3 ||
      !projectId ||
      !runId
    ) {
      return;
    }

    const capturedError = (
      errorBufferRef.current ||
      error ||
      "Development server exited unexpectedly."
    ).slice(-10000);

    repairingRef.current = true;
    setRepairing(true);
    setRepairAvailable(false);
    setError("");
    setStatus("SAMANVAYA is diagnosing the error...");

    addLog("======================================");
    addLog("AI REPAIR STARTED");
    addLog("Sending error details and source files to Gemini...");

    const container = containerRef.current;
    let repairGeneration = generationRef.current;

    try {
      generationRef.current += 1;
      repairGeneration = generationRef.current;
      processRef.current?.kill();
      processRef.current = null;
      setRunning(false);

      const response = await fetch(
        `/api/studio/projects/${projectId}/repair`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            runId,
            error: capturedError,
            logs: logs.join("").slice(-10000)
          })
        }
      );

      if (
        repairGeneration !== generationRef.current ||
        stoppedRef.current ||
        !isRuntimeOwner(ownerId)
      ) return;

      const result = await response.json() as RepairResult;

      if (
        repairGeneration !== generationRef.current ||
        stoppedRef.current
      ) return;

      if (!response.ok || !result.success || !result.changes?.length) {
        throw new Error(result.error || "AI could not repair this error.");
      }

      setRepairCount(result.repairCount || repairCount + 1);
      setRepairDiagnosis(result.diagnosis || "Source files updated.");
      addLog(`Diagnosis: ${result.diagnosis || "Repair completed."}`);

      if (!container) {
        throw new Error("Browser runtime is no longer available. Restart the preview.");
      }

      let dependenciesChanged = false;

      for (const change of result.changes) {
        if (
          repairGeneration !== generationRef.current ||
          stoppedRef.current
        ) return;

        const wasExisting = filesRef.current.some(
          file => file.path === change.path
        );

        const parent = change.path.split("/").slice(0, -1).join("/");

        if (parent) {
          await container.fs.mkdir(parent, { recursive: true });
        }

        if (
          repairGeneration !== generationRef.current ||
          stoppedRef.current
        ) return;

        if (!isRuntimeOwner(ownerId)) return;
        updateLocalFile(change.path, change.content, change.language);
        await container.fs.writeFile(change.path, change.content);
        getMountedProjectFiles().add(change.path);

        if (change.path === "package.json") {
          dependenciesChanged = true;
        }

        addLog(`AI ${wasExisting ? "updated" : "created"}: ${change.path}`);
      }

      addLog(`${result.changes.length} file(s) updated and saved to Supabase.`);

      errorBufferRef.current = "";
      setError("");
      setBooting(true);
      setStatus("Repair applied. Restarting and verifying application...");

      if (
        repairGeneration !== generationRef.current ||
        stoppedRef.current
      ) return;

      if (dependenciesChanged) {
        await installDependencies(
          container,
          undefined,
          undefined,
          repairGeneration
        );
      }

      if (
        repairGeneration !== generationRef.current ||
        stoppedRef.current
      ) return;

      await startDevelopmentServer(container, repairGeneration);
      addLog("Repair files applied. Waiting for the restarted server to become ready...");
    } catch (e) {
      if (
        repairGeneration !== generationRef.current ||
        stoppedRef.current
      ) return;

      const message = e instanceof Error ? e.message : "Repair failed.";

      setError(message);
      setStatus("AI repair could not complete.");
      setRepairAvailable(true);
      setBooting(false);
      addLog(`REPAIR ERROR: ${message}`);
    } finally {
      if (repairGeneration === generationRef.current) {
        repairingRef.current = false;
        setRepairing(false);
      }
    }
  }

  function stopProject() {
    stoppedRef.current = true;
    generationRef.current += 1;
    serverReadyUnsubscribeRef.current?.();
    serverReadyUnsubscribeRef.current = null;

    processRef.current?.kill();
    processRef.current = null;
    installProcessRef.current?.kill();
    installProcessRef.current = null;
    repairingRef.current = false;
    releaseWebContainer(ownerId);
    containerRef.current = null;

    setRunning(false);
    setBooting(false);
    setRepairing(false);
    setPreviewUrl("");
    setStatus("Application stopped.");
    addLog("Development process stopped.");
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#0b1220] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-sm">{projectName}</h3>
            <p className="text-xs text-slate-500 mt-1">
              Browser-based development environment with AI-assisted repair
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!running && (
              <button
                onClick={runProject}
                disabled={booting || repairing || !files.length}
                className="flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold"
              >
                {booting
                  ? <Loader2 size={15} className="animate-spin" />
                  : <Play size={15} />}
                {booting ? "Starting..." : "Run application"}
              </button>
            )}

            {running && (
              <button
                onClick={stopProject}
                className="rounded-lg bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-semibold"
              >
                Stop application
              </button>
            )}

            {repairAvailable && !repairing && (
              <button
                onClick={repairProject}
                disabled={repairCount >= 3}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold"
              >
                <Wrench size={15} />
                Repair with AI
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4 text-xs text-slate-400">
          {running
            ? <CheckCircle2 size={15} className="text-emerald-400" />
            : repairing || booting
              ? <Loader2 size={15} className="animate-spin text-violet-300" />
              : <Monitor size={15} />}
          {status}
        </div>

        {repairing && (
          <div className="mt-3 flex items-center gap-2 text-xs text-violet-300">
            <Sparkles size={15} className="animate-pulse" />
            Gemini is analysing the error and preparing source-code repairs.
          </div>
        )}

        {repairDiagnosis && (
          <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <strong>AI diagnosis:</strong> {repairDiagnosis}
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300 whitespace-pre-wrap">
            <AlertCircle size={14} className="inline mr-2" />
            {error}
          </div>
        )}

        <div className="mt-3 text-[11px] text-slate-500">
          AI repair attempts: {repairCount}/3
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#080d18] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Monitor size={15} className="text-violet-300" />
            LIVE APPLICATION PREVIEW
          </div>

          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-violet-300 hover:text-violet-200"
            >
              Open in new tab ↗
            </a>
          )}
        </div>

        {previewUrl ? (
          <iframe
            title={`${projectName} live preview`}
            src={previewUrl}
            className="w-full h-[70vh] bg-white border-0"
            allow="cross-origin-isolated"
          />
        ) : (
          <div className="h-[55vh] flex flex-col items-center justify-center text-center p-6">
            <Monitor size={34} className="text-violet-300 mb-4" />
            <h3 className="font-semibold text-sm">
              Your application preview will appear here
            </h3>
            <p className="text-xs text-slate-500 mt-2 max-w-md">
              Start the browser runtime to install dependencies and launch
              your generated application.
            </p>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-[#080d18] overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 text-xs font-semibold">
          <Terminal size={15} className="text-emerald-300" />
          BUILD TERMINAL

          <span className="ml-auto text-[10px] text-slate-500">
            {logs.length} log entries
          </span>
        </div>

        <div
          ref={logRef}
          className="h-56 overflow-y-auto p-4 font-mono text-[11px] leading-5 text-emerald-200/80 whitespace-pre-wrap break-words"
        >
          {logs.length ? logs.join("") : "Waiting for runtime..."}
        </div>
      </div>
    </div>
  );
}
