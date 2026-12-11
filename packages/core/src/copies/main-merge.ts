// Bringing the latest main into a card's branch before more work on it.
// Nothing to do when the branch has main already or has uncommitted work
// (it is merged next time). A clash leaves the merge open for the agent.
//
// Lessons pages only grow: each card adds its lesson, often at the end of
// the same page, so two cards built side by side clash there although both
// lessons belong. When main comes into a card's copy, such a clash is
// settled by keeping both sides (git's union merge), so no agent session is
// spent on it. Any other clash stays for the agent.
//
// A clash counts as long as it is there: a merge left open (files git
// still has unmerged), and conflict markers the branch brought into a file
// (a clashing file staged as it was, by an agent or a commit of
// everything), which git no longer calls a clash. Without that the sync
// passed, and the checks failed on the markers later (issue #404).

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "../processes.ts";

// Merges `main` (named `name` in the commit) into the copy's branch, without
// the git hooks: the files that still clash, none when it went in.
export async function mergeMain(
  copy: string,
  main: string,
  name: string,
): Promise<string[]> {
  const git = (...args: string[]) =>
    run("git", ["-C", copy, ...args], { env: { LEFTHOOK: "0" } });
  const ok = (...args: string[]) =>
    git(...args).then(
      () => true,
      () => false,
    );
  if (await ok("merge-base", "--is-ancestor", main, "HEAD"))
    return await stillClashing(copy, main);
  if ((await git("status", "--porcelain")).trim() !== "")
    return await stillClashing(copy, main);
  const message = `Bring in the latest ${name}`;
  if (await ok("merge", "--quiet", "--no-edit", "-m", message, main))
    return await stillClashing(copy, main);
  const left = await keepBothLessons(copy, await unmerged(copy));
  return left.length > 0 ? left : await stillClashing(copy, main);
}

// The files that still clash: unmerged in a merge left open, or carrying
// conflict markers the branch added since it left `main`.
export async function stillClashing(
  copy: string,
  main: string,
): Promise<string[]> {
  const open = await unmerged(copy);
  if (open.length > 0) return open;
  return await marked(copy, main);
}

async function unmerged(copy: string): Promise<string[]> {
  const out = await run("git", [
    "-C",
    copy,
    "diff",
    "--name-only",
    "--diff-filter=U",
  ]);
  return out.split("\n").filter((line) => line.trim() !== "");
}

// The files whose lines the branch added since it left `main` (committed
// or not) include a
// conflict marker, as git writes them: "<<<<<<< " or ">>>>>>> " at the
// start of a line. A line of seven "=" alone is left out: it can be a
// heading's underline.
async function marked(copy: string, main: string): Promise<string[]> {
  const since = await run("git", ["-C", copy, "merge-base", main, "HEAD"])
    .then((out) => out.trim())
    .catch(() => main);
  const out = await run("git", [
    "-C",
    copy,
    "-c",
    "core.quotePath=false",
    "diff",
    "--no-ext-diff",
    "--no-color",
    "-U0",
    since,
  ]);
  const files = new Set<string>();
  let file = "";
  for (const line of out.split("\n")) {
    if (line.startsWith("+++ ")) file = line.replace(/^\+\+\+ b\//, "");
    else if (/^\+(<{7}|>{7})( |$)/.test(line)) files.add(file);
  }
  return [...files];
}

// A page of lessons, in a knowledge base or a product's docs: one of a
// lessons folder, or a single lessons.md (a kit's rules, an older docs).
const GROWS = /(^|\/)lessons(\/[^/]+)?\.md$/;

// Settles the lessons pages among the clashing files, and commits the merge
// when nothing else clashes (without the git hooks, like the merge); the
// files that still clash.
async function keepBothLessons(
  copy: string,
  clashing: string[],
): Promise<string[]> {
  const left: string[] = [];
  for (const file of clashing)
    if (!GROWS.test(file) || !(await keepBoth(copy, file))) left.push(file);
  if (left.length === 0 && (await mergeOpen(copy)))
    await run("git", ["-C", copy, "commit", "--quiet", "--no-edit"], {
      env: { LEFTHOOK: "0" },
    });
  return left;
}

// A merge not committed yet. git can leave one open with nothing unmerged:
// a resolution it recorded before (rerere) staged every file.
async function mergeOpen(copy: string): Promise<boolean> {
  return await run("git", [
    "-C",
    copy,
    "rev-parse",
    "-q",
    "--verify",
    "MERGE_HEAD",
  ]).then(
    () => true,
    () => false,
  );
}

// Both sides of one clashing page, base included (empty when both sides
// added the page), merged keeping every line; false when it could not be.
async function keepBoth(copy: string, file: string): Promise<boolean> {
  const git = (...args: string[]) => run("git", ["-C", copy, ...args]);
  const side = (stage: number) => git("show", `:${String(stage)}:${file}`);
  const folder = mkdtempSync(join(tmpdir(), "lessons-"));
  try {
    const [ours, base, theirs] = ["ours", "base", "theirs"].map((name) =>
      join(folder, name),
    ) as [string, string, string];
    writeFileSync(ours, await side(2));
    writeFileSync(base, await side(1).catch(() => ""));
    writeFileSync(theirs, await side(3));
    const merged = await run("git", [
      "merge-file",
      "-p",
      "--union",
      ours,
      base,
      theirs,
    ]);
    writeFileSync(join(copy, file), merged);
    await git("add", "--", file);
    return true;
  } catch {
    return false;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
