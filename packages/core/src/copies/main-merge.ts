// Bringing the latest main into a card's branch before more work on it.
// Nothing to do when the branch has main already or has uncommitted work
// (it is merged next time). A clash leaves the merge open for the agent.
//
// Lessons pages only grow: each card adds its lesson, often at the end of
// the same page, so two cards built side by side clash there although both
// lessons belong. When main comes into a card's copy, such a clash is
// settled by keeping both sides (git's union merge), so no agent session is
// spent on it. Any other clash stays for the agent.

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
  if (await ok("merge-base", "--is-ancestor", main, "HEAD")) return [];
  if ((await git("status", "--porcelain")).trim() !== "") return [];
  const message = `Bring in the latest ${name}`;
  if (await ok("merge", "--quiet", "--no-edit", "-m", message, main)) return [];
  const clashing = (await git("diff", "--name-only", "--diff-filter=U"))
    .split("\n")
    .filter((line) => line.trim() !== "");
  return await keepBothLessons(copy, clashing);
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
  if (clashing.length > 0 && left.length === 0)
    await run("git", ["-C", copy, "commit", "--quiet", "--no-edit"], {
      env: { LEFTHOOK: "0" },
    });
  return left;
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
