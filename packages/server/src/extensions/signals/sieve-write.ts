// Sieve's tools that change something: write ticket, put away, take out a
// signal and remember. Kobble's promises are kept here, whatever Sieve's
// files say: what people said is never changed, a quote must really be in the
// text, what is put away has a reason, a ticket a person worked on is only
// added to, and nothing people said goes to the board. A refusal says why, so
// Sieve can try again. There is no tool to hand off, explore or dismiss.

import { appendFileSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";

import type { KobbleSignal } from "@software-factory/core";
import { sieveFolder } from "@software-factory/skills";

import { Refused } from "../../refused.ts";
import {
  groupOf,
  save,
  type SieveDeps,
  signalOf,
  touched,
  without,
} from "./sieve-deps.ts";
import type { SortGroup } from "./sort.ts";
import { repeats } from "./ticket-text.ts";
import { WAITING } from "./tickets.ts";

export type Asked = {
  // The ticket to change; none makes a new one.
  ticket?: string;
  title?: string;
  text?: string;
  group?: string;
  type?: "bug" | "wish" | "feedback";
  way?: "clear" | "easy" | "open";
  // Clear: where it was agreed, a file of the product or a card (#41).
  agreed?: string;
  // Open: the question to decide.
  question?: string;
  // The signals to put on it.
  signals?: string[];
};

const WHY = {
  clear: "Clear what to do.",
  easy: "Small and easy to undo.",
  open: "",
};

// Signals that can still be placed.
function waiting(deps: SieveDeps, ids: string[]): KobbleSignal[] {
  return ids.map((id) => {
    const signal = signalOf(deps.store, id);
    if (signal.status !== "new")
      throw new Refused(
        `${id} is already dealt with (${signal.status}); leave it.`,
      );
    return signal;
  });
}

function agreedThere(deps: SieveDeps, place: string): boolean {
  const card = /^#(\d+)$/.exec(place);
  if (card) return deps.cards().some((one) => one.number === Number(card[1]));
  const root = resolve(deps.project);
  const file = resolve(root, place.split("#")[0] ?? "");
  return file.startsWith(`${root}${sep}`) && existsSync(file);
}

function checkWay(deps: SieveDeps, next: SortGroup): void {
  if (next.way === "open" && !next.why)
    throw new Refused("An open ticket needs the question to decide.");
  if (next.way !== "clear") return;
  if (next.type !== "bug")
    throw new Refused("Only something broken can be clear.");
  if (!next.agreed || !agreedThere(deps, next.agreed))
    throw new Refused(
      `A clear ticket names where it was agreed: a file of the product or a card (#41). “${next.agreed ?? ""}” is neither. If nothing says so, it is easy or open.`,
    );
}

// Nothing people said, and no customer's name, goes on a ticket.
function checkWords(deps: SieveDeps, next: SortGroup): void {
  const signals = next.signals.flatMap(
    (id) => deps.store.get("signals", id) ?? [],
  );
  for (const words of [next.title, next.detail])
    if (words && repeats(words, signals))
      throw new Refused(
        "The title or text repeats what somebody said, or names a customer. A ticket may be public: say it in your own words.",
      );
}

// Its title and text with what was asked, the version before kept.
function wordsOf(before: SortGroup, asked: Asked) {
  const title = asked.title?.trim() ?? before.title;
  const detail = asked.text?.trim() ?? before.detail;
  const rewritten = title !== before.title || detail !== before.detail;
  return {
    title,
    detail,
    about: detail.split("\n\n")[0] ?? "",
    topic: asked.group?.trim() ?? before.topic,
    ...(rewritten && before.detail
      ? { before: { title: before.title, detail: before.detail } }
      : {}),
  };
}

// Its type and way out with what was asked.
function wayOf(before: SortGroup, asked: Asked) {
  const type = asked.type ?? before.type;
  const way = asked.way ?? before.way;
  const kind: SortGroup["kind"] = type === "bug" ? "handoff" : "explore";
  const standard = way ? WHY[way] : "";
  return {
    type,
    kind,
    ...(way ? { way } : {}),
    ...(asked.agreed ? { agreed: asked.agreed.trim() } : {}),
    why: asked.question?.trim() || standard || before.why,
  };
}

// The ticket with what was asked, before any check.
const changed = (before: SortGroup, asked: Asked): SortGroup => ({
  ...before,
  ...wordsOf(before, asked),
  ...wayOf(before, asked),
});

// A new ticket, not yet filled in.
function fresh(deps: SieveDeps, asked: Asked): SortGroup {
  if (!asked.title || !asked.text || !asked.group || !asked.way)
    throw new Refused("A new ticket needs a title, a text, a group and a way.");
  if (!asked.signals?.length)
    throw new Refused("A new ticket needs at least one signal.");
  const numbers = deps.store
    .sorting()
    .groups.map((one) => Number(one.id.slice(2)));
  return {
    id: `G-${String(Math.max(0, ...numbers) + 1)}`,
    title: asked.title,
    why: "",
    signals: [],
    kind: "explore",
    topic: null,
    about: "",
    detail: "",
    type: "feedback",
    area: null,
    proposals: [],
    again: null,
    card: null,
    exploration: null,
    moved: false,
    fresh: [],
    tryOut: null,
    ...(deps.board ? { ticket: WAITING } : {}),
  };
}

// A person's ticket keeps its words: only signals are added.
function checkKept(before: SortGroup, next: SortGroup): void {
  if (!touched(before)) return;
  const same =
    next.title === before.title &&
    next.detail === before.detail &&
    next.topic === before.topic;
  if (!same)
    throw new Refused(
      `A person has worked on ${before.id}: give only the signals to add to it.`,
    );
}

export function writeTicket(deps: SieveDeps, asked: Asked): string {
  const before = asked.ticket
    ? groupOf(deps.store, asked.ticket)
    : fresh(deps, asked);
  const added = waiting(deps, asked.signals ?? [])
    .map((one) => one.id)
    .filter((id) => !before.signals.includes(id));
  const next = {
    ...changed(before, asked),
    signals: [...before.signals, ...added],
    fresh: asked.ticket ? added : [],
  };
  checkKept(before, next);
  checkWords(deps, next);
  checkWay(deps, next);
  deps.doing(`Writing “${next.title}”`);
  // Each signal is on one ticket: it leaves the one it was on.
  const groups = deps.store.sorting().groups;
  const others = without(
    groups.filter((one) => one.id !== before.id),
    new Set(added),
  );
  const at = groups.findIndex((one) => one.id === before.id);
  others.splice(at === -1 ? others.length : at, 0, next);
  save(deps, others, added);
  return `${next.id} is written, with ${String(next.signals.length)} signal(s).`;
}

export function putAway(
  deps: SieveDeps,
  ids: string[],
  reason: string,
): string {
  if (!reason.trim())
    throw new Refused("Say why it needs no ticket: a reason is needed.");
  const signals = waiting(deps, ids);
  const groups = without(deps.store.sorting().groups, new Set(ids));
  deps.doing("Putting away what needs no ticket");
  for (const signal of signals)
    deps.store.put("signals", {
      ...signal,
      status: "dismissed",
      putAway: reason.trim(),
    });
  save(deps, groups, ids);
  return `Put away: ${ids.join(", ")}.`;
}

// Spaces and line breaks aside.
const flat = (text: string): string => text.replace(/\s+/g, " ").trim();

export type Taken = {
  interview: string;
  quote: string;
  meant: string;
  type: "bug" | "wish" | "feedback";
};

export function takeOut(deps: SieveDeps, asked: Taken): string {
  const interview = deps.store.get("interviews", asked.interview);
  if (!interview) throw new Refused(`There is no text ${asked.interview}.`);
  const quote = flat(asked.quote);
  if (!quote || !flat(interview.text).includes(quote))
    throw new Refused(
      "Those words are not in the text. Copy them exactly, from one place.",
    );
  const had = deps.store
    .all("signals")
    .find((one) => one.interview === interview.id && flat(one.text) === quote);
  if (had) return `That was taken out before: ${had.id}.`;
  deps.doing("Reading an interview");
  const [made] = deps.report([
    {
      type: asked.type === "wish" ? "request" : asked.type,
      source: "interview",
      sourceId: interview.id,
      customer: null,
      persona: null,
      at: interview.at,
      text: asked.quote.trim(),
      status: "new",
      to: null,
      interview: interview.id,
      summary: asked.meant.trim().slice(0, 200),
    },
  ]);
  if (!made) throw new Refused("It could not be kept.");
  deps.store.put("interviews", {
    ...interview,
    signals: [...interview.signals, made.id],
  });
  deps.saved();
  return `Taken out: ${made.id}.`;
}

const OUR_WAY = join("docs", "our-way.md");

// Adds a line to the project's "Our way", made from Kobble's the first time.
export function remember(deps: SieveDeps, line: string): string {
  const said = flat(line);
  if (!said) throw new Refused("There is nothing to remember.");
  const file = join(deps.factory, "sieve", OUR_WAY);
  if (!existsSync(file)) {
    mkdirSync(dirname(file), { recursive: true });
    copyFileSync(join(sieveFolder, OUR_WAY), file);
  }
  appendFileSync(file, `\n- ${said}\n`);
  deps.doing("Remembering how you want it");
  return "Remembered.";
}
