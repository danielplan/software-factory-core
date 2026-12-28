// What the memory's sharing keeps on this computer between runs, in the
// factory's settings folder (git ignores it): where it got to, and what
// Kobble has to say about it once.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

import {
  DOCS_FOLDER,
  FACTORY_FOLDER,
  type MemoryNote,
  memoryNoteSchema,
} from "@software-factory/core";
import { newPlace } from "@software-factory/knowledge-base";
import { z } from "zod";

import { MEMORY_PATH } from "./files.ts";

const stateSchema = z.object({
  // The checkout's commit, the shared branch's and main's, last looked at.
  head: z.string().nullable().default(null),
  remote: z.string().nullable().default(null),
  main: z.string().nullable().default(null),
  // Lessons carried over from private notes, shared with the memory.
  lessons: z.array(z.string()).default([]),
  // What Kobble says in the talk, once (core's memory-note.ts).
  notes: z.array(memoryNoteSchema).default([]),
  // Of those said, what stands in Doodle's panel rather than in the chat.
  panel: z.array(memoryNoteSchema).default([]),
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
    const state = stateSchema.parse(
      JSON.parse(readFileSync(fileOf(project), "utf8")),
    );
    const lessons = state.lessons.map((path) => whereNow(project, path));
    return { ...state, lessons: [...new Set(lessons)] };
  } catch {
    return stateSchema.parse({});
  }
}

// A lesson noted before the docs were sorted by topic: where it is once this
// folder has the move (another computer's upgrade cannot say it here).
function whereNow(project: string, path: string): string {
  const inside = relative(DOCS_FOLDER, path).split(sep).join("/");
  const moved = newPlace(inside);
  if (moved === null || existsSync(join(project, path))) return path;
  const now = `${DOCS_FOLDER}/${moved}`;
  return existsSync(join(project, now)) ? now : path;
}

export function saveState(project: string, state: MemoryState): void {
  mkdirSync(dirname(fileOf(project)), { recursive: true });
  writeFileSync(fileOf(project), `${JSON.stringify(state, null, 2)}\n`);
}

// A line for the talk, once ever for the same `about`.
export function note(
  state: MemoryState,
  about: string,
  line: MemoryNote,
): void {
  if (state.said.includes(about)) return;
  state.said.push(about);
  state.notes.push(line);
}

// What is only for information stands in Doodle's panel: what was carried
// over from private notes, or changed on two computers.
const forPanel = (line: MemoryNote): boolean =>
  line.kind === "clash" || line.kind === "carried";

// The panel's lines, newest last.
export function panelNotes(project: string): MemoryNote[] {
  const { panel, notes } = stateOf(project);
  return [...panel, ...notes.filter(forPanel)];
}

// How many of them the panel keeps.
const PANEL_KEEPS = 12;

const HOLDS = {
  key: "a key or password",
  email: "an email address",
  address: "a street address",
  name: "a person's name",
};

// What Doodle is told of a line, to act on the team's answer to it.
function forDoodle(line: MemoryNote): string {
  switch (line.kind) {
    case "clash":
      return `Somebody else changed the same part of ${line.path} at the same time, and the newer words hold. Kobble says so in your panel.`;
    case "held":
      return `The folder ${line.folder} of the memory stays on this computer. Kobble asks whether it may be shared; on a yes, add the line "May be shared: ${line.folder}" to ${MEMORY_PATH}/README.md.`;
    case "screened":
      return `${line.path} holds ${HOLDS[line.holds]}, so it stays on this computer. Take that out now: the memory names nobody.`;
    case "carried":
      return `Carried over from Claude Code's private notes: ${line.words}`;
    case "remembered":
      return `You remembered: ${line.line}`;
  }
}

// The lines waiting, what Doodle is told of them, and, once its turn is
// answered, those to put into the chat, which then wait no longer (the ones
// for the panel move there instead). A turn with no answer leaves them.
export function waitingNotes(project: string): {
  words: string[];
  shown: () => MemoryNote[];
} {
  const { notes } = stateOf(project);
  const told = new Set(notes.map((line) => JSON.stringify(line)));
  const shown = () => {
    const now = stateOf(project);
    const out = now.notes.filter((line) => told.has(JSON.stringify(line)));
    if (out.length > 0)
      saveState(project, {
        ...now,
        notes: now.notes.filter((line) => !out.includes(line)),
        panel: [...now.panel, ...out.filter(forPanel)].slice(-PANEL_KEEPS),
      });
    return out.filter((line) => !forPanel(line));
  };
  const words =
    notes.length === 0
      ? []
      : [
          "",
          "(About the shared memory. Kobble shows each of these to the team itself: do not say or ask them yourself. When the team answers one, act on it:",
          ...notes.map((line) => `- ${forDoodle(line)}`),
          ")",
        ];
  return { words, shown };
}
