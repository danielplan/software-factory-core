// Copies of a project that are finished with: an agent or a person made a
// worktree for a branch, its pull request was merged, and the copy stayed
// behind, about a gigabyte each with its installed packages. The sweep takes
// such a copy away once nothing can be lost: its branch's pull request is
// merged, it has no changes (not even new files), and no program runs in it.
// A copy without a branch (a detached one, kept to run something), one that
// is locked, and the copies the factory keeps for its own jobs (`leave`) are
// never touched. The branch itself stays, here and on origin. The builder
// sweeps when it starts reading the board, as soon as it sees a card's pull
// request merged, and otherwise once an hour (a pull request merged without
// a card).

import { existsSync, realpathSync } from "node:fs";
import { isAbsolute, relative, sep } from "node:path";

import { run } from "@software-factory/core";

import type { PullRequests } from "../../../code-host.ts";

export const SWEEP_EVERY_MS = 60 * 60_000;

export type SweepSettings = {
  // The project's own folder (its main worktree).
  source: string;
  // Whether the pull request of this branch was merged.
  merged: (branch: string) => Promise<boolean>;
  // Folders whose copies the factory keeps and manages itself.
  leave?: string[];
  // The folders programs are running in; read from the computer when not
  // given.
  inUse?: () => Promise<string[]>;
};

export type Swept = {
  removed: string[];
  // Copies of a merged branch kept back, with why.
  kept: { path: string; why: string }[];
};

type Listed = { path: string; branch: string | null; locked: boolean };

export async function sweepCopies(settings: SweepSettings): Promise<Swept> {
  const swept: Swept = { removed: [], kept: [] };
  const [main, ...copies] = await listed(settings.source);
  if (!main) return swept;
  const leave = (settings.leave ?? []).filter(existsSync).map(realOf);
  const candidates = copies.filter(
    (copy) =>
      copy.branch !== null &&
      !copy.locked &&
      existsSync(copy.path) &&
      !leave.some((outer) => within(realOf(copy.path), outer)),
  );
  if (candidates.length === 0) return swept;
  const busy = (await (settings.inUse ?? runningIn)()).map(realOf);
  for (const copy of candidates) {
    const branch = copy.branch ?? "";
    if (!(await settings.merged(branch).catch(() => false))) continue;
    const path = realOf(copy.path);
    if (busy.some((inner) => within(inner, path))) {
      swept.kept.push({ path, why: "a program is running in it" });
      continue;
    }
    if ((await run("git", ["-C", path, "status", "--porcelain"])).trim()) {
      swept.kept.push({ path, why: "it has changes not committed" });
      continue;
    }
    try {
      // Without --force: git itself refuses a copy that has changes.
      await run("git", ["-C", settings.source, "worktree", "remove", path]);
      swept.removed.push(path);
    } catch (error) {
      swept.kept.push({ path, why: messageOf(error) });
    }
  }
  await run("git", ["-C", settings.source, "worktree", "prune"]);
  return swept;
}

async function listed(source: string): Promise<Listed[]> {
  const out = await run("git", [
    "-C",
    source,
    "worktree",
    "list",
    "--porcelain",
  ]);
  return out
    .split(/\r?\n\r?\n/)
    .filter((entry) => entry.trim() !== "")
    .map((entry) => {
      const lines = entry.split(/\r?\n/);
      const path = /^worktree (.+)$/m.exec(entry)?.[1] ?? "";
      const ref = /^branch refs\/heads\/(.+)$/m.exec(entry)?.[1] ?? null;
      return {
        path,
        branch: ref,
        locked: lines.some((line) => line.startsWith("locked")),
      };
    });
}

// The folders this user's programs run in, and the folders named in their
// command lines. On Windows neither can be read this way: the sweep then
// relies on Windows refusing to remove files a program holds open.
async function runningIn(): Promise<string[]> {
  if (process.platform === "win32") return [];
  const found: string[] = [];
  try {
    const user = String(process.getuid?.() ?? "");
    const cwd = await run("lsof", ["-a", "-d", "cwd", "-Fn", "-u", user]);
    for (const line of cwd.split("\n"))
      if (line.startsWith("n/")) found.push(line.slice(1));
  } catch {
    // lsof missing or nothing found: the command lines still say something.
  }
  const commands = await run("ps", ["-Ao", "command"]).catch(() => "");
  for (const word of commands.split(/\s+/))
    if (word.startsWith("/")) found.push(word);
  return found;
}

const realOf = (path: string): string =>
  existsSync(path) ? realpathSync(path) : path;

// `inner` is `outer` or inside it.
function within(inner: string, outer: string): boolean {
  const from = relative(outer, inner);
  return (
    from === "" ||
    (from !== ".." && !from.startsWith(`..${sep}`) && !isAbsolute(from))
  );
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// The builder's sweep: the project's copies, with the code host saying
// which pull requests are merged; the folders in `leave` are the factory's.
export function sweepFor(
  project: string,
  pullRequests: PullRequests,
  leave: string[],
): () => Promise<void> {
  return async () => {
    const swept = await sweepCopies({
      source: project,
      merged: async (branch) =>
        (await pullRequests.find(branch))?.state === "MERGED",
      leave,
    });
    for (const path of swept.removed)
      process.stdout.write(`Took away ${path}: its pull request is merged.\n`);
  };
}

// The builder's pull requests, watched for merges: every reading of the
// board looks up the pull request of each card in progress or in review
// (find). A sweep comes as the board work is made, again as soon as a pull
// request is newly seen merged, and otherwise on a look at most every
// SWEEP_EVERY_MS. A sweep runs in the background; one that fails waits for
// the next.
export function sweepingAfterMerges<T extends PullRequests>(
  pullRequests: T,
  sweep: () => Promise<void>,
  now: () => number = Date.now,
): T {
  const merged = new Set<string>();
  let last = 0;
  const due = (newlyMerged: boolean) => {
    const at = now();
    if (!newlyMerged && at - last < SWEEP_EVERY_MS) return;
    last = at;
    void sweep().catch(() => undefined);
  };
  due(true);
  return {
    ...pullRequests,
    find: async (branch: string) => {
      const found = await pullRequests.find(branch);
      const newly = found?.state === "MERGED" && !merged.has(branch);
      if (newly) merged.add(branch);
      due(newly);
      return found;
    },
  };
}
