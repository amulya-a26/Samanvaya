"use client";

import { useState } from "react";
import {
  ShieldCheck, ShieldAlert, AlertTriangle, CheckCircle2,
  CircleHelp, Play, Clock3, FileCode2
} from "lucide-react";

type SourceFile = { path: string; content: string; language?: string };

type Finding = {
  id: string;
  title: string;
  detail: string;
  file?: string;
  severity: "error" | "warning" | "info";
};

type ScanReport = {
  id: string;
  date: string;
  files: number;
  findings: Finding[];
  passed: number;
  notChecked: string[];
};

export default function QualityIntelligence({
  files,
  runId,
  visible
}: {
  files: SourceFile[];
  runId: string;
  visible: boolean;
}) {
  const [report, setReport] = useState<ScanReport | null>(null);
  const [history, setHistory] = useState<ScanReport[]>([]);
  const [scanning, setScanning] = useState(false);

  function scanProject() {
    if (scanning) return;
    setScanning(true);

    try {
      const findings: Finding[] = [];
      const add = (
        id: string,
        title: string,
        detail: string,
        severity: Finding["severity"],
        file?: string
      ) => findings.push({ id, title, detail, severity, file });

      const paths = new Set<string>();
      const packageFile = files.find(file => file.path === "package.json");

      if (!files.length) {
        add("empty-project", "No source files found", "This development run has no files to inspect.", "error");
      }

      for (const file of files) {
        if (paths.has(file.path)) {
          add(`duplicate-${file.path}`, "Duplicate file path", "Two files use the same path.", "error", file.path);
        }
        paths.add(file.path);

        if (!file.content.trim()) {
          add(`empty-${file.path}`, "Empty source file", "This file contains no code or documentation.", "warning", file.path);
        }

        if (file.content.length > 80_000) {
          add(`large-${file.path}`, "Large source file", "This file exceeds the 80 KB review threshold.", "warning", file.path);
        }

        const content = file.content;
        const checks: Array<[RegExp, string, string, Finding["severity"]]> = [
          [/\bdebugger\s*;?/g, "Debugger statement", "Remove debugger statements before release.", "warning"],
          [/\beval\s*\(/g, "Dynamic code evaluation", "eval() can execute dynamically supplied code. Review its use.", "warning"],
          [/dangerouslySetInnerHTML/g, "Raw HTML injection point", "Review the source and sanitization of HTML passed into this property.", "warning"],
          [/console\.(log|debug)\s*\(/g, "Debug logging", "Review whether development logging should remain in production.", "info"],
          [/TODO|FIXME|HACK/g, "Unresolved development marker", "Review this unfinished or temporary implementation marker.", "info"],
          [/target\s*=\s*["']_blank["'](?![^>]*rel\s*=\s*["'][^"']*noopener)/gi, "External link protection", "Links opening a new tab should use rel=\"noopener noreferrer\".", "warning"]
        ];

        for (const [pattern, title, detail, severity] of checks) {
          if (pattern.test(content)) {
            add(`${title}-${file.path}`, title, detail, severity, file.path);
          }
          pattern.lastIndex = 0;
        }

        const secretPatterns: Array<[RegExp, string]> = [
          [/(?:api[_-]?key|secret|access[_-]?token)\s*[:=]\s*["'][A-Za-z0-9_\-/.+=]{20,}["']/i, "Possible hardcoded credential"],
          [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, "Private key material"]
        ];

        for (const [pattern, title] of secretPatterns) {
          if (pattern.test(content)) {
            add(`${title}-${file.path}`, title, "A possible credential or private key was detected. Verify and rotate it if genuine. The scanner does not display the matched value.", "error", file.path);
          }
        }
      }

      if (packageFile) {
        try {
          const manifest = JSON.parse(packageFile.content);
          if (!manifest.name) {
            add("manifest-name", "Package name missing", "Add a name field to package.json.", "warning", "package.json");
          }
          if (!manifest.scripts?.build) {
            add("build-script", "Build script missing", "No build script was found in package.json.", "warning", "package.json");
          }
          if (!manifest.scripts?.test) {
            add("test-script", "Test script missing", "No test script was found in package.json.", "info", "package.json");
          }
          if (!manifest.scripts?.lint) {
            add("lint-script", "Lint script missing", "No lint script was found in package.json.", "info", "package.json");
          }
        } catch {
          add("invalid-manifest", "Invalid package.json", "The package manifest could not be parsed as JSON.", "error", "package.json");
        }
      } else {
        add("missing-manifest", "package.json not found", "No Node.js package manifest was found. This may be expected for non-Node projects.", "info");
      }

      if (!files.some(file => file.path.toLowerCase() === "readme.md")) {
        add("missing-readme", "README missing", "Consider adding setup instructions and project documentation.", "info");
      }

      const notChecked = [
        "TypeScript compilation",
        "Production build",
        "Automated test execution",
        "Dependency vulnerability database",
        "Runtime and browser behaviour"
      ];

      const nextReport: ScanReport = {
        id: `${runId}-${Date.now()}`,
        date: new Date().toISOString(),
        files: files.length,
        findings,
        passed: Math.max(0, 6 - findings.filter(item => item.severity === "error").length),
        notChecked
      };

      setReport(nextReport);
      setHistory(previous => [nextReport, ...previous].slice(0, 5));
    } finally {
      setScanning(false);
    }
  }

  const errors = report?.findings.filter(item => item.severity === "error") || [];
  const warnings = report?.findings.filter(item => item.severity === "warning") || [];
  const info = report?.findings.filter(item => item.severity === "info") || [];

  return (
    <div hidden={!visible} className="p-5 md:p-7 min-h-[65vh] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold mb-2">
            <ShieldCheck size={16} /> SAMANVAYA QUALITY ENGINE
          </div>
          <h2 className="text-xl md:text-2xl font-bold">Quality Intelligence</h2>
          <p className="text-sm text-slate-400 mt-1">
            Inspect your generated project and identify issues before release.
          </p>
        </div>
        <button
          onClick={scanProject}
          disabled={scanning || !files.length}
          className="flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-3 text-sm font-semibold"
        >
          {scanning ? <Clock3 size={16} className="animate-spin" /> : <Play size={16} />}
          {scanning ? "Scanning..." : "Run quality scan"}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric label="Files inspected" value={report ? report.files : "—"} icon={<FileCode2 size={17} />} />
        <Metric label="Errors" value={report ? errors.length : "—"} icon={<ShieldAlert size={17} />} />
        <Metric label="Warnings" value={report ? warnings.length : "—"} icon={<AlertTriangle size={17} />} />
        <Metric label="Passed checks" value={report ? report.passed : "—"} icon={<CheckCircle2 size={17} />} />
      </div>

      {!report ? (
        <div className="rounded-xl border border-dashed border-white/15 p-8 text-center">
          <ShieldCheck size={34} className="mx-auto text-violet-300 mb-3" />
          <h3 className="font-semibold">Your project is ready for inspection</h3>
          <p className="text-sm text-slate-500 mt-2">
            Run a scan to inspect source files, package configuration and common security patterns.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-white/10 bg-[#090f1c] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-sm">Latest scan report</h3>
                <p className="text-xs text-slate-500 mt-1">{new Date(report.date).toLocaleString()}</p>
              </div>
              {errors.length > 0 ? (
                <span className="text-xs text-rose-300 rounded-full bg-rose-500/10 px-3 py-1">Needs attention</span>
              ) : warnings.length > 0 ? (
                <span className="text-xs text-amber-300 rounded-full bg-amber-500/10 px-3 py-1">Review recommended</span>
              ) : (
                <span className="text-xs text-emerald-300 rounded-full bg-emerald-500/10 px-3 py-1">No flagged issues</span>
              )}
            </div>
          </div>

          {[
            { title: "Errors", items: errors, color: "rose", icon: <ShieldAlert size={16} /> },
            { title: "Warnings", items: warnings, color: "amber", icon: <AlertTriangle size={16} /> },
            { title: "Informational", items: info, color: "sky", icon: <CircleHelp size={16} /> }
          ].map(group => (
            <section key={group.title} className="space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                {group.icon} {group.title} <span className="text-slate-500">({group.items.length})</span>
              </h3>
              {group.items.length === 0 ? (
                <p className="text-xs text-slate-500 rounded-lg border border-white/5 p-3">No findings in this category.</p>
              ) : group.items.map(item => (
                <div key={item.id} className="rounded-lg border border-white/10 bg-[#090f1c] p-3">
                  <div className="text-sm font-medium">{item.title}</div>
                  <p className="text-xs text-slate-400 mt-1">{item.detail}</p>
                  {item.file && <p className="text-[11px] text-violet-300 mt-2">{item.file}</p>}
                </div>
              ))}
            </section>
          ))}

          <section className="rounded-xl border border-white/10 p-4">
            <h3 className="text-sm font-semibold mb-3">Not checked in this scan</h3>
            <div className="grid sm:grid-cols-2 gap-2">
              {report.notChecked.map(item => (
                <div key={item} className="flex items-center gap-2 text-xs text-slate-400">
                  <CircleHelp size={14} className="text-slate-600" /> {item}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {history.length > 0 && (
        <section className="border-t border-white/10 pt-4">
          <h3 className="text-sm font-semibold mb-3">Session scan history</h3>
          <div className="space-y-2">
            {history.map(item => (
              <button
                key={item.id}
                onClick={() => setReport(item)}
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-white/10 p-3 text-left hover:bg-white/5"
              >
                <span className="text-xs text-slate-300">{new Date(item.date).toLocaleString()}</span>
                <span className="text-xs text-slate-500">{item.files} files · {item.findings.length} findings</span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-600 mt-2">History is held in this browser session and is not yet saved to the database.</p>
        </section>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  icon
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#090f1c] p-4">
      <div className="text-violet-300 mb-3">{icon}</div>
      <div className="text-xl font-bold tabular-nums">{value}</div>
      <div className="text-[11px] text-slate-500 mt-1">{label}</div>
    </div>
  );
}
