import { validateStudioFileSet } from "../src/lib/studio/validate-project-files";

let failures = 0;

function check(name: string, callback: () => void, shouldPass: boolean) {
  let passed = true;

  try {
    callback();
  } catch {
    passed = false;
  }

  const ok = passed === shouldPass;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failures++;
}

const valid = [
  { path: "package.json", content: '{"scripts":{"dev":"next dev"}}' },
  { path: "src/app/page.tsx", content: "export default function Page() {}" }
];

check("accepts a valid project", () => validateStudioFileSet(valid), true);

check("rejects an absolute path", () => validateStudioFileSet([
  { path: "/etc/passwd", content: "x" }
]), false);

check("rejects parent traversal", () => validateStudioFileSet([
  { path: "../outside.ts", content: "x" }
]), false);

check("rejects Windows path separators", () => validateStudioFileSet([
  { path: "src\\\\outside.ts", content: "x" }
]), false);

check("rejects duplicate paths", () => validateStudioFileSet([
  { path: "src/app.ts", content: "a" },
  { path: "src/app.ts", content: "b" }
]), false);

check("rejects file used as a parent directory", () => validateStudioFileSet([
  { path: "src", content: "file" },
  { path: "src/app.ts", content: "child" }
]), false);

check("rejects directory replaced by a file", () => validateStudioFileSet([
  { path: "src/app.ts", content: "child" },
  { path: "src", content: "file" }
]), false);

check("rejects oversized files", () => validateStudioFileSet([
  { path: "large.txt", content: "x".repeat(101), }
], { maxFileSize: 100 }), false);

check("rejects projects exceeding file count", () => validateStudioFileSet([
  { path: "a.ts", content: "a" },
  { path: "b.ts", content: "b" }
], { maxFiles: 1 }), false);

check("accepts a valid nested file structure", () => validateStudioFileSet([
  { path: "src/app/page.tsx", content: "page" },
  { path: "src/components/header.tsx", content: "header" }
]), true);

console.log(`\n${failures === 0 ? "All Studio validation checks passed." : `${failures} Studio validation check(s) failed.`}`);
process.exit(failures ? 1 : 0);
