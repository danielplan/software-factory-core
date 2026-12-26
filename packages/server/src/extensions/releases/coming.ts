// The coming release: what was merged since the last one, read from the
// code host, and what would ship for it: the number and the notes Parcel
// packed (pack.ts), with what the team typed and asked for, or, until it
// has packed, from the cards. `seen` names exactly what is shown, so what
// ships is never anything else.

import { createHash } from "node:crypto";

import type { ReleaseNotes } from "@software-factory/core";

import {
  bumpOf,
  checkNumber,
  codeVersion,
  lastNumber,
  suggestedNumber,
  unraisedVersion,
  whyFits,
} from "./numbers.ts";
import { notesFor, keyOf, type Parcel, type State } from "./pack.ts";
import type { Releases } from "./product-releases.ts";

// The state of the main branch, read from the code host.
export async function mainState(releases: Releases, repository: string) {
  const tags = await releases.tags();
  const last = lastNumber(tags);
  const [merged, said, head] = await Promise.all([
    releases.merged(last),
    releases.declared(),
    releases.head(),
  ]);
  const declared = codeVersion(said, last, tags);
  const state: State = { repository, last, head, merged, declared };
  // What the code says when it keeps a version it did not raise since the
  // last release; none otherwise.
  return { state, tags, keeps: unraisedVersion(said, last) };
}

export type MainState = Awaited<ReturnType<typeof mainState>>;

export type Coming = {
  // The number that ships: the one typed when the team typed one that is
  // still allowed, else the one suggested; none when nothing was merged.
  next: string | null;
  suggested: string | null;
  chosen: boolean;
  // Why the number goes up the way it does; none when Parcel could not
  // tell, or when its reason does not fit the number.
  why: string | null;
  // The notes that ship; none when nothing was merged.
  notes: ReleaseNotes | null;
  // Parcel wrote all of them (and in Italian and German too).
  written: boolean;
  // Parcel is packing what was merged since it last did.
  packing: boolean;
  // Names exactly what is shown.
  seen: string;
};

const NOTHING: Coming = {
  next: null,
  suggested: null,
  chosen: false,
  why: null,
  notes: null,
  written: false,
  packing: false,
  seen: "",
};

export function comingOf(main: MainState, parcel: Parcel): Coming {
  const { state, tags } = main;
  const { last, merged, declared } = state;
  if (merged.length === 0) return NOTHING;
  const { packed, number } = parcel.read(last);
  const act = packed?.act ?? false;
  const suggested = suggestedNumber(last, act, declared);
  const next = number !== null && allowed(number, main) ? number : suggested;
  const current = packed?.key === keyOf(state);
  const notes = notesFor(packed, merged);
  return {
    next,
    suggested,
    chosen: next !== suggested,
    why: current && whyFits(act, bumpOf(next, last)) ? packed.why : null,
    notes,
    written: current && packed.notes !== null,
    packing: parcel.busy(state),
    seen: seenOf(next, notes, state.head, tags),
  };
}

function allowed(number: string, { state, tags }: MainState): boolean {
  try {
    checkNumber(number, state.last, tags, state.declared);
    return true;
  } catch {
    return false;
  }
}

const seenOf = (
  next: string,
  notes: ReleaseNotes,
  head: string | null,
  tags: string[],
) =>
  createHash("sha256")
    .update(JSON.stringify([next, notes, head, tags.length]))
    .digest("hex")
    .slice(0, 16);
