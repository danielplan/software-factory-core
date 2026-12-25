// What changed in the product that mentions any of the words, each with the
// first released version that holds it: how Sieve tells that something was
// fixed. A product that is no repository has no history.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { GIT } from "@software-factory/knowledge-base";

const run = promisify(execFile);
const MOST = 15;

export async function historyOf(
  project: string,
  words: string,
): Promise<string> {
  const git = async (args: string[]) =>
    (await run(GIT, args, { cwd: project })).stdout.trim();
  const terms = words.match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  if (terms.length === 0) return "";
  try {
    const found = await git([
      "log",
      "--regexp-ignore-case",
      `--max-count=${String(MOST)}`,
      "--date=short",
      "--format=%h %ad %s",
      ...terms.map((term) => `--grep=${term}`),
    ]);
    const changes = found ? found.split("\n") : [];
    const released = await Promise.all(
      changes.map(async (line) => {
        const [hash = ""] = line.split(" ");
        const tags = await git([
          "tag",
          "--contains",
          hash,
          "--sort=creatordate",
        ]);
        const [first] = tags.split("\n");
        const state = first ? "released in " + first : "not released yet";
        return `${line} (${state})`;
      }),
    );
    return released.join("\n");
  } catch {
    return "";
  }
}

// The first release that holds the fix of a card: its newest change that
// names it. None while it is not released.
export async function releaseOf(
  project: string,
  card: number,
): Promise<string | null> {
  const git = async (args: string[]) =>
    (await run(GIT, args, { cwd: project })).stdout.trim();
  try {
    const hash = await git([
      "log",
      "--extended-regexp",
      "--max-count=1",
      "--format=%H",
      `--grep=#${String(card)}([^0-9]|$)`,
    ]);
    if (!hash) return null;
    const tags = await git(["tag", "--contains", hash, "--sort=creatordate"]);
    return tags.split("\n")[0] || null;
  } catch {
    return null;
  }
}
