// The connected board's work, put together: its cards, the builder, their
// working copies in a folder next to the project, and the owner's controls.
// None without a connected board.

import { basename, dirname, join } from "node:path";

import { ENOUGH_ROOM_BYTES, freeOn } from "../../../disk-room.ts";
import {
  type Available,
  builderModel,
  type Claude,
  computerName,
  type KobbleSignal,
  mergesOnGreen,
  parallelCards,
  run,
  Workspace,
} from "@software-factory/core";

import type { ActivityView } from "../../../api.ts";
import { branchOf } from "../../../cards/cards.ts";
import { cardsFor, type TaskBoards } from "../../../cards/cards-for.ts";
import {
  type CodeHost,
  codeHostFor,
  type CodeHosts,
} from "../../../code-host.ts";
import type { Browser } from "../../../kobble/browser.ts";
import { cardFlow, installedFlow } from "../../../lines.ts";
import type { NewSignal } from "../../../plugs/signals.ts";
import { homeOf } from "../../../prototypes/copies.ts";
import { BoardWork } from "./board-work.ts";
import { builderSwitchIn } from "./builder-switch.ts";
import { CardControls, type Self } from "./card-controls.ts";
import { CardCopies } from "./card-copies.ts";
import { builderIdIn } from "./claim.ts";
import { Jobs } from "./jobs.ts";
import { type JobsOptions, keptBeside, reportersOf } from "./jobs-options.ts";
import { sweepingAfterMerges } from "./sweep.ts";
import { roomFor, tidyingFor } from "./tidy-copies.ts";

export type WorkSettings = {
  // The factory's folder and the project around it.
  root: string;
  project: string;
  claude: Claude;
  available: Available;
  onChange: () => void;
  // A job's line changed (a card's latest step and last steps).
  onActivity?: (activity: ActivityView) => void;
  waiting?: () => ReadonlySet<number>;
  browser?: () => Promise<Browser>;
  // The code hosts, by the extension that fills the `code` slot with one,
  // and the trackers' cards, by the one that fills the `tasks` slot.
  codeHosts: CodeHosts;
  boards: TaskBoards;
  // Signals' report, when it is installed.
  signals?: () => { report: (signals: NewSignal[]) => KobbleSignal[] } | null;
} & Pick<JobsOptions, "toKobble" | "ideas" | "phones">;

// A builder's copy of the project, named for its job.
export function copyMaker(
  project: string,
  copies: string,
  pullRequests: { baseBranch: () => Promise<string> },
) {
  return async (name: string) =>
    new Workspace(
      {
        source: project,
        workspaces: copies,
        // The prototype copies are the factory's too: a card's branch is
        // freed from them; anywhere else it is a person's.
        ownCopies: [homeOf(project)],
        baseBranch: await pullRequests.baseBranch(),
      },
      name,
    );
}

export type Working = {
  work: BoardWork;
  repository: string;
  codeHost: CodeHost;
  // The owner's controls on one card.
  controls: CardControls;
  jobs: Jobs;
};

export function workFor(
  settings: WorkSettings,
): Working | { problem: string } | null {
  const { root, project, claude, available, onChange, waiting, browser } =
    settings;
  const found = cardsFor(root, settings.boards);
  if ("problem" in found) return null;
  const copies = copiesFolder(project);
  const codeHost = codeHostFor(
    root,
    available.extensions,
    settings.codeHosts,
    found.repository,
  );
  if ("problem" in codeHost) return codeHost;
  const cardCopies = cardCopiesFor(settings, copies, codeHost, async (n) => {
    return (await found.cards.show(n)).closed;
  });
  const builder = builderIdIn(copies);
  const room = roomFor(settings, copies, codeHost);
  const jobs: Jobs = new Jobs({
    builder,
    owning: cardCopies,
    room: () => room(),
    full: () => freeOn(copies)() < ENOUGH_ROOM_BYTES,
    cards: found.cards,
    codeHost,
    claude,
    available,
    copies: cardCopies,
    ...readEachJob(root, available),
    ...keptBeside(copies),
    ...reportersOf(settings),
    ...(browser ? { browser } : {}),
    ...(settings.phones ? { phones: settings.phones } : {}),
  });
  const work = new BoardWork({
    builder,
    cards: found.cards,
    // Worktrees beside the project whose pull request was merged go.
    pullRequests: sweepingAfterMerges(
      codeHost,
      tidyingFor(settings, copies, codeHost),
    ),
    jobs,
    local: (number) => jobs.status.localOf(number),
    settle: (cards, taken) => cardCopies.settle(cards, taken),
    onChange,
    ...(settings.onActivity ? { onActivity: settings.onActivity } : {}),
    places: () => parallelCards(root),
    // On as the factory starts, unless switched off on this computer.
    ...builderSwitchIn(copies),
    ...(waiting ? { waiting } : {}),
  });
  const self = selfOf(builder, project, codeHost, cardCopies);
  const controls = new CardControls(found.cards, jobs.holds, work, self);
  return { work, repository: found.repository, codeHost, controls, jobs };
}

// The cards' copies and claims, in the factory's name: two factories on one
// board never build one card.
const cardCopiesFor = (
  { root, project }: WorkSettings,
  copies: string,
  codeHost: CodeHost,
  closed: (number: number) => Promise<boolean>,
) =>
  new CardCopies({
    project,
    copies,
    by: () => ({ builder: builderIdIn(copies), computer: computerName(root) }),
    copyOf: copyMaker(project, copies, codeHost),
    closed,
  });

// This factory, for the owner's controls: its name and account, and how it
// takes a card over and sees what another factory did on it.
const selfOf = (
  me: string,
  project: string,
  codeHost: CodeHost,
  copies: CardCopies,
): Self => ({
  me,
  account: () => codeHost.signedIn?.() ?? Promise.resolve(null),
  takeOver: (number) => copies.takeOver(number),
  letGo: (number) => {
    copies.letGo(number);
  },
  begun: (number) => begunOn(project, number),
});

// Whether the code host has work on the card: its branch, or what was saved
// when its build stopped (git never asks for a password here).
async function begunOn(project: string, number: number): Promise<boolean> {
  const listed = await run(
    "git",
    [
      ...["-C", project, "ls-remote", "origin"],
      `refs/heads/${branchOf(number)}`,
      `refs/kobble/saved/issue-${String(number)}`,
    ],
    { env: { GIT_TERMINAL_PROMPT: "0" } },
  );
  return listed.trim() !== "";
}

// What the builder reads again for each job, as the factory's files are
// now: its model, whether the team chose merge on green, and the card's
// line.
function readEachJob(root: string, available: Available) {
  return {
    project: dirname(root),
    model: () => builderModel(root),
    computer: () => computerName(root),
    mergeOnGreen: () => mergesOnGreen(root),
    // The installed extensions' line, as the factory's files are now, or
    // the team's line the card's labels choose.
    flow: (labels: string[]) => {
      const flow = installedFlow(root, available);
      return flow && cardFlow(root, flow, labels);
    },
  };
}

// Where the builder's working copies are, next to the project.
export const copiesFolder = (project: string) =>
  join(dirname(project), `${basename(project)}-factory-copies`);
