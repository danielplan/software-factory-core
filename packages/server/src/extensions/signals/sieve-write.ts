// Sieve's tools that change tickets: write ticket and put away. Kobble's promises are kept here, whatever Sieve's
// files say: what people said is never changed, a quote must really be in the
// text, what is put away has a reason, a ticket a person worked on is only
// added to, and nothing people said goes to the board. A refusal says why, so
// Sieve can try again. There is no tool to hand off, explore or dismiss.

import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";

import { GROUP_ICONS, type KobbleSignal } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { joining, kept } from "./sieve-join.ts";
import {
  groupOf,
  save,
  type SieveDeps,
  signalOf,
  without,
} from "./sieve-deps.ts";
import { dismissedOf } from "./sorter-helpers.ts";
import type { SortGroup } from "./sorter-helpers.ts";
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
  // Recurring: the finished cards that fixed it before.
  recurs?: number[];
  // Other tickets one change answers too: their signals move onto this one.
  joins?: string[];
  // The open card (#N) or exploration (X-n) about the same thing.
  card?: number;
  exploration?: string;
  // The dismissed one (D-1 …) this is heard again.
  again?: string;
  // The group's icon, when the group is new.
  icon?: (typeof GROUP_ICONS)[number];
  // Suggest it for Next, with why.
  next?: string;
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

// What the way out names: where it was agreed, the fixes before it.
const namedBy = (asked: Asked) => ({
  ...(asked.agreed ? { agreed: asked.agreed.trim() } : {}),
  ...(asked.recurs?.length ? { recurs: asked.recurs } : {}),
});

// Its type and way out with what was asked.
function wayOf(before: SortGroup, asked: Asked) {
  const type = asked.type ?? before.type;
  const way = asked.way ?? before.way;
  // An open one is explored first; a clear or easy one can be handed off.
  const open = way ? way === "open" : type !== "bug";
  const kind: SortGroup["kind"] = open ? "explore" : "handoff";
  const standard = way ? WHY[way] : "";
  return {
    type,
    kind,
    ...(way ? { way } : {}),
    ...namedBy(asked),
    why: asked.question?.trim() || standard || before.why,
  };
}

// The card or exploration about the same thing: only one that is there.
function aboutOf(deps: SieveDeps, asked: Asked) {
  const { card, exploration } = asked;
  if (
    card !== undefined &&
    !deps.cards().some((one) => one.number === card && !one.closed)
  )
    throw new Refused(`There is no open card #${String(card)}.`);
  if (
    exploration !== undefined &&
    !deps.explorations().some((one) => one.id === exploration)
  )
    throw new Refused(`There is no exploration ${exploration}.`);
  return {
    ...(card === undefined ? {} : { card }),
    ...(exploration === undefined ? {} : { exploration }),
  };
}

// Heard again: the dismissed one Sieve named, when it was dismissed, and how
// many people said it since (each interview, customer or persona once).
function againOf(deps: SieveDeps, named: string, signals: string[]) {
  const found = /^D-(\d+)$/.exec(named);
  const before = found
    ? dismissedOf(deps.store.sorting())[Number(found[1]) - 1]
    : undefined;
  if (!before) throw new Refused(`There is no dismissed ${named}.`);
  const voices = new Set(
    signals.map((id) => {
      const one = signalOf(deps.store, id);
      return one.interview ?? one.customer ?? one.persona ?? one.id;
    }),
  );
  return { dismissed: before.at, people: Math.max(1, voices.size) };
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

// The icon of a new group, and its place in Next when Sieve suggests it
// (the team's own order stays; its suggestion goes at the end).
function arrange(deps: SieveDeps, next: SortGroup, asked: Asked): void {
  const sorting = deps.store.sorting();
  const icons = { ...sorting.icons };
  if (next.topic && asked.icon) icons[next.topic] ??= asked.icon;
  const planned = sorting.next ?? [];
  deps.store.saveSorting({
    ...sorting,
    icons,
    next:
      asked.next && !planned.includes(next.id)
        ? [...planned, next.id]
        : planned,
  });
}

export function writeTicket(deps: SieveDeps, asked: Asked): string {
  const before = asked.ticket
    ? groupOf(deps.store, asked.ticket)
    : fresh(deps, asked);
  const added = waiting(deps, asked.signals ?? [])
    .map((one) => one.id)
    .filter((id) => !before.signals.includes(id));
  const signals = [...before.signals, ...added];
  const draft = kept(before, {
    ...changed(before, asked),
    ...aboutOf(deps, asked),
    ...(asked.again ? { again: againOf(deps, asked.again, signals) } : {}),
    signals,
    fresh: asked.ticket ? added : [],
  });
  const join = joining(deps, draft, asked.joins ?? []);
  const next = join.ticket;
  checkWords(deps, next);
  checkWay(deps, next);
  deps.doing(`Writing “${next.title}”`);
  // Each signal is on one ticket: it leaves the one it was on.
  const groups = deps.store
    .sorting()
    .groups.filter((one) => !join.ids.has(one.id));
  const others = without(
    groups.filter((one) => one.id !== before.id),
    new Set(added),
  );
  const at = groups.findIndex((one) => one.id === before.id);
  others.splice(at === -1 ? others.length : at, 0, next);
  const why = asked.next?.trim();
  if (why) next.nextWhy = why;
  const how = asked.ticket ? "added" : "new";
  save(
    deps,
    others,
    added.map((signal) => ({
      signal,
      how,
      title: next.title,
      ticket: next.id,
    })),
    join.closing,
  );
  arrange(deps, next, asked);
  const suggested =
    next.proposals.length > before.proposals.length
      ? " Your change to it is only suggested: the team says Yes or No."
      : "";
  return `${next.id} is written, with ${String(next.signals.length)} signal(s).${suggested}`;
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
  save(
    deps,
    groups,
    ids.map((signal) => ({
      signal,
      how: "away",
      title: reason.trim(),
      ticket: null,
    })),
  );
  return `Put away: ${ids.join(", ")}.`;
}
