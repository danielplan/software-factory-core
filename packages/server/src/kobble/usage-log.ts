// The usage log, for a study of how the factory is used: every change to an
// exploration is written as one line of JSON to usage.jsonl in the log's
// folder (what the team and the kobold said, each board, the status, each
// prototype with its change, each concept explained, each reviewer's look
// and what the team did with its notes), and the reviewers' settings and
// house rules for the whole factory, on this computer only. Only added to, never
// rewritten; the folder can be copied as it is. It must never stop anyone's
// work, so nothing it does can fail a request.

import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { hostname } from "node:os";
import { join } from "node:path";

import type {
  Board,
  Conversation,
  Decision,
  Exploration,
  HouseRules,
  Review,
  ReviewerSettings,
  Reviews,
  Round,
} from "@software-factory/core";

export type UsageEvent = { event: string } & Record<string, unknown>;

export class UsageLog {
  readonly folder: string;
  private readonly computer = hostname();
  private readonly now: () => Date;

  constructor(folder: string, now: () => Date = () => new Date()) {
    this.folder = folder;
    this.now = now;
  }

  // An exploration's events, or the whole factory's (no exploration).
  write(exploration: string | null, events: UsageEvent[]): void {
    if (events.length === 0) return;
    const at = this.now().toISOString();
    const lines = events.map((event) =>
      JSON.stringify({ at, ...event, exploration, computer: this.computer }),
    );
    attempt(() => {
      mkdirSync(this.folder, { recursive: true });
      appendFileSync(join(this.folder, "usage.jsonl"), `${lines.join("\n")}\n`);
    });
  }

  // A file kept with an exploration's prototypes (a patch, a picture).
  keep(exploration: string, name: string, data: string | Uint8Array): void {
    attempt(() => {
      const folder = join(this.folder, "prototypes", exploration);
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, name), data);
    });
  }
}

function attempt(work: () => void): void {
  try {
    work();
  } catch {
    // The log must never stop anyone's work.
  }
}

// What changed in an exploration's record. Pure, so the rules have tests.
export function explorationEvents(
  before: Exploration | null,
  after: Exploration,
): UsageEvent[] {
  if (!before)
    return [{ event: "created", title: after.title, problem: after.problem }];
  const events: UsageEvent[] = [];
  if (before.title !== after.title)
    events.push({ event: "renamed", from: before.title, to: after.title });
  if (before.problem !== after.problem)
    events.push({ event: "problem", problem: after.problem });
  if (before.status !== after.status)
    events.push({ event: "status", from: before.status, to: after.status });
  if (before.work !== after.work && after.work !== null)
    events.push({ event: "handed-off", card: after.work });
  return events;
}

// What was said since the conversation was last saved.
export function conversationEvents(
  before: Conversation,
  after: Conversation,
): UsageEvent[] {
  return after.messages.slice(before.messages.length).map((said) => ({
    event: `${said.from}-said`,
    text: said.text,
  }));
}

type Prototype = Extract<Board["things"][number], { kind: "prototype" }>;

// A board that changed, as it is now; and each prototype asked for, made
// (the kobold's last words came) or agreed.
export function boardEvents(before: Board, after: Board): UsageEvent[] {
  if (JSON.stringify(before) === JSON.stringify(after)) return [];
  const events: UsageEvent[] = [{ event: "board", board: after }];
  const old = new Map(prototypesOf(before).map((one) => [one.key, one]));
  for (const made of prototypesOf(after)) {
    const was = old.get(made.key);
    if (!was)
      events.push({ event: "prototype-asked", key: made.key, name: made.name });
    if (made.said && made.said !== was?.said)
      events.push({
        event: "prototype-made",
        key: made.key,
        branch: made.branch,
        said: made.said,
      });
    if (made.agreed && !was?.agreed)
      events.push({ event: "prototype-agreed", key: made.key });
  }
  events.push(...conceptEvents(before, after));
  return events;
}

// Each concept card put on the board for the first time.
function conceptEvents(before: Board, after: Board): UsageEvent[] {
  const known = new Set(before.things.map((thing) => thing.id));
  return after.things.flatMap((thing) =>
    thing.kind === "concept" && !known.has(thing.id)
      ? [
          {
            event: "concept-explained",
            title: thing.title,
            what: thing.what,
            here: thing.here,
          },
        ]
      : [],
  );
}

// The reviewers' looks at an exploration: each one called (by whom, on
// what, with what question), the one thing it asked back and the team's
// answer, what it said with its notes, or why it failed; and each panel
// look (all three experts at once) with its short list of points.
export function reviewEvents(before: Reviews, after: Reviews): UsageEvent[] {
  const events: UsageEvent[] = [];
  const old = new Map(before.reviews.map((look) => [look.id, look]));
  const oldRounds = new Map((before.rounds ?? []).map((one) => [one.id, one]));
  for (const round of after.rounds ?? []) {
    const was = oldRounds.get(round.id);
    if (!was) events.push(...panelCalled(round));
    if (round.status !== "looking" && round.status !== was?.status)
      events.push({
        event: `panel-${round.status}`,
        panel: round.id,
        said: round.said,
        points: round.points,
      });
  }
  for (const look of after.reviews)
    events.push(...lookEvents(old.get(look.id), look));
  return events;
}

function panelCalled(round: Round): UsageEvent[] {
  return [{ event: "panel-called", panel: round.id, called: round.called }];
}

function lookEvents(was: Review | undefined, look: Review): UsageEvent[] {
  const which = { review: look.id, by: look.by };
  return [
    ...(was ? [] : [calledEvent(look)]),
    ...talkEvents(was, look).map((one) => ({ ...one, ...which })),
    ...endEvents(was, look).map((one) => ({ ...one, ...which })),
  ];
}

function calledEvent(look: Review): UsageEvent {
  return {
    event: "review-called",
    review: look.id,
    by: look.by,
    called: look.called,
    on: look.on,
    asked: look.asked,
    panel: look.round ?? null,
  };
}

// The one thing it asked back, and the team's answer.
function talkEvents(was: Review | undefined, look: Review): UsageEvent[] {
  const events: UsageEvent[] = [];
  if (look.question && look.question !== was?.question)
    events.push({ event: "review-asked", question: look.question });
  if (look.answer && look.answer !== was?.answer)
    events.push({ event: "review-answered", answer: look.answer });
  return events;
}

// What it said with its notes once done, or why it failed.
function endEvents(was: Review | undefined, look: Review): UsageEvent[] {
  if (look.status === was?.status) return [];
  if (look.status === "failed")
    return [{ event: "review-failed", problem: look.problem }];
  if (look.status !== "done") return [];
  const notes = look.notes.map(
    ({ n, on, where, what, suggestion, sourceKind, source }) => ({
      n,
      on,
      where,
      what,
      suggestion,
      sourceKind,
      source,
    }),
  );
  return [{ event: "review-done", said: look.said, notes }];
}

// What the team did with a reviewer's note: fixed, kept (with its
// reason) or opened again.
export function decisionEvent(decision: Decision): UsageEvent {
  const { id, review, n, by, what, suggestion, act, reason } = decision;
  return {
    event: "note-decided",
    decision: id,
    review,
    n,
    by,
    what,
    suggestion,
    act,
    reason: reason ?? null,
  };
}

// The team's house rules: each one proposed, confirmed or turned down.
export function houseRuleEvents(
  before: HouseRules,
  after: HouseRules,
): UsageEvent[] {
  const old = new Map(before.rules.map((rule) => [rule.id, rule.state]));
  return after.rules
    .filter((rule) => old.get(rule.id) !== rule.state)
    .map((rule) => ({
      event: `house-rule-${rule.state}`,
      rule: rule.id,
      by: rule.by,
      text: rule.text,
      from: rule.from,
    }));
}

// Whether the reviewers speak up on their own, when the team switched it.
export function reviewerSettingEvents(
  before: ReviewerSettings,
  after: ReviewerSettings,
): UsageEvent[] {
  return before.speakUp === after.speakUp
    ? []
    : [{ event: "reviewers-speak-up", on: after.speakUp }];
}

export function prototypesOf(board: Board): Prototype[] {
  return board.things.filter(
    (thing): thing is Prototype => thing.kind === "prototype",
  );
}
