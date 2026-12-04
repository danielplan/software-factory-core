// The usage log, for a study of how the factory is used: every change to an
// exploration is written as one line of JSON to usage.jsonl in the log's
// folder (what the team and the kobold said, each board, the status, the
// goal asked, changed and agreed, each push-back of Doodle's, each quick
// question shown and how it was answered, each
// prototype with its change, each concept explained, each point of the
// Expert's and what the team did with it), and the Expert's settings and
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
  ExpertSettings,
  HouseRules,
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
  events.push(...goalEvents(before.goal, after.goal));
  return events;
}

type Goal = Exploration["goal"];

// The goal: a question asked about it, its words changed (said, sharpened
// or written by a person) and agreed. Whether Doodle pushed back is logged
// by its tool (pushbackEvent).
export function goalEvents(before: Goal, after: Goal): UsageEvent[] {
  if (!after) return [];
  const was = before ?? { text: "", agreed: false };
  const events: UsageEvent[] = [];
  if (after.asked && after.asked !== was.asked)
    events.push({ event: "goal-asked", question: after.asked });
  if (after.text !== was.text)
    events.push({
      event: "goal-changed",
      from: was.text,
      to: after.text,
      agreed: after.agreed,
    });
  if (after.agreed && !was.agreed)
    events.push({ event: "goal-agreed", goal: after.text });
  return events;
}

// Doodle told the team a request does not serve the goal, and what might
// serve it better; the team decides.
export function pushbackEvent(pushed: {
  asked: string;
  better: string;
  goal: string;
}): UsageEvent {
  return { event: "pushback-given", ...pushed };
}

// What was said since the conversation was last saved, and each quick
// question of Doodle's shown under its words.
export function conversationEvents(
  before: Conversation,
  after: Conversation,
): UsageEvent[] {
  return after.messages.slice(before.messages.length).flatMap((said) => [
    {
      event: `${said.from}-said`,
      text: said.text,
      ...(said.point ? { point: said.point } : {}),
    },
    ...(said.ask ? [{ event: "ask-shown", ask: said.ask }] : []),
  ]);
}

type Ask = NonNullable<Conversation["messages"][number]["ask"]>;

// A quick question of Doodle's answered: what was picked, or the person's
// own words instead (their words are their own message).
export function askAnsweredEvent(
  ask: Ask,
  answer: NonNullable<Ask["answered"]>,
): UsageEvent {
  return {
    event: "ask-answered",
    ask: ask.id,
    kind: ask.kind,
    ...("own" in answer ? { own: true } : { picked: answer.picked }),
  };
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

// What the team did with a point of the Expert's: fixed or kept (with its
// reason).
export function decisionEvent(decision: Decision): UsageEvent {
  const { id, point, by, what, suggestion, act, reason } = decision;
  return {
    event: "point-decided",
    decision: id,
    point: point ?? null,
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

// Whether the Expert jumps in by itself, when the team switched it.
export function expertSettingEvents(
  before: ExpertSettings,
  after: ExpertSettings,
): UsageEvent[] {
  return before.speakUp === after.speakUp
    ? []
    : [{ event: "expert-jumps-in", on: after.speakUp }];
}

export function prototypesOf(board: Board): Prototype[] {
  return board.things.filter(
    (thing): thing is Prototype => thing.kind === "prototype",
  );
}
