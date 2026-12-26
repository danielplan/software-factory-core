// What the memory's sharing keeps on this computer between runs, in the
// factory's settings folder (git ignores it): where it got to, and what
// Doodle has to say about it once.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";
import { z } from "zod";

const stateSchema = z.object({
  // The checkout's commit, the shared branch's and main's, last looked at.
  head: z.string().nullable().default(null),
  remote: z.string().nullable().default(null),
  main: z.string().nullable().default(null),
  // Lessons carried over from private notes, shared with the memory.
  lessons: z.array(z.string()).default([]),
  // What Doodle says in the talk, once.
  notes: z.array(z.string()).default([]),
  // What was said already, so it is not said again.
  said: z.array(z.string()).default([]),
  // Claude Code's private notes were looked through.
  lookedThrough: z.boolean().default(false),
});
export type MemoryState = z.infer<typeof stateSchema>;

const fileOf = (project: string): string =>
  join(project, FACTORY_FOLDER, "settings", "memory.json");

export function stateOf(project: string): MemoryState {
  try {
    return stateSchema.parse(JSON.parse(readFileSync(fileOf(project), "utf8")));
  } catch {
    return stateSchema.parse({});
  }
}

export function saveState(project: string, state: MemoryState): void {
  mkdirSync(dirname(fileOf(project)), { recursive: true });
  writeFileSync(fileOf(project), `${JSON.stringify(state, null, 2)}\n`);
}

// A line for Doodle, once ever for the same `about`.
export function note(state: MemoryState, about: string, line: string): void {
  if (state.said.includes(about)) return;
  state.said.push(about);
  state.notes.push(line);
}

// The lines waiting, taken for Doodle's turn, and how to give them back
// when the turn got no answer.
export function takeNotes(project: string): {
  words: string[];
  giveBack: () => void;
} {
  const { notes, ...state } = stateOf(project);
  if (notes.length > 0) saveState(project, { ...state, notes: [] });
  const giveBack = () => {
    if (notes.length === 0) return;
    const now = stateOf(project);
    saveState(project, { ...now, notes: [...notes, ...now.notes] });
  };
  const words =
    notes.length === 0
      ? []
      : [
          "",
          "(About the shared memory, say each of these once, briefly, in your own words:",
          ...notes.map((note) => `- ${note}`),
          ")",
        ];
  return { words, giveBack };
}
