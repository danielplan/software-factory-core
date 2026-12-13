// What the conversation's kobold may have made, and how: the prototypes'
// makers and the hand-off, as the explorations' routes give them to it.

import { z } from "zod";

import type { Way } from "./deeper.ts";
import type { ChangeStart } from "./prototypes.ts";

// What making a prototype is asked: a choice's id, or the one way it is
// when there is no choice to make; the choice's options (none: all), the
// page it opens on, and where its maker starts.
export type MakeAsked = [
  from: string | Way,
  options: string[],
  opens?: string,
  start?: string,
];

// Where the maker starts, as the kobold's make_prototype takes it.
export const START = z
  .string()
  .max(2000)
  .optional()
  .describe(
    "Where your build starts, from what you already read: the files the change goes into (paths) and the facts about the code it needs, a few lines. The build goes straight there instead of reading the code again.",
  );

export type Makers = {
  // What the exploration's prototypes being made do now.
  making: (id: string) => string[];
  // Whether a change waits for a build in the exploration.
  waiting?: (id: string) => boolean;
  // The exploration's prototypes that do not start now, and why.
  notStarting?: (id: string) => string[];
  // Each says how its making starts: now, after the maker's run at work,
  // or after a persona's test of the prototype.
  make: (id: string, ...asked: MakeAsked) => Started;
  // A prototype changed in its copy (now, or once its maker is done);
  // another way added as a variant (its letter).
  change: (
    id: string,
    prototype: string,
    change: string,
    variant?: string,
  ) => ChangeStart;
  another: (id: string, prototype: string, way: Way) => Started;
  // The kept variant as the base, new ones refining it (their letters).
  deeper: (id: string, prototype: string, keep: string, ways: Way[]) => Dug;
  // Hands the exploration off, as the Hand off button does.
  handOff: (id: string, split?: boolean) => Promise<string>;
  // A thing taken off the board, when a prototype: refused while its maker
  // is on it; else what runs of it stops.
  release: (id: string, thing: string) => void;
  // Where a prototype runs, started and waited for, on one variant and page
  // when named: for Doodle to try it in its browser.
  address: (
    id: string,
    key: string,
    want: { variant?: string; page?: string },
  ) => Promise<string>;
};

// A prototype (or its new variant), and how its making starts.
export type Started = { key: string; start: ChangeStart };

// Digging deeper: the new variants' letters, and how their making starts.
export type Dug = { keys: string[]; start: ChangeStart };
