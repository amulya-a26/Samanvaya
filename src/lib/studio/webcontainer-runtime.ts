import { WebContainer } from "@webcontainer/api";

type RuntimeWaiter = {
  ownerId: string;
  resolve: (container: WebContainer | null) => void;
  reject: (error: unknown) => void;
};

let containerPromise: Promise<WebContainer> | null = null;
let activeOwner: string | null = null;
const waiters: RuntimeWaiter[] = [];

let installedDependenciesFingerprint: string | null = null;
const mountedProjectFiles = new Set<string>();

function getContainer(): Promise<WebContainer> {
  if (!containerPromise) {
    containerPromise = WebContainer.boot().catch(error => {
      containerPromise = null;
      throw error;
    });
  }

  return containerPromise;
}

function handoffRuntime() {
  if (activeOwner !== null) return;

  const next = waiters.shift();
  if (!next) return;

  activeOwner = next.ownerId;

  getContainer().then(
    container => {
      if (activeOwner === next.ownerId) {
        next.resolve(container);
      } else {
        next.resolve(null);
      }
    },
    error => {
      if (activeOwner === next.ownerId) {
        activeOwner = null;
      }

      next.reject(error);
      handoffRuntime();
    }
  );
}

export async function acquireWebContainer(
  ownerId: string
): Promise<WebContainer | null> {
  if (activeOwner === ownerId) {
    return getContainer();
  }

  if (activeOwner === null && waiters.length === 0) {
    activeOwner = ownerId;

    try {
      const container = await getContainer();
      return activeOwner === ownerId ? container : null;
    } catch (error) {
      if (activeOwner === ownerId) {
        activeOwner = null;
      }

      handoffRuntime();
      throw error;
    }
  }

  return new Promise((resolve, reject) => {
    waiters.push({ ownerId, resolve, reject });
  });
}

export function releaseWebContainer(ownerId: string) {
  const queuedIndex = waiters.findIndex(
    waiter => waiter.ownerId === ownerId
  );

  if (queuedIndex !== -1) {
    const [waiter] = waiters.splice(queuedIndex, 1);
    waiter.resolve(null);
  }

  if (activeOwner !== ownerId) return;

  activeOwner = null;
  handoffRuntime();
}

export function isRuntimeOwner(ownerId: string): boolean {
  return activeOwner === ownerId;
}

export function getInstalledDependenciesFingerprint() {
  return installedDependenciesFingerprint;
}

export function setInstalledDependenciesFingerprint(value: string | null) {
  installedDependenciesFingerprint = value;
}

export function getMountedProjectFiles(): Set<string> {
  return mountedProjectFiles;
}

export function replaceMountedProjectFiles(paths: Iterable<string>) {
  mountedProjectFiles.clear();

  for (const path of paths) {
    mountedProjectFiles.add(path);
  }
}
