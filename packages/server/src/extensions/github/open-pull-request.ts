// Opening a card's pull request on GitHub. GitHub may make it and still
// answer too late, or a run before this one made it: one open on the
// branch is the one, and a slow GitHub is asked once more.

import type { Opening, PullRequest } from "../../code-host.ts";
import { Slow } from "../../refused.ts";

type Look = {
  findOne: (branch: string) => Promise<PullRequest | null>;
  changing: <T>(change: Promise<T>) => Promise<T>;
};

export async function openOn(
  gh: (args: string[]) => Promise<string>,
  look: Look,
  repo: string[],
  opening: Opening,
): Promise<PullRequest> {
  try {
    await look.changing(gh(createArgs(repo, opening)));
  } catch (error) {
    const there = await look.findOne(opening.branch).catch(() => null);
    if (there?.state === "OPEN") return there;
    if (!(error instanceof Slow)) throw error;
    await look.changing(gh(createArgs(repo, opening)));
  }
  const made = await look.findOne(opening.branch);
  if (!made) throw new Error("GitHub did not show the new pull request.");
  return made;
}

function createArgs(repo: string[], opening: Opening): string[] {
  return [
    "pr",
    "create",
    ...repo,
    "--head",
    opening.branch,
    "--base",
    opening.base,
    "--title",
    opening.title,
    "--body",
    opening.body,
    ...(opening.draft ? ["--draft"] : []),
    ...(opening.labels ?? []).flatMap((label) => ["--label", label]),
  ];
}
