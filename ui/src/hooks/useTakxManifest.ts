import { useEffect, useState } from "react";

import type { DesktopOs } from "@/lib/detectPlatform";

/** The installers and their manifest are static files next to the UI. */
export const TAKX_FILES_PATH = "/ui/tak/clients/takx/";

export interface TakxFile {
  os: DesktopOs;
  arch: string;
  name: string;
  size: number;
  sha256: string;
}

export interface TakxManifest {
  version: string;
  files: TakxFile[];
}

const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const ARCH_RE = /^[A-Za-z0-9_]+$/;
const VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9._+-]*$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const MAX_TEXT = 128;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isText = (value: unknown, re: RegExp): value is string =>
  typeof value === "string" && value.length <= MAX_TEXT && re.test(value);

const parseFile = (value: unknown): TakxFile | null => {
  if (!isRecord(value)) return null;
  const { os, arch, name, size, sha256 } = value;
  if (os !== "windows" && os !== "linux") return null;
  if (!isText(arch, ARCH_RE)) return null;
  if (!isText(name, NAME_RE) || name.includes("..")) return null;
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0)
    return null;
  if (typeof sha256 !== "string" || !SHA256_RE.test(sha256)) return null;
  return { os, arch, name, size, sha256 };
};

/** Strict: anything unexpected makes the whole manifest count as missing. */
export const parseTakxManifest = (value: unknown): TakxManifest | null => {
  if (!isRecord(value)) return null;
  const { schemaVersion, product, version, files } = value;
  if (schemaVersion !== 1 || product !== "TAKX") return null;
  if (!isText(version, VERSION_RE) || !Array.isArray(files)) return null;
  const parsed = files.map(parseFile);
  if (!parsed.every((file): file is TakxFile => file !== null)) return null;
  return { version, files: parsed };
};

/** Download address of an installer; never taken from the manifest as is. */
export const takxFileHref = (file: TakxFile) =>
  TAKX_FILES_PATH + encodeURIComponent(file.name);

let manifestPromise: Promise<TakxManifest | null> | undefined;

const loadTakxManifest = () => {
  manifestPromise ??= fetch(`${TAKX_FILES_PATH}manifest.json`, {
    cache: "no-cache",
  })
    .then((response) =>
      response.ok ? (response.json() as Promise<unknown>) : null,
    )
    .then(parseTakxManifest)
    .catch(() => null);
  return manifestPromise;
};

/** The TAKX manifest: undefined while loading, null if missing or invalid. */
export function useTakxManifest() {
  const [manifest, setManifest] = useState<TakxManifest | null>();

  useEffect(() => {
    let active = true;
    void loadTakxManifest().then((loaded) => {
      if (active) setManifest(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  return manifest;
}
