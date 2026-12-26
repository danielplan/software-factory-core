// What Parcel has packed for the next release, kept on this computer (the
// factory's personal settings, never in git) so the page shows it at once,
// with what the team asked for in the notes and the number they typed. It
// is made for one state of the main branch: another commit there makes it
// old, and it is packed again. Until Parcel has packed something, or for
// what was merged since, the notes come from the cards, so shipping never
// waits.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { type ReleaseNotes, releaseNotesSchema } from "@software-factory/core";
import { z } from "zod";

import type { Judge, Judgement, Work } from "./judge.ts";
import { listedNotes, type Merged } from "./notes.ts";

const keptSchema = z.object({
  packed: z
    .object({
      // What it was made for.
      key: z.string(),
      last: z.string().nullable(),
      merged: z.array(z.number()),
      act: z.boolean(),
      why: z.string(),
      notes: releaseNotesSchema.nullable(),
    })
    .nullable(),
  wishes: z.array(z.string()),
  number: z.string().nullable(),
});

export type Kept = z.infer<typeof keptSchema>;
export type Packed = NonNullable<Kept["packed"]>;

const NOTHING: Kept = { packed: null, wishes: [], number: null };

export const packedFile = (factory: string) =>
  join(factory, "settings", "release-packed.json");

// The state of the main branch a pack is for.
export type State = {
  repository: string;
  last: string | null;
  // The main branch's latest commit; none when the host cannot say.
  head: string | null;
  merged: Merged[];
  declared: string | null;
};

export const keyOf = ({ repository, last, head, merged }: State) =>
  JSON.stringify([repository, last, head, merged.map((one) => one.number)]);

// How long after Parcel could not answer before it is asked again for the
// same work.
const AGAIN_MS = 10 * 60_000;

export class Parcel {
  private readonly file: string;
  private readonly judge: Judge;
  private readonly changed: () => void;
  private packing: { key: string; done: Promise<void> } | null = null;
  private failed: { key: string; at: number } | null = null;

  constructor(file: string, judge: Judge, changed: () => void) {
    this.file = file;
    this.judge = judge;
    this.changed = changed;
  }

  // What is kept, for the release after this one: a pack of an earlier
  // release, what was asked in it and its number are left behind.
  read(last: string | null): Kept {
    let kept: Kept;
    try {
      kept = keptSchema.parse(JSON.parse(readFileSync(this.file, "utf8")));
    } catch {
      return NOTHING;
    }
    return kept.packed && kept.packed.last !== last ? NOTHING : kept;
  }

  private write(kept: Kept): void {
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, `${JSON.stringify(kept, null, 2)}\n`);
  }

  setNumber(number: string | null, last: string | null): void {
    this.write({ ...this.read(last), number });
  }

  // Nothing packed any more: the release was made.
  unpack(): void {
    this.write(NOTHING);
  }

  busy(state: State): boolean {
    return this.packing?.key === keyOf(state);
  }

  // Packs the merged work, unless it is packed already, is being packed, or
  // Parcel could not a moment ago.
  pack(state: State): Promise<void> {
    const key = keyOf(state);
    if (state.merged.length === 0) return Promise.resolve();
    if (this.read(state.last).packed?.key === key) return Promise.resolve();
    if (this.packing?.key === key) return this.packing.done;
    if (this.failed?.key === key && Date.now() - this.failed.at < AGAIN_MS)
      return Promise.resolve();
    const done = this.ask(state, this.read(state.last).wishes).then((ok) => {
      if (this.packing?.key === key) this.packing = null;
      this.failed = ok ? null : { key, at: Date.now() };
      this.changed();
    });
    this.packing = { key, done };
    return done;
  }

  // The notes changed as the team asked, in their own words; false when
  // Parcel could not, and then the wish is not kept.
  async change(state: State, wish: string): Promise<boolean> {
    const wishes = [...this.read(state.last).wishes, wish];
    const ok = await this.ask(state, wishes);
    this.changed();
    return ok;
  }

  private async ask(state: State, wishes: string[]): Promise<boolean> {
    const { last, merged, declared } = state;
    const notes = this.read(last).packed?.notes ?? null;
    const work: Work = { last, merged, declared, wishes, notes };
    const judged = await this.judge(work).catch(() => null);
    if (!judged) return false;
    this.write({
      ...this.read(last),
      wishes,
      packed: packedOf(state, judged),
    });
    return true;
  }
}

const packedOf = (state: State, judged: Judgement): Packed => ({
  key: keyOf(state),
  last: state.last,
  merged: state.merged.map((one) => one.number),
  act: judged.act,
  why: judged.why,
  notes: judged.notes,
});

// The notes that would ship: Parcel's, with what was merged since it packed
// listed from the cards; all of it from the cards when it wrote none.
export function notesFor(
  packed: Packed | null,
  merged: Merged[],
): ReleaseNotes {
  if (!packed?.notes) return listedNotes(merged);
  const since = merged.filter((one) => !packed.merged.includes(one.number));
  if (since.length === 0) return packed.notes;
  const added = listedNotes(since).en;
  const { en, it, de } = packed.notes;
  return {
    en: [...en, ...added],
    ...(it ? { it: [...it, ...added] } : {}),
    ...(de ? { de: [...de, ...added] } : {}),
  };
}
