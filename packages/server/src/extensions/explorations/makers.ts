// What Doodle may have done with the exploration's prototypes, and how: the
// `prototype` tool's three acts and the hand-off, as the explorations' routes
// give them to it. Doodle builds in its own turn; the factory only makes the
// copy and, once the turn is over, commits and checks what was built.

import type { VariantWay, Way } from "./deeper.ts";
import type { MomentsAsked } from "./moments.ts";

// What `start` is asked: a choice's id, or the one way it is when there is
// no choice to make (a new prototype); or the prototype to work on again.
// More: the choice's options (none: all), the page it opens on, the data
// states it shows, what the team asked (a change) and the one variant it is
// for.
export type StartAsked = {
  from?: string | Way;
  prototype?: string;
  options: string[];
  // The things on the board it is built from (drawings, ideas …): an arrow
  // from each, at once.
  basedOn?: string[];
  opens?: string;
  states?: string[];
  change?: string;
  variant?: string;
  bigger?: boolean;
};

// A prototype's copy, ready for Doodle to build in: its key, its folder and branch, and
// where it runs (none yet when it does not answer in time).
export type Started = {
  key: string;
  folder: string;
  branch: string;
  address: string | null;
  // Made now, not worked on again.
  fresh: boolean;
  // Where the project keeps the demo every prototype starts from.
  demo?: string;
};

export type Makers = {
  // What the exploration's prototypes Doodle builds now do.
  making: (id: string) => string[];
  // The exploration's prototypes that do not start now, and why.
  notStarting?: (id: string) => string[];
  // Starts a new prototype, or work on one that is there: the copy made and
  // running, the thing on the board.
  start: (id: string, asked: StartAsked) => Promise<Started>;
  // Another way added as a variant (its letter) to the prototype's copy.
  variant: (id: string, prototype: string, way: VariantWay) => Promise<Variant>;
  // The kept variant as the baseline; the others are to go from the code.
  keep: (id: string, prototype: string, keep: string) => Promise<Kept>;
  // Points a prototype's card at a server Doodle found running from its
  // copy; refused when it is not one (prototype-tool.ts).
  address: (id: string, prototype: string, address: string) => string;
  // Sets the prototype's states: the moments of the feature, each an
  // address in the prototype, and the data sets named for it.
  moments: (id: string, prototype: string, asked: MomentsAsked) => void;
  // The factory opens every state of the prototype in a fresh browser: what
  // it saw, in words with where the pictures are.
  check: (id: string, prototype: string) => Promise<string>;
  // The prototype's made-up data switched to a data set, as the switch on
  // its frame does.
  situation: (
    id: string,
    prototype: string,
    situation: string,
  ) => Promise<void>;
  // What the factory found wrong with the states of the prototypes Doodle
  // built in its turn, said to it once for its next turn.
  sentBack: (id: string) => string[];
  // A turn the team stopped: no prototype is sent back.
  stopped: (id: string) => void;
  // The turn is over (answered, stopped or failed): what Doodle built is
  // committed, shared and checked, whether it asked for the prototype or
  // changed its copy on its own (the keys of the prototypes kept);
  // `problem` is why the turn failed.
  finish: (
    id: string,
    turn: { said: string; problem: string | null },
  ) => Promise<string[]>;
  // Hands the exploration off, as the Hand off button does.
  handOff: (id: string, split?: boolean) => Promise<string>;
  // A thing taken off the board, when a prototype: refused while Doodle
  // builds it; else what runs of it stops.
  release: (id: string, thing: string) => void;
  // Dropped, as the Drop button does; the copies kept.
  drop: (id: string) => Promise<string[]>;
};

// A variant added: its letter, and the copy to build it in.
export type Variant = { key: string; folder: string };

// A variant kept: the letters of the variants that go, and the copy.
export type Kept = { gone: string[]; folder: string };
