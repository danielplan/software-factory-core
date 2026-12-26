// What Doodle may have done with the running app, and how: the `run_app`
// tool's acts and the hand-off, as the explorations' routes
// give them to it. Doodle builds in its own turn; the factory only makes the
// copy and, once the turn is over, commits and checks what was built.

import type { Address } from "./addresses.ts";
import type { DataAsked } from "./run-app-data.ts";

// What `start` is asked: a new card (its title and what it shows), or the
// card that runs the app already, to work on again with what the team asked.
export type StartAsked = {
  card?: string;
  title?: string;
  about?: string;
  // The cards on the board it is built from: an arrow from each, at once.
  basedOn?: string[];
  opens?: string;
  change?: string;
  // The line the full screen's bar says while Doodle is at it, and after.
  doing?: string;
  done?: string;
  // The real AI in this copy, when it is what is being tried.
  realAi?: boolean;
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
  // Points a prototype's card at a server Doodle found running from its
  // copy; refused when it is not one (prototype-tool.ts).
  address: (id: string, prototype: string, address: string) => string;
  // Sets the addresses the card can open, each with a plain name.
  addresses: (id: string, prototype: string, addresses: Address[]) => void;
  // The factory opens every address in a fresh browser: what it saw, in
  // words with where the pictures are.
  check: (id: string, prototype: string) => Promise<string>;
  // The made-up data the app shows, written or changed.
  data: (id: string, asked: DataAsked) => string;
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
