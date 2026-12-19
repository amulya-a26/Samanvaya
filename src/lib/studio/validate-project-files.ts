export type StudioFileInput = {
  path: string;
  content: string;
};

type ValidationOptions = {
  maxFiles?: number;
  maxFileSize?: number;
};

export function validateStudioFileSet(
  files: StudioFileInput[],
  options: ValidationOptions = {}
): void {
  const maxFiles = options.maxFiles ?? 40;
  const maxFileSize = options.maxFileSize ?? 80_000;

  if (!Array.isArray(files) || files.length === 0) {
    throw new Error("The project has no files.");
  }

  if (files.length > maxFiles) {
    throw new Error(`The project exceeds the ${maxFiles}-file limit.`);
  }

  const paths = new Set<string>();
  const types = new Map<string, "file" | "directory">();

  for (const file of files) {
    if (
      !file ||
      typeof file.path !== "string" ||
      typeof file.content !== "string"
    ) {
      throw new Error("A project file has an invalid path or content.");
    }

    const path = file.path;
    const parts = path.split("/");

    if (
      !path ||
      path.length > 180 ||
      path.startsWith("/") ||
      path.includes("\\") ||
      !/^[a-zA-Z0-9_./@-]+$/.test(path) ||
      parts.some(part => !part || part === "." || part === "..")
    ) {
      throw new Error(`Unsafe or invalid project file path: ${path}`);
    }

    if (paths.has(path)) {
      throw new Error(`Duplicate project file: ${path}`);
    }

    if (file.content.length > maxFileSize) {
      throw new Error(`Project file exceeds the size limit: ${path}`);
    }

    for (let index = 1; index < parts.length; index++) {
      const parent = parts.slice(0, index).join("/");

      if (types.get(parent) === "file") {
        throw new Error(`File/folder conflict: ${parent}`);
      }

      types.set(parent, "directory");
    }

    if (types.get(path) === "directory") {
      throw new Error(`File/folder conflict: ${path}`);
    }

    types.set(path, "file");
    paths.add(path);
  }
}
