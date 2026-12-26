// The build line's "Open the pull request" step: opens the card's pull
// request (or updates the one there is) with the card's page. A branch with
// no change from main has nothing to open: the card goes to Done (a pull
// request with no commits is refused by the code host, and the card would be
// taken again and again). Each call to GitHub is tried again when it fails
// for a moment (code-host-calls.ts).

import { existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

import type { Available } from "@software-factory/core";

import type { Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import type { CodeHostCall } from "../../../code-host-calls.ts";
import { headOf } from "../../../push.ts";
import { commitTurn, publishBranch } from "./branches.ts";
import { changedFiles } from "./checks.ts";
import type { BoardCard } from "./decide.ts";
import { codeOf } from "./kept.ts";
import { uncheckedReason } from "./no-checks.ts";
import { pageText } from "./page-file.ts";
import { linkRepositoryFiles, type Note } from "./protocol.ts";
import { openOrUpdate } from "./pull-requests.ts";
import { builtFiles, runsFolderOf } from "./run-folder.ts";
import type { Outcome } from "./walk.ts";

export type HandOverTools = {
  card: BoardCard;
  cards: Cards;
  codeHost: CodeHost;
  // The kits and extensions, to say when no check ran (no-checks.ts).
  available: Available;
  at: { build: () => Promise<{ path: string }> };
  say: (text: string, note: Note) => Promise<void>;
  onActivity: (line: string) => void;
  // The code all tests passed on (kept.ts).
  tested: () => string | undefined;
  // Whether the card goes on to be merged by itself, in the merge line,
  // which tests it there (none: all tests run before it is handed over).
  testedInLine?: () => Promise<boolean>;
  stillOurs?: () => Promise<void>;
};

export const CHANGED_SINCE_TESTS =
  "The code changed since all tests passed on it.";
export const BACK_TO_TESTS =
  "The code changed since all tests passed on it: back to the tests.";
export const TESTED_IN_LINE =
  "The code changed since all tests passed on it: the merge line runs them all once, then merges.";

// The calls: one for each ask of GitHub, and one for opening the pull
// request as a whole (it asks a few times).
export type HandOverCalls = { call: CodeHostCall; open: CodeHostCall };

// Whether this round built something (else only main was brought in, or the
// card is handed over a second time).
export type Said = { built: boolean };

// The card's page with its pictures linked in the pushed commit, so they
// open where the code lives and after the branch is deleted.
export async function linkedPage(
  copy: string,
  card: number,
  codeHost: Pick<CodeHost, "fileLink">,
): Promise<string> {
  const text = pageText(copy, card);
  if (!text) return "";
  const folder = runsFolderOf(copy);
  const commit = await headOf(copy);
  return linkRepositoryFiles(text, (path) => {
    const file = [resolve(folder, path), join(copy, path)].find((one) =>
      existsSync(one),
    );
    return file
      ? codeHost.fileLink(commit, relative(copy, file).split(sep).join("/"))
      : path;
  });
}

export async function openPullRequest(
  tools: HandOverTools,
  { built }: Said,
  { call, open }: HandOverCalls,
): Promise<Outcome> {
  const { card, cards, codeHost, at } = tools;
  const copy = (await at.build()).path;
  const base = await call(() => codeHost.baseBranch());
  const changed = builtFiles(await changedFiles(copy, base), card.number);
  if (changed.length === 0) {
    await call(() =>
      tools.say(
        [
          "Nothing to change: the builder made no change for this card, so there is no pull request.",
          pageText(copy, card.number),
        ]
          .filter(Boolean)
          .join("\n\n"),
        "nothing-to-change",
      ),
    );
    await call(() => cards.move(card.number, "done"));
    return { kind: "end", to: "done" };
  }
  // What was changed since the tests (a word Try it fixed) is tested once:
  // in the merge line when the card merges by itself, else here before it
  // is pushed, so a card in Review is always a tested one. The page and
  // pictures are pushed as they are.
  await commitTurn(copy, card, tools.onActivity);
  const untested = (await codeOf(copy)) !== tools.tested();
  if (untested) {
    if (!(await tools.testedInLine?.()))
      return { kind: "fail", report: BACK_TO_TESTS, expected: true };
    tools.onActivity(TESTED_IN_LINE);
  }
  await tools.stillOurs?.();
  const refused = await publishBranch(copy, card, call);
  if (refused !== null) return { kind: "fail", report: refused };
  const page = await linkedPage(copy, card.number, codeHost);
  // A card says "every check passes" only when checks ran.
  const none = uncheckedReason(copy, tools.available, changed);
  await open(() =>
    openOrUpdate(codeHost, card, { page, built }, none, !untested),
  );
  return { kind: "pass" };
}
