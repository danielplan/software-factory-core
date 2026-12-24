// The builder's pull requests, through the code host in the `code` slot:
// opened once the checks pass, or updated when the card is built again, with
// what was built, its pictures and the proof (description.ts); and what the
// owner asks when one clashes (Resolve).

import { existsSync } from "node:fs";
import { join } from "node:path";

import { run } from "@software-factory/core";

import type { PullRequests } from "../../../code-host.ts";
import { branchOf } from "../../../cards/cards.ts";
import { headOf } from "../../../push.ts";
import { readCheck } from "./check-file.ts";
import { changedFiles } from "./checks.ts";
import { described } from "./description.ts";
import { IMAGE, type Picture } from "./pictures.ts";
import { markComment, readNote } from "./protocol.ts";
import type { BoardCard } from "./decide.ts";
import { isCheckAgain } from "./review-answer.ts";

// What the owner says on a card whose pull request clashes (Resolve), as
// the card goes back to To do: the builder takes it into In progress, brings
// in main and settles the clash on the same branch and pull request.
export const RESOLVE_ASK =
  "Please bring in the latest main and resolve the merge conflicts, keeping what both sides meant.";

// What the owner says on a card when they press Merge and its pull request
// clashes (or GitHub will not merge it as it is): the builder brings in
// main, settles the clash, and merges once every check passes.
export const MERGE_ASK =
  "Please bring in the latest main, resolve the merge conflicts keeping what both sides meant, and merge it once every check passes.";

// The owner's last words on the card are the merge ask.
export function askedToMerge(card: Pick<BoardCard, "thread">): boolean {
  const said = card.thread.findLast((m) => readNote(m.body) === null);
  return said?.body.trim() === MERGE_ASK;
}

// The owner's last words on the card, since it was last handed over, are the
// ask to check the feature again (review-answer.ts): only the feature check
// is walked again, not Implement or Refactor.
export function askedToCheckAgain(card: Pick<BoardCard, "thread">): boolean {
  const handed = card.thread.findLastIndex(
    (m) => readNote(m.body) === "review-ready",
  );
  const said = card.thread.findLast((m) => readNote(m.body) === null);
  return (
    said !== undefined &&
    card.thread.lastIndexOf(said) > handed &&
    isCheckAgain(said.body)
  );
}

// What is said when main was only brought in: that the checks pass on it, or
// that none ran.
const caughtUp = (none: string | null) =>
  none === null
    ? "Brought in the newest main; every check passes on it."
    : `Brought in the newest main; no checks ran on it (${none}).`;

// The pictures the branch adds or changes (the screenshots of its run).
async function picturesIn(copy: string, base: string): Promise<string[]> {
  return (await changedFiles(copy, base)).filter(
    (file) => IMAGE.test(file) && existsSync(join(copy, file)),
  );
}

// What the builder said and showed; `round`: the pictures of this round, for
// the comment on a pull request built again.
export type Said = { text: string; pictures: Picture[]; round: Picture[] };

// What the copy adds to it: the check's proof, the other pictures of the
// branch, and links to each in the pushed commit (a branch is deleted once
// merged, and a later change to a picture must not change an older
// description). Only a picture that is there is linked.
async function shownFrom(
  copy: string | null,
  card: number,
  base: string,
  fileLink: (commit: string, path: string) => string,
) {
  if (copy === null)
    return { proof: [], more: [], there: () => false, link: String };
  const held = new Set(
    (await run("git", ["-C", copy, "ls-files", "-z"])).split("\0"),
  );
  const there = (path: string) => held.has(path);
  const promises = readCheck(copy, card)?.promises ?? [];
  const proof = promises.map((one) => ({
    ...one,
    screenshots: (one.screenshots ?? []).filter(there),
  }));
  // The commit that was pushed: the copy is on it when the pull request is
  // opened.
  const commit = await headOf(copy);
  const link = (path: string) => fileLink(commit, path);
  return { proof, more: await picturesIn(copy, base), there, link };
}

// Opens the card's pull request, or updates the one there is; its address.
// Only work whose checks pass gets one, so it is never a draft, and it
// always says what was built.
export async function openOrUpdate(
  pullRequests: PullRequests & {
    fileLink: (commit: string, path: string) => string;
  },
  card: Pick<BoardCard, "number" | "title">,
  said: Said,
  at?: { build: () => Promise<{ path: string }> },
  // Why no check ran on the card's code, when none did (no-checks.ts).
  none: string | null = null,
): Promise<string> {
  const branch = branchOf(card.number);
  const base = await pullRequests.baseBranch();
  const copy = at ? (await at.build()).path : null;
  const { proof, more, there, link } = await shownFrom(
    copy,
    card.number,
    base,
    (commit, path) => pullRequests.fileLink(commit, path),
  );
  const pictured = (pictures: Picture[]) =>
    pictures.filter((one) => there(one.path));
  const found = await pullRequests.find(branch);
  // Built again (a clash resolved): the description stays about the card,
  // and what this run did is said on the pull request.
  if (found?.state === "OPEN") {
    await pullRequests.update(found.number, null, false);
    // Only main brought in, nothing clashed: no step said anything.
    const comment = described({
      text: said.text.trim() || caughtUp(none),
      pictures: pictured(said.round),
      proof,
      more: [],
      link,
    });
    await pullRequests.comment(found.number, markComment(comment, "fixed"));
    return found.url;
  }
  const body = described({
    text:
      said.text.trim() ||
      `This builds card #${String(card.number)}, “${card.title}”.`,
    pictures: pictured(said.pictures),
    proof,
    more,
    link,
  });
  const made = await pullRequests.open({
    branch,
    base,
    title: card.title,
    body: `${body}\n\nCloses #${String(card.number)}.`,
    draft: false,
  });
  return made.url;
}
