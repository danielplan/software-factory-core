// Which folders of the memory may leave this computer. When the project is
// public, only taste/, rules/ and the design pages are shared by
// themselves; every other folder, and one the team marks private, stays
// until a person says once that it may be shared. Both marks are lines of
// the memory's README.md, so everybody reads and changes them there.

import { type Files, MEMORY_PATH, README_PATH } from "./files.ts";

const BY_ITSELF = new Set(["taste", "rules"]);
const MARK = /^(private|may be shared):(.+)$/i;

// The folders a README's lines name, by their mark.
function marked(readme: string, mark: string): Set<string> {
  return new Set(
    readme.split("\n").flatMap((line) => {
      const [, said = "", names = ""] = MARK.exec(line.trim()) ?? [];
      if (said.toLowerCase() !== mark) return [];
      return names
        .split(/[,\s]+/)
        .map((name) => name.replaceAll("`", "").replace(/\/?\.?$/, ""))
        .filter(Boolean);
    }),
  );
}

// The folder of the memory a file is in (its own name at the top); null for
// what is always shared by itself: the README, design pages.
export function folderOf(path: string): string | null {
  if (path === README_PATH || !path.startsWith(`${MEMORY_PATH}/`)) return null;
  return path.slice(MEMORY_PATH.length + 1).split("/")[0] ?? null;
}

// The folder a file waits in until it may be shared; null when it may be.
export function heldIn(
  path: string,
  files: Files,
  isPublic: boolean,
): string | null {
  const folder = folderOf(path);
  if (folder === null) return null;
  const readme = files.get(README_PATH) ?? "";
  if (marked(readme, "may be shared").has(folder)) return null;
  const held =
    marked(readme, "private").has(folder) ||
    (isPublic && !BY_ITSELF.has(folder));
  return held ? folder : null;
}
