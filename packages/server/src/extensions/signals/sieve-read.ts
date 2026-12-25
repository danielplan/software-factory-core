// Sieve's tools that only look: list signals, list tickets, read and search.

import type { KobbleSignal } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { momentOf } from "./card-words.ts";
import { groupOf, type SieveDeps, signalOf, touched } from "./sieve-deps.ts";
import { dismissedOf } from "./sorter-helpers.ts";

const lines = (all: string[]): string => (all.length ? all.join("\n") : "none");

function signalLine(signal: KobbleSignal): string {
  const from = [
    signal.source,
    signal.issue ? `#${String(signal.issue.number)}` : null,
    signal.interview,
    signal.version ? `version ${signal.version}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  return `${signal.id} (${signal.type}, from ${from}): ${signal.text}`;
}

// The new signals on no ticket, or every signal; and the texts to take
// signals out of.
export function listSignals(deps: SieveDeps, all: boolean): string {
  deps.doing("Reading the signals");
  const placed = new Set(deps.store.sorting().groups.flatMap((g) => g.signals));
  const signals = deps.store
    .all("signals")
    .filter((one) => all || (one.status === "new" && !placed.has(one.id)));
  const texts = deps.store
    .all("interviews")
    .filter((one) => one.state === "reading" && one.text)
    .map((one) => {
      const taken = one.signals.length
        ? `${String(one.signals.length)} taken out so far`
        : "nothing taken out yet";
      return `${one.id}: ${one.title} (${taken})`;
    });
  return `${lines(signals.map(signalLine))}\n\nTexts to take signals out of:\n${lines(texts)}`;
}

export function listTickets(deps: SieveDeps): string {
  deps.doing("Looking through the tickets");
  const sorting = deps.store.sorting();
  const open = sorting.groups.map((one) => {
    const marks = [
      one.topic ?? "no group",
      one.way ?? one.type,
      ...(touched(one) ? ["a person worked on it: only add to it"] : []),
    ].join("; ");
    return `${one.id} [${marks}] ${one.title} (signals ${one.signals.join(", ")})`;
  });
  const done = sorting.done
    .filter((one) => one.did !== "dismissed")
    .map((one) => `${one.did}: ${one.title}`)
    .concat(
      // Numbered for `again`, the last first.
      dismissedOf(sorting).map(
        (one, at) =>
          `D-${String(at + 1)} dismissed on ${one.at.slice(0, 10)}: ${one.title}`,
      ),
    );
  return `${lines(open)}\n\nFinished and dismissed:\n${lines(done)}`;
}

// One signal, interview or ticket in full.
export function read(deps: SieveDeps, id: string): string {
  if (id.startsWith("G-")) {
    const group = groupOf(deps.store, id);
    return [
      group.title,
      group.detail,
      group.why,
      group.signals
        .map((one) => signalLine(signalOf(deps.store, one)))
        .join("\n"),
    ].join("\n\n");
  }
  if (id.startsWith("S-")) {
    const signal = signalOf(deps.store, id);
    const test = signal.step ? deps.test?.(signal.step.test) : null;
    return [signalLine(signal), momentOf(signal, test ?? null)]
      .filter(Boolean)
      .join("\n");
  }
  const interview = deps.store.get("interviews", id);
  if (!interview) throw new Refused(`There is nothing called ${id}.`);
  deps.doing("Reading an interview");
  return `${interview.title}\n\n${interview.text}`;
}

// Cards, explorations and released versions that mention any of the words.
export async function search(deps: SieveDeps, words: string): Promise<string> {
  const terms = words.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  if (terms.length === 0) throw new Refused("Give a word to look for.");
  deps.doing(`Looking for “${words.slice(0, 40)}”`);
  const about = (title: string) =>
    terms.some((term) => title.toLowerCase().includes(term));
  const cards = deps
    .cards()
    .filter((one) => about(one.title))
    .map(
      (one) =>
        `#${String(one.number)} (${one.closed ? "closed" : (one.stage ?? "open")}): ${one.title}`,
    );
  const explorations = deps
    .explorations()
    .filter((one) => about(one.title))
    .map((one) => `${one.id} (${one.status}): ${one.title}`);
  return [
    `Cards:\n${lines(cards)}`,
    `Explorations:\n${lines(explorations)}`,
    `Changes:\n${(await deps.history(words)) || "none"}`,
  ].join("\n\n");
}
