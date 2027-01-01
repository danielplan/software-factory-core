// The work on the board the factory is connected to, as cards, the same for
// any tracker (cards from a GitHub board, later Jira): listed with the
// factory's stage each is in, shown, moved, commented on, made, and given
// the plan the owner agreed to. The agreed plan lives in the card itself,
// between two marks, so whoever runs the factory (on another computer)
// reads it there.

import {
  type Kept,
  labelledStage,
  stageLabel,
  withoutKept,
} from "@software-factory/core";

import type { Stage } from "../api.ts";
import { STAGES } from "../api.ts";
import { STAGE_COLUMNS } from "../connect/stages.ts";

export type Card = {
  number: number;
  title: string;
  // The factory's stage its column is, if its column is one of them.
  stage: Stage | null;
  column: string;
  url: string;
  labels: string[];
  // Closed where it is tracked.
  closed: boolean;
  // The open cards it waits for (depends on): it is built after them.
  waitsFor: number[];
  // When its text, comments or labels last changed, where the tracker says
  // so: a card unchanged since the last reading is not read again.
  changedAt?: string;
};

// Another card, as a relation names it.
export type Related = { number: number; title: string; closed: boolean };

export type CardDetail = Card & {
  body: string;
  // Who opened it, and when, where the tracker says so.
  author?: string;
  createdAt?: string;
  // Whether the card carries an agreed plan.
  agreed: boolean;
  comments: { author: string; body: string; at: string }[];
  // The cards it depends on, and the cards that depend on it.
  dependsOn: Related[];
  neededBy: Related[];
  // What its piece of work keeps in its text (stage, checks passed,
  // history); none before it moved into a team's stage.
  kept: Kept | null;
};

// What the tracker still lets this account ask for now, as its last
// reading told it; the board reads less often while it runs low.
export type Allowance = { left: number; of: number; resets: Date };

export type Cards = {
  list: () => Promise<Card[]>;
  // The tracker's allowance after the last list; none when it has no limit
  // or did not say.
  allowance?: () => Allowance | null;
  // `listed`: the card as the board just listed it, so a tracker that
  // finds a card by reading the whole board need not read it again.
  show: (number: number, listed?: Card) => Promise<CardDetail>;
  // Which column the card is in right now and whether it is closed, asked
  // for this card alone, for a tracker whose `show` takes them from the board
  // as last read; none: `show` says it.
  nowOf?: (
    number: number,
  ) => Promise<{ stage: Stage | null; closed: boolean } | null>;
  move: (number: number, stage: Stage) => Promise<void>;
  // Puts the card right after another one in the board's order (the order
  // `list` answers in), or on top (`after` null). A tracker that cannot order
  // its cards leaves it out.
  place?: (number: number, after: number | null) => Promise<void>;
  comment: (number: number, text: string) => Promise<void>;
  // A comment kept up to date: the last one this account wrote for which
  // `replaces` says yes is rewritten in place; none yet: it is added. How a
  // builder keeps its status on a card (one comment, never one per step).
  keepComment?: (
    number: number,
    text: string,
    replaces: (body: string) => boolean,
  ) => Promise<void>;
  // In the backlog unless a stage is said (To do: the go-ahead to build).
  // `made` is told the issue as soon as it exists, before it is put on the
  // board, so a caller can remember it: a failure later on never loses the
  // issue, and trying again carries on with it (`bring`) instead of making
  // a second one.
  create: (
    title: string,
    body: string,
    stage?: Stage,
    made?: (issue: { number: number; url: string }) => void,
  ) => Promise<Card>;
  // Makes sure the issue is a card on the board, adding it when it is not
  // (and waiting for a board that adds new issues by itself); its address.
  bring: (number: number) => Promise<{ url: string }>;
  // The card's pictures kept where it is tracked (pictures.ts), each read
  // for an agent that cannot open their addresses; none where the card only
  // names files of the project.
  readPictures?: (
    number: number,
    targets: string[],
  ) => Promise<(Buffer | null)[]>;
  // Writes the agreed plan into the card (replacing an earlier one), keeping
  // the rest of its text: what a person wrote on an issue stays.
  writePlan: (number: number, plan: string) => Promise<void>;
  // Gives the card a new title and text, in place of its own: for a card
  // the factory made itself, written again (a hand-off tried again). Only
  // the board's own marks on it stay (labels, comments, links).
  rewrite?: (number: number, title: string, body: string) => Promise<void>;
  // The card is built only after the other one (where it is tracked: GitHub's
  // "blocked by").
  dependOn: (number: number, on: number) => Promise<void>;
  // The card is not needed any more because the other one does it: closed,
  // with a note on both, so it stays findable.
  replace: (number: number, by: number) => Promise<void>;
  // The card's piece of work: what it keeps in its text, and the team's stage
  // that holds it (a label where it is tracked; none when Build or Done, the
  // board's own, holds it).
  keepWork?: (
    number: number,
    kept: Kept | null,
    held: string | null,
  ) => Promise<void>;
  // What kind of work it is (a label where it is tracked); none takes it off.
  setType?: (number: number, type: CardType | null) => Promise<void>;
  // Marks the card as one the builder got stuck on (STUCK_LABEL), or takes
  // the mark off.
  markStuck?: (number: number, stuck: boolean) => Promise<void>;
  // Puts the account the factory runs as on the card (an assignee where it
  // is tracked), so the board shows which factory builds it.
  assign?: (number: number) => Promise<void>;
  // Takes that account off the card again, once its build let go of it.
  unassign?: (number: number) => Promise<void>;
  // Whether that account is of the team: the owner's own, or one that may
  // write to the repository. Null when it cannot be told; a tracker without
  // it cannot say.
  mayWrite?: (login: string) => Promise<boolean | null>;
  // Puts these labels on the card as well (made where they are tracked and
  // missing), keeping the ones it has: another program's own labels, such as
  // the build line a card is built on ("line: short").
  addLabels?: (number: number, labels: string[]) => Promise<void>;
  // Takes these labels off the card (nothing when it does not carry one).
  removeLabels?: (number: number, labels: string[]) => Promise<void>;
  // What a label says of itself, where the tracker keeps that.
  describeLabel?: (label: string, about: string) => Promise<void>;
  labelAbout?: (label: string) => Promise<string | null>;
  // Not wanted any more: taken off the board and closed as not planned
  // where it is tracked, so it stays findable there.
  remove?: (number: number) => Promise<void>;
  // Closed where it is tracked: done already (completed), or not needed
  // (not planned); it stays on the board, in Done.
  close?: (number: number, why: "done" | "not-needed") => Promise<void>;
  // Open again what was closed: in the Backlog.
  reopen?: (number: number) => Promise<void>;
};

// What kind of work a card is, kept as a label ("type: bug").
// The branch a card is built on: the same one a prototype of the card is
// pushed to while planning (the plan skill), so the build continues it.
export function branchOf(number: number): string {
  return `factory/issue-${String(number)}`;
}

export const CARD_TYPES = ["bug", "feature", "improvement"] as const;
export type CardType = (typeof CARD_TYPES)[number];
export const typeLabel = (type: CardType) => `type: ${type}`;

// The builder got stuck on the card: it waits in Backlog for the owner,
// apart from the new ideas there.
export const STUCK_LABEL = "factory: stuck";

// A card a hand-off made or filled in names the exploration it was planned
// in ("explored: <title>"), within GitHub's 50 letters for a label and
// without commas (GitHub's command reads a comma as between two labels).
const EXPLORED = "explored: ";
const LABEL_MOST = 50;
export function exploredLabel(title: string): string {
  const name = title.replaceAll(",", " ").replaceAll(/\s+/g, " ").trim();
  const room = LABEL_MOST - EXPLORED.length;
  const cut = name.length > room ? name.slice(0, room - 1) + "…" : name;
  return EXPLORED + cut;
}

// A hand-off made the card but has not finished yet (the cards waiting for
// each other, put in To do): the mark comes off as its last step, so a card
// a failed hand-off left behind says so until the hand-off is tried again.
export const UNFINISHED_LABEL = "factory: hand-off not finished";

// The labels a hand-off puts on its cards: its exploration's and the
// unfinished mark.
export function isHandOffLabel(label: string): boolean {
  return label === UNFINISHED_LABEL || label.startsWith(EXPLORED);
}

// A hand-off has not finished with the card: the builder leaves it alone.
export function isUnfinished(labels: string[]): boolean {
  return labels.includes(UNFINISHED_LABEL);
}

// Agreed work that is too big to build right now: it waits in To do with
// this label, the builder leaves it alone, and Let in takes it off (the
// Factory page shows it above To do).
export const PLANNED_LABEL = "factory: planned";

export function isPlanned(labels: string[]): boolean {
  return labels.includes(PLANNED_LABEL);
}

// The builder's estimate a hand-off wrote on a card ("**Estimate:** about
// 40–70 minutes of building"), in its words; none when the card has none.
const ESTIMATE = "**Estimate:**";
export function estimateOf(body: string): string | null {
  const from = body.indexOf(ESTIMATE);
  if (from < 0) return null;
  const line = body.slice(from + ESTIMATE.length).split("\n")[0] ?? "";
  const end = line.indexOf(" of building");
  if (end < 0) return null;
  return line
    .slice(0, end)
    .trim()
    .replace(/^about /, "");
}

export function isStuck(labels: string[]): boolean {
  return labels.includes(STUCK_LABEL);
}

export function typeOf(labels: string[]): CardType | null {
  return CARD_TYPES.find((type) => labels.includes(typeLabel(type))) ?? null;
}

// What a card's labels mark, as the board shows it: the labels themselves,
// its type, the stuck mark, an unfinished hand-off, a planned card and the team's stage
// that holds it.
export function marksOf(labels: string[]) {
  return {
    labels,
    type: typeOf(labels),
    stuck: isStuck(labels),
    unfinished: isUnfinished(labels),
    planned: isPlanned(labels),
    held: labelledStage(labels),
  };
}

const START = "<!-- factory:agreed-plan -->";
const END = "<!-- /factory:agreed-plan -->";

// The card's text with the agreed plan in it, in place of an earlier one.
export function withPlan(body: string, plan: string): string {
  const section = `${START}\n## The agreed plan\n\n${plan.trim()}\n${END}`;
  const at = body.indexOf(START);
  const end = body.indexOf(END);
  if (at >= 0 && end > at)
    return body.slice(0, at) + section + body.slice(end + END.length);
  return body.trim() ? `${body.trimEnd()}\n\n${section}\n` : `${section}\n`;
}

// The agreed plan in a card's text; none when it has none.
export function planOf(body: string): string | null {
  const at = body.indexOf(START);
  const end = body.indexOf(END);
  if (at < 0 || end <= at) return headedPlan(body);
  return body.slice(at + START.length, end).trim();
}

// An earlier factory wrote the plan under its heading only: from there to
// the next heading of the same level.
const PLAN_HEADING = "## The agreed plan";

function headedPlan(body: string): string | null {
  const at = body.indexOf(`${PLAN_HEADING}\n`);
  if (at < 0) return null;
  const from = at + PLAN_HEADING.length;
  const next = body.indexOf("\n## ", from);
  const plan = (next < 0 ? body.slice(from) : body.slice(from, next)).trim();
  return plan || null;
}

// What a card asks for, without its agreed plan.
export function aboutOf(text: string): string {
  const body = withoutKept(text);
  const at = body.indexOf(START);
  const cut = at >= 0 ? at : body.indexOf(`${PLAN_HEADING}\n`);
  // A hidden mark (Sieve's ticket) is not words for the card's page.
  return (cut >= 0 ? body.slice(0, cut) : body)
    .replaceAll(/<!-- factory:[a-z-]+ -->/g, "")
    .trim();
}

// The word the factory uses for a stage when it speaks of it (the board's
// column may be named differently): "ready" for the cards the builder takes.
export function stageWord(stage: Stage): string {
  return stage === "todo" ? "Ready" : STAGE_COLUMNS[stage].title;
}

// A stage as the owner or an agent names it: its id ("todo"), its title
// ("To do"), or "ready".
export function stageNamed(name: string): Stage | null {
  const wanted = name.trim().toLowerCase().replace(/\s+/g, " ");
  if (wanted === "ready") return "todo";
  return (
    STAGES.find(
      (stage) =>
        stage === wanted || STAGE_COLUMNS[stage].title.toLowerCase() === wanted,
    ) ?? null
  );
}

const STUCK_COLOR = "d9534f";

// GitHub's commands that mark a card stuck (making the label when there is
// none yet), or take the mark off; none when it is as asked already.
export function stuckArgs(
  number: number,
  labels: string[],
  stuck: boolean,
  repo: string[],
): string[][] {
  if (isStuck(labels) === stuck) return [];
  const edit = ["issue", "edit", String(number), ...repo];
  if (!stuck) return [[...edit, "--remove-label", STUCK_LABEL]];
  return [
    [
      "label",
      "create",
      STUCK_LABEL,
      ...repo,
      "--color",
      STUCK_COLOR,
      "--force",
    ],
    [...edit, "--add-label", STUCK_LABEL],
  ];
}

// GitHub's commands that put a card in a team's stage by a label (made when
// GitHub has none of that name), or take it out of every team's stage.
export function heldArgs(
  number: number,
  labels: string[],
  held: string | null,
  repo: string[],
): string[][] {
  const wanted = held === null ? null : stageLabel(held);
  const off = labels
    .filter((label) => label.startsWith(stageLabel("")) && label !== wanted)
    .flatMap((label) => ["--remove-label", label]);
  const on = wanted !== null && !labels.includes(wanted);
  const edit = ["issue", "edit", String(number), ...repo];
  return [
    ...(on
      ? [["label", "create", wanted, ...repo, "--color", "8957e5", "--force"]]
      : []),
    ...(on || off.length > 0
      ? [[...edit, ...(on ? ["--add-label", wanted] : []), ...off]]
      : []),
  ];
}

const TYPE_COLORS: Record<CardType, string> = {
  bug: "d73a4a",
  feature: "3156d8",
  improvement: "12a594",
};

// GitHub's command that makes the type's label (or updates its colour).
export function labelArgs(type: CardType, repo: string[]): string[] {
  return [
    "label",
    "create",
    typeLabel(type),
    ...repo,
    "--color",
    TYPE_COLORS[type],
    "--force",
  ];
}

// The label changes that give a card this type (none: no type).
export function typeEdit(labels: string[], type: CardType | null): string[] {
  const off = CARD_TYPES.filter(
    (other) => other !== type && labels.includes(typeLabel(other)),
  ).flatMap((other) => ["--remove-label", typeLabel(other)]);
  const on =
    type && !labels.includes(typeLabel(type))
      ? ["--add-label", typeLabel(type)]
      : [];
  return [...on, ...off];
}
