// The usage log, for a study of how the factory is used: what happens in an
// exploration is written as one line of JSON to usage.jsonl in the log's
// folder, with the files that go with it beside it, on this computer only.
// The events and their fields are listed in
// docs/reference/features/usage-log.md. Only added to, never rewritten; the
// folder can be copied as it is. Each line says when, on which computer and
// with which Kobble version. It must never stop anyone's work, so nothing it
// does can fail a request.

import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { hostname } from "node:os";
import { dirname, join } from "node:path";

import {
  CORE_VERSION,
  type Conversation,
  type Decision,
  type Exploration,
  type HouseRules,
} from "@software-factory/core";

export type UsageEvent = { event: string } & Record<string, unknown>;

export class UsageLog {
  readonly folder: string;
  private readonly computer = hostname();
  private readonly now: () => Date;
  private readonly version: string;

  constructor(
    folder: string,
    now: () => Date = () => new Date(),
    version: string = CORE_VERSION,
  ) {
    this.folder = folder;
    this.now = now;
    this.version = version;
  }

  // An exploration's events, or the whole factory's (no exploration).
  write(exploration: string | null, events: UsageEvent[]): void {
    if (events.length === 0) return;
    const at = this.now().toISOString();
    const lines = events.map((event) =>
      // "kobble", not "version": a prototype's versions have that name.
      JSON.stringify({
        at,
        ...event,
        exploration,
        computer: this.computer,
        kobble: this.version,
      }),
    );
    attempt(() => {
      mkdirSync(this.folder, { recursive: true });
      appendFileSync(join(this.folder, "usage.jsonl"), `${lines.join("\n")}\n`);
    });
  }

  // A file kept with an exploration (a patch, a picture, what a person
  // added), at its path inside the log's folder.
  keep(path: string, data: string | Uint8Array): void {
    attempt(() => {
      const file = join(this.folder, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, data);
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
    return [{ event: "created", title: after.title, idea: after.idea }];
  const events: UsageEvent[] = [];
  if (before.title !== after.title)
    events.push({ event: "renamed", from: before.title, to: after.title });
  if (before.idea !== after.idea)
    events.push({ event: "idea", idea: after.idea });
  if (before.status !== after.status)
    events.push({ event: "status", from: before.status, to: after.status });
  if (before.work !== after.work && after.work !== null)
    events.push({
      event: "handed-off",
      card: after.work,
      // Split: every card it was sent as.
      ...((after.partCards?.length ?? 0) > 1 ? { cards: after.partCards } : {}),
    });
  return events;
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
